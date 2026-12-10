# server/ai_service.py
import time
from openai import OpenAI, Timeout
from answer_format import Answer, StreamGate, read_answer
from config import Config
from prompts import ANSWER_SYSTEM_INSTRUCTION
from vault_loader import VAULT
from model_errors import is_rate_limited, raise_if_unavailable

# pause before retrying after a busy 429
RATE_LIMIT_BACKOFF_SECONDS = 2
# per-call cap. A normal answer is two calls (the on-topic check and the
# answer); with generation retries it can be four, which outlasts the
# browser's 120 s wait (the visitor is then told to try again)
MODEL_CALL_TIMEOUT_SECONDS = 35.0
# Ollama is on this PC: if it does not accept at once, it is not running
CONNECT_TIMEOUT_SECONDS = 5.0

# 1. Initialize Client (Ollama's OpenAI-compatible API on this PC)
client = OpenAI(
    base_url=Config.LLM_BASE_URL,
    api_key=Config.LLM_API_KEY,
    timeout=Timeout(MODEL_CALL_TIMEOUT_SECONDS, connect=CONNECT_TIMEOUT_SECONDS),
    # the pipeline does its own retries; SDK retries against a stopped
    # Ollama would only delay the "unavailable" reply
    max_retries=0,
)

# 2. Config
MODEL_NAME = Config.LLM_MODEL
MAX_TOKENS = Config.LLM_MAX_TOKENS

# The answer follows its pages closely
ANSWER_TEMPERATURE = 0.1
GENERATION_ATTEMPTS = 3
FIRST_PERSON = "written by Justin in first person; report it in third person"
# how much of each earlier turn the on-topic check sees
CONVERSATION_TURN_CHARS = 300


def recent_conversation(turns):
    """Earlier turns as short lines of text, so a follow-up question can be understood."""
    lines = []
    for turn in turns or []:
        speaker = "Visitor" if turn["role"] == "user" else "Assistant"
        lines.append(f"{speaker}: {turn['parts'][0]['text'][:CONVERSATION_TURN_CHARS]}")
    return "\n".join(lines)


def _count(trace, response):
    if trace is not None:
        trace.count(response)


def public_pages(page_ids):
    """The pages an answer used that visitors can open, for the chat to link to.
    Private source documents are left out, names included."""
    return [
        {"id": pid, "title": VAULT[pid]["title"]}
        for pid in page_ids
        if pid in VAULT and VAULT[pid].get("type") == "wiki"
    ]


def _context(chunks) -> str:
    """The sections the search found, each marked with its page and heading."""
    if not chunks and "tell-me-about" in VAULT:
        return f"---BEGIN CONTEXT: {VAULT['tell-me-about']['title']} ({FIRST_PERSON})---\n{VAULT['tell-me-about']['content']}\n---END CONTEXT---"
    return "\n".join(
        f"---BEGIN CONTEXT: {chunk.label} ({FIRST_PERSON})---\n{chunk.text}\n---END CONTEXT---" for chunk in chunks
    )


def _messages(user_query: str, history: list, chunks) -> list[dict]:
    messages = [{"role": "system", "content": ANSWER_SYSTEM_INSTRUCTION}]
    for turn in history or []:
        role = "user" if turn.get("role") == "user" else "assistant"
        text = (turn.get("parts") or [{}])[0].get("text", "")
        if text:
            messages.append({"role": role, "content": text})
    messages.append({"role": "user", "content": f'{_context(chunks)}\n\nUser\'s current query: "{user_query}"'})
    return messages


def write_answer(user_query: str, history: list, chunks, trace=None):
    """Stream the answer. Yields ("delta", text) as the model writes, then ("answer", Answer).

    A reply with nothing usable is tried again, up to GENERATION_ATTEMPTS times in all,
    as long as nothing has been shown yet."""
    messages = _messages(user_query, history, chunks)
    for attempt in range(1, GENERATION_ATTEMPTS + 1):
        gate, written, shown = StreamGate(), [], False
        try:
            stream = client.chat.completions.create(
                model=MODEL_NAME,
                messages=messages,
                max_tokens=MAX_TOKENS,
                temperature=ANSWER_TEMPERATURE,
                stream=True,
                stream_options={"include_usage": True},
            )
            for part in stream:
                if getattr(part, "usage", None):
                    _count(trace, part)
                if not part.choices:
                    continue
                text = part.choices[0].delta.content or ""
                written.append(text)
                visible = gate.feed(text)
                if visible:
                    shown = True
                    yield "delta", visible
            answer = read_answer("".join(written), user_query)
            if answer:
                yield "answer", answer
                return
            print(f"Generation returned nothing usable (attempt {attempt}/{GENERATION_ATTEMPTS})")
        except Exception as e:
            # a stopped Ollama or a missing model fails the same way every
            # time: stop instead of spending more calls on it
            raise_if_unavailable(e)
            print(f"Generation error details (attempt {attempt}/{GENERATION_ATTEMPTS}): {e}")
            if shown:
                raise
            if is_rate_limited(e) and attempt < GENERATION_ATTEMPTS:
                time.sleep(RATE_LIMIT_BACKOFF_SECONDS)
        if shown:
            break

    yield "answer", Answer(
        "The AI is having trouble generating a response right now. Please try "
        "asking again in a moment, or reach Justin directly at "
        "StutlerJustin@gmail.com."
    )
