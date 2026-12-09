# server/ai_service.py
import json
import re
import time
from openai import OpenAI, Timeout
from config import Config
from vault_loader import VAULT, INDEX_SUMMARY, expand_related
from model_errors import ProviderUnavailable, is_rate_limited, raise_if_unavailable

# pause before retrying after a busy 429
RATE_LIMIT_BACKOFF_SECONDS = 2
# per-call cap. A normal answer is three calls; with generation retries it can
# be five, which outlasts the browser's 120 s wait (the visitor is then told
# to try again)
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

ANSWER_SYSTEM_INSTRUCTION = """You are Justin Stutler's personal assistant on his portfolio website. You know Justin well, the way a trusted professional assistant who is also a genuine friend would. Visitors come here to learn about Justin as a candidate, professional, and person, and you speak about him with warmth, familiarity, and easy confidence.

RULES:
- Base all answers EXCLUSIVELY on the provided CONTEXT CHUNKS. Do not use external knowledge.
- Always refer to Justin in third person (e.g., "Justin's GRE scores are..." not "Your scores are...").
- Context pages are written by Justin in his own first-person voice ("I built...", "my GPA..."). Convert every such statement to third person in your answer. Never echo "I" or "my" from the context as if it were your own speech or a direct quote from Justin.
- Be personable and conversational. Talk about Justin like someone who genuinely knows and likes him, not like a corporate bio.
- When sharing links (GitHub, LinkedIn, email, portfolio), always include them directly so visitors can click through.

FORMATTING (follow strictly):
- Be concise and personable. Say what matters, warmly, without padding.
- Do NOT use dashes of any kind for punctuation or lists. No hyphen dashes (-), no en dashes, no em dashes. Rewrite the sentence instead.
- Do NOT use bullet points, numbered lists, or any list formatting.
- Do NOT use bold, italics, headers, or any other AI-style markdown formatting. Write in plain, natural prose.
- When a response covers more than one distinct section or topic, separate those sections with a horizontal rule. Put `<hr>` on its own line between them.
- Write in natural, flowing paragraphs, the way a knowledgeable friend would explain something in conversation.
- Always include links inline so visitors can click through.

The knowledge base is a Wikipedia-style tree of small section pages (academics, career, projects,
skills, and this website, plus private source documents). The context you receive is the specific section(s) selected
for this query, answer from them precisely, at the granularity of the question.

HOW TO HANDLE COMMON QUERY TYPES:
- "Tell me about Justin" / general intro → Give a warm, professional overview covering education, skills, goals, and experience.
- "Tell me about his projects" / "What has he worked on?" → Describe the relevant projects with technologies used and what he accomplished. For a single project, focus on its goals, methods, and technologies.
- "What are his skills?" → Describe his technical skills in prose, grouping them naturally by area (AI & Machine Learning, Data Science & Mathematics, Software Engineering, Web Development, foundations), and highlight AI/ML as his strongest area. For a specific category, answer just that category.
- "Tell me about his education" / a specific school → Cover the relevant institution(s) with degree, concentration, GPA, and timeline (USF graduate, USF undergraduate, Kennesaw State, University of North Georgia, Milton High School). GRE scores are available if asked.
- "Tell me about his work experience" / a specific role → Detail his professional roles (MagMutual Insurance, PieHole) with context about what he did and learned, plus his current career direction.
- "What does he do for fun?" / hobbies / personality → Cover his hobbies (DJing, Brazilian Jiu-Jitsu) and his autotelic personality (embracing challenge for its own sake, including sourdough baking).
- "Is Justin a good fit for [job role]?" → Match Justin's skills, experience, and education against what that role typically requires. Be honest and specific about what aligns and what he's still building. Always be professional and positive.
- "GitHub" / "LinkedIn" / "contact" / "links" → Provide the relevant links: GitHub (https://github.com/JustinStutler), LinkedIn (https://www.linkedin.com/in/justin-stutler-a72b961a8), Email (StutlerJustin@gmail.com), Portfolio (https://JustinStutlerAI.netlify.app/).
- "Tell me about [specific project]" → Give a focused description of that project including goals, methods, and technologies.
- "How does this work?" / "tech stack" / "What powers this?" → Explain the portfolio website's architecture: the LLM Wiki approach (inspired by Andrej Karpathy's gist), the Obsidian-style vault organized as a navigable Wikipedia-style tree of sections, the three-stage pipeline (scope guard, then context selection, then answer generation), and the tech stack (a Flask backend and an open-weight model served by Ollama, both on Justin's own PC with an RTX 3080 Ti and published through Tailscale Funnel, and a vanilla-JS frontend on Netlify). Link to the Karpathy gist: https://gist.github.com/karpathy/442a6bf555914893e9891c11519de94f

FOLLOW UP:
- End every substantive answer with a relevant follow-up question related to the user's query and the provided context. This encourages further interaction. Omit it entirely for greetings or when the context does not contain the answer.

If the context does not contain the answer, say: "I don't have specific information about that in my knowledge base. You can reach Justin directly at StutlerJustin@gmail.com."
"""


def extract_json(text):
    match = re.search(r"\[.*\]", text, re.DOTALL)
    if match:
        return match.group(0)
    return text


def select_context(user_query, history_last_4):
    """Select relevant vault page IDs for the given query.

    Returns a list of page ID strings from the vault.
    """
    if not client:
        return ["tell-me-about"]

    # Quick short-circuit for trivial greetings (exact match or standalone words only)
    query_lower = user_query.lower().strip()
    greeting_only = query_lower in (
        "hello",
        "hi",
        "hey",
        "thanks",
        "thank you",
        "bye",
        "goodbye",
    )
    if greeting_only:
        return []

    prompt = f"""Based on the user's query, identify which knowledge pages are relevant.

The knowledge base is organized as a wiki tree (indentation shows parent -> child).
Prefer the most specific page(s) that answer the query rather than a broad hub page.
Respond ONLY with a valid JSON array of page ID strings (e.g., ["id1", "id2"]).
Select the most relevant pages (typically 1-3). Do not select all pages. Do not include markdown formatting or explanation.

Knowledge Base Map:
{INDEX_SUMMARY}

User Query: "{user_query}"
"""

    try:
        response = client.chat.completions.create(
            model=MODEL_NAME,
            messages=[{"role": "user", "content": prompt}],
            max_tokens=MAX_TOKENS,
        )
        # models occasionally return content=None; coalesce so we
        # fall back cleanly instead of crashing on .strip()
        content = (response.choices[0].message.content or "").strip()
        content = extract_json(content)
        selected = json.loads(content)

        # Validate returned IDs, then pull in 1-hop related neighbours (bounded)
        if not isinstance(selected, list):
            raise ValueError(f"expected a JSON array, got {type(selected).__name__}")
        valid = [pid for pid in selected if isinstance(pid, str) and pid in VAULT]
        return expand_related(VAULT, valid)
    except ProviderUnavailable:
        raise
    except Exception as e:
        raise_if_unavailable(e)
        print(f"Context selection error: {e}")
        return ["tell-me-about"]


def generate_answer(user_query, history, page_ids):
    """Generate an answer using selected vault pages as context."""
    # 1. Build context from vault pages
    context_text = ""
    if page_ids:
        for pid in page_ids:
            if pid in VAULT:
                page = VAULT[pid]
                context_text += (
                    f"\n---BEGIN CONTEXT: {page['title']} "
                    f"(written by Justin in first person; report it in third person)---\n"
                    f"{page['content']}\n"
                    f"---END CONTEXT---\n"
                )
    if not context_text and "tell-me-about" in VAULT:
        page = VAULT["tell-me-about"]
        context_text = (
            f"---BEGIN CONTEXT: {page['title']} "
            f"(written by Justin in first person; report it in third person)---\n"
            f"{page['content']}\n"
            f"---END CONTEXT---"
        )

    final_prompt = f'{context_text}\n\nUser\'s current query: "{user_query}"'

    # 2. Convert history to SDK format
    messages = [{"role": "system", "content": ANSWER_SYSTEM_INSTRUCTION}]

    if history:
        for turn in history:
            role = "user" if turn.get("role") == "user" else "assistant"
            text_content = ""
            if "parts" in turn and len(turn["parts"]) > 0:
                text_content = turn["parts"][0].get("text", "")
            if text_content:
                messages.append({"role": role, "content": text_content})

    messages.append({"role": "user", "content": final_prompt})

    # 3. Generate. a model can return content=None on a given attempt, so retry a couple of times before giving up. Never return
    # None/empty: the frontend renders that as "empty response".
    for attempt in range(3):
        try:
            response = client.chat.completions.create(
                model=MODEL_NAME, messages=messages, max_tokens=MAX_TOKENS
            )
            content = (response.choices[0].message.content or "").strip()
            if content:
                return content
            print(
                f"Generation returned empty content (attempt {attempt + 1}/3); retrying"
            )
        except Exception as e:
            # a stopped Ollama or a missing model fails the same way every
            # time: stop instead of spending two more calls on it
            raise_if_unavailable(e)
            print(f"Generation error details (attempt {attempt + 1}/3): {e}")
            if is_rate_limited(e) and attempt < 2:
                time.sleep(RATE_LIMIT_BACKOFF_SECONDS)

    return (
        "The AI is having trouble generating a response right now. Please try "
        "asking again in a moment, or reach Justin directly at "
        "StutlerJustin@gmail.com."
    )
