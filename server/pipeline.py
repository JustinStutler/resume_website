"""Answers one chat question step by step, reporting each step as it happens.

`answer_events` yields small dicts that the server sends to the chat as they
come, one JSON line each, so the visitor sees what is happening:

    {"type": "start", "id": ..., "steps": [{"key", "label"}, ...]}
    {"type": "step", "key": ..., "status": "active"}
    {"type": "step", "key": ..., "status": "done" | "stopped" | "failed" | "skipped", "ms", tokens..., "pages"?}
    {"type": "delta", "text": ...}                                              (while the answer is written)
    {"type": "answer", "id", "source", "response", "next_question", "pages", "stats"}   (last)
    {"type": "error", "http_status", "error", "response"?}                      (last, instead)

The path a question takes:
    greeting or thanks        -> a set reply
    a prepared question       -> its prepared answer, no model
    anything else             -> on-topic check -> search -> the model writes the answer
Every question ends up in the chat log, whatever happened.
"""
from __future__ import annotations

import threading
from functools import lru_cache
from pathlib import Path
from typing import Iterator

import ai_service
import model_status
import prepared
import prompts
import scope_guard
import search
from chat_log import ChatLog, new_id
from config import Config
from model_errors import ProviderUnavailable, UNAVAILABLE_MESSAGE
from step_trace import Trace
from vault_loader import VAULT

PREPARED, MODEL, SCOPE, SEARCH, ANSWER, REPLY = "prepared", "model", "scope", "search", "answer", "reply"
MODEL_PLAN = [
    (PREPARED, "Looking for a prepared answer"),
    (MODEL, "Getting the AI model ready"),
    (SCOPE, "Checking the question is about Justin"),
    (SEARCH, "Searching Justin's pages"),
    (ANSWER, "Writing the answer"),
]
PREPARED_PLAN = MODEL_PLAN[:1]
SMALL_TALK_PLAN = [(REPLY, "Picking a quick reply")]
LABELS = dict(MODEL_PLAN + SMALL_TALK_PLAN)
MODEL_DETAIL = {
    model_status.READY: "already loaded",
    model_status.LOADING: "loading it into memory, this takes a few extra seconds",
    model_status.UNKNOWN: "could not check, trying anyway",
}
QUERY_CACHE_SIZE = 256

INDEX = search.SearchIndex(VAULT, Path(Config.SEARCH_CACHE))


@lru_cache(maxsize=QUERY_CACHE_SIZE)
def _question_vector(text: str):
    vector = INDEX.query_vector(text)
    return tuple(vector) if vector else None


PREPARED_ANSWERS = prepared.load(embed_one=_question_vector)


def start() -> None:
    """Build the search vectors in the background. Called once when the server starts."""
    INDEX.start_building()
    threading.Thread(target=PREPARED_ANSWERS.warm, name="prepared-warm", daemon=True).start()


def _active(trace: Trace, key: str) -> dict:
    trace.begin(key, LABELS[key])
    return {"type": "step", "key": key, "status": "active"}


def _finished(trace: Trace, detail: str = "", status: str = "done", **extra) -> dict:
    return {"type": "step", **trace.end(detail, status).as_dict(), **extra}


def _start(answer_id: str, plan) -> dict:
    return {"type": "start", "id": answer_id, "steps": [{"key": k, "label": l} for k, l in plan]}


def _answer(answer_id, source, text, next_question, pages, trace) -> dict:
    return {"type": "answer", "id": answer_id, "source": source, "response": text,
            "next_question": next_question, "pages": pages, "stats": trace.totals()}


def _plural(count: int, word: str) -> str:
    return f"{count} {word}" if count == 1 else f"{count} {word}s"


def _model_path(query: str, history: list, trace: Trace, answer_id: str) -> Iterator[dict]:
    yield _active(trace, MODEL)
    yield _finished(trace, MODEL_DETAIL[model_status.model_state()])

    yield _active(trace, SCOPE)
    conversation = ai_service.recent_conversation(history[-2:])
    if not scope_guard.check_scope(query, ai_service.client, ai_service.MODEL_NAME, conversation, trace):
        print(f"DEBUG: Query: '{query}' -> OUT OF SCOPE (rejected)")
        yield _finished(trace, "not about Justin, so it stops here", "stopped")
        yield {"type": "step", "key": SEARCH, "status": "skipped"}
        yield {"type": "step", "key": ANSWER, "status": "skipped"}
        yield _answer(answer_id, "refusal", scope_guard.HARD_REFUSAL, prompts.STARTER_QUESTION, [], trace)
        return
    yield _finished(trace, "about Justin")

    yield _active(trace, SEARCH)
    previous = next((t["parts"][0]["text"] for t in reversed(history) if t["role"] == "user"), "")
    chunks = INDEX.search(query, previous)
    page_ids = search.page_ids(chunks)
    pages = ai_service.public_pages(page_ids)
    print(f"DEBUG: Query: '{query}' -> Sections: {[c.label for c in chunks]}")
    yield _finished(trace, f"{_plural(len(chunks), 'section')} from {_plural(len(page_ids), 'page')}", pages=pages)

    yield _active(trace, ANSWER)
    answer = None
    for kind, value in ai_service.write_answer(query, history, chunks, trace):
        if kind == "delta":
            yield {"type": "delta", "text": value}
        else:
            answer = value
    calls = trace.current.calls if trace.current else 0
    yield _finished(trace, f"took {calls} tries" if calls > 1 else "")
    yield _answer(answer_id, "model", answer.text, answer.next_question, pages, trace) | {"page_ids": page_ids}


def _run(query: str, history: list, trace: Trace, answer_id: str) -> Iterator[dict]:
    """The steps themselves. The last event is the answer."""
    small_talk = prompts.small_talk_reply(query)
    if small_talk:
        yield _start(answer_id, SMALL_TALK_PLAN)
        yield _active(trace, REPLY)
        yield _finished(trace, "a greeting needs no model")
        yield _answer(answer_id, "set_reply", small_talk, prompts.STARTER_QUESTION, [], trace)
        return

    trace.begin(PREPARED, LABELS[PREPARED])
    found, how = PREPARED_ANSWERS.match(query)
    if found:
        yield _start(answer_id, PREPARED_PLAN)
        yield _finished(trace, f"found one ({how})")
        pages = ai_service.public_pages(found.pages)
        yield _answer(answer_id, "prepared", found.answer, found.next_question, pages, trace) | {"page_ids": list(found.pages)}
        return
    yield _start(answer_id, MODEL_PLAN)
    yield _finished(trace, "none for this question")
    yield from _model_path(query, history, trace, answer_id)


def _failure(error: Exception) -> dict:
    if isinstance(error, ProviderUnavailable):
        # Ollama stopped or the model is missing: say so plainly. The status
        # (404 model missing, 503 Ollama unreachable) helps diagnose an outage
        print(f"MODEL PROVIDER UNAVAILABLE: {error}")
        return {"type": "error", "http_status": 503, "error": "provider_unavailable",
                "status": error.status, "response": UNAVAILABLE_MESSAGE}
    print(f"SERVER ERROR: {type(error).__name__}: {error}")
    return {"type": "error", "http_status": 500, "error": "An internal server error occurred."}


KINDS = {"model": "answer", "prepared": "prepared", "set_reply": "small_talk", "refusal": "off_topic"}


def answer_events(query: str, history: list, session: str, log: ChatLog) -> Iterator[dict]:
    trace = Trace()
    answer_id = new_id()
    record = {"id": answer_id, "session": session, "model": ai_service.MODEL_NAME, "query": query, "history": history,
              "kind": "abandoned"}  # replaced below unless the visitor left mid-answer
    try:
        for event in _run(query, history, trace, answer_id):
            if event["type"] == "answer":
                record |= {
                    "kind": KINDS[event["source"]],
                    "answer": event["response"],
                    "next_question": event["next_question"],
                    "pages": event.pop("page_ids", []),
                    "stats": event["stats"],
                }
            yield event
    except Exception as e:
        if trace.current is not None:
            yield _finished(trace, "failed", "failed")
        failure = _failure(e)
        record |= {"kind": "error", "error": failure["error"], "stats": trace.totals()}
        yield failure
    finally:
        log.record_interaction(record)
