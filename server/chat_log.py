"""Saves every chat question, answer and rating on this PC.

Layout, one JSON object per line, one file per day (local time):
    <CHAT_LOG_DIR>/interactions/2026-12-10.jsonl   what was asked and answered, with timings and tokens
    <CHAT_LOG_DIR>/ratings/2026-12-10.jsonl        1-5 ratings, joined to an answer by its id

No IP address or other visitor detail is stored. `session` is a random id the
chat makes on each page load, so the turns of one conversation can be put
back together. export_chat_logs.py turns these files into a training set.
"""
from __future__ import annotations

import json
import threading
import uuid
from collections import OrderedDict
from datetime import datetime
from pathlib import Path

INTERACTIONS = "interactions"
RATINGS = "ratings"
# answers that can still be rated; older ones (or any from before a restart) cannot
REMEMBERED_ANSWERS = 5000
# a visitor may change their mind, but not write endless lines for one answer
MAX_RATINGS_PER_ANSWER = 3
MIN_RATING, MAX_RATING = 1, 5

README = """# Chat logs

Written by server/chat_log.py. One JSON object per line, one file per day.

- interactions/DATE.jsonl: id, time, session, model, kind (answer, small_talk,
  off_topic, error), query, history, answer, next_question, pages, stats
  (total_ms, tokens and per-step timings).
- ratings/DATE.jsonl: id (of the answer), time, rating 1-5. A later rating of
  the same answer replaces an earlier one.

Make a training set with:  python server/export_chat_logs.py
"""


def new_id() -> str:
    return uuid.uuid4().hex


def is_answer_id(value) -> bool:
    return isinstance(value, str) and len(value) == 32 and all(c in "0123456789abcdef" for c in value)


class ChatLog:
    def __init__(self, folder: str | Path, enabled: bool = True):
        self.folder = Path(folder)
        self.enabled = enabled
        self._lock = threading.Lock()
        # answer id -> ratings saved for it so far
        self._answers: OrderedDict[str, int] = OrderedDict()

    def _append(self, kind: str, record: dict) -> None:
        now = datetime.now().astimezone()
        path = self.folder / kind / f"{now:%Y-%m-%d}.jsonl"
        line = json.dumps({"time": now.isoformat(timespec="seconds"), **record}, ensure_ascii=False)
        with self._lock:
            path.parent.mkdir(parents=True, exist_ok=True)
            readme = self.folder / "README.md"
            if not readme.exists():
                readme.write_text(README, encoding="utf-8")
            # errors="replace": a broken character in a question must not lose the line
            with path.open("a", encoding="utf-8", errors="replace") as f:
                f.write(line + "\n")

    def record_interaction(self, record: dict) -> None:
        """Save one question and its outcome. A failure to write is reported, never raised:
        the visitor still gets the answer."""
        answer_id = record.get("id")
        if is_answer_id(answer_id) and record.get("kind") != "error":
            with self._lock:
                self._answers[answer_id] = 0
                while len(self._answers) > REMEMBERED_ANSWERS:
                    self._answers.popitem(last=False)
        if not self.enabled:
            return
        try:
            self._append(INTERACTIONS, record)
        except Exception as e:  # never let logging cost the visitor their answer
            print(f"CHAT LOG WRITE FAILED: {type(e).__name__}: {e}")

    def can_rate(self, answer_id) -> bool:
        with self._lock:
            return is_answer_id(answer_id) and self._answers.get(answer_id, MAX_RATINGS_PER_ANSWER) < MAX_RATINGS_PER_ANSWER

    def record_rating(self, answer_id: str, rating: int) -> None:
        with self._lock:
            self._answers[answer_id] = self._answers.get(answer_id, 0) + 1
        if self.enabled:
            self._append(RATINGS, {"id": answer_id, "rating": rating})
