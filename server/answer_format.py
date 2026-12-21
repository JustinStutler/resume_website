"""Reads the model's answer: markdown with an optional "Next:" line at the end.

The model writes a short answer and sometimes a follow-up. The text streams to
the chat as it is written; the "Next:" line never shows in the answer, it
becomes the next-question button instead.
"""
from __future__ import annotations

import re
from typing import NamedTuple

MAX_NEXT_CHARS = 90
NEXT_LINE = re.compile(r"^\s*(?:\*\*|_)?next(?: question)?(?:\*\*|_)?\s*:\s*(?:\*\*)?\s*(.*?)(?:\*\*)?\s*$", re.IGNORECASE)
# "Next" written out so far, while the line is still being streamed
NEXT_PREFIXES = ("next", "**next", "_next")
HEADING = re.compile(r"^#{1,6}\s+(.*?)\s*#*\s*$")
BOLD_HEADING = re.compile(r"^\*\*([^*]{1,40}?):?\*\*:?\s*$")
LABEL = re.compile(r"^\s*(?:\*\*)?answer(?:\*\*)?\s*:\s*", re.IGNORECASE)
YOU = re.compile(r"\byou(r|rs|'d|'re|'ve)?\b", re.IGNORECASE)


class Answer(NamedTuple):
    text: str
    next_question: str = ""


def clean_next_question(question: str, query: str) -> str:
    """The suggested next question, or "" when it is not one the button should ask."""
    question = question.strip().strip('"').strip()
    if not question.endswith("?") or len(question) > MAX_NEXT_CHARS or YOU.search(question):
        return ""
    if question.lower().rstrip("?").strip() == query.strip().lower().rstrip("?").strip():
        return ""
    return question


def _tidy_line(line: str) -> str:
    """One heading style (###), whatever level or bold title the model used."""
    heading = HEADING.match(line) or BOLD_HEADING.match(line.strip())
    if heading:
        return "### " + heading.group(1).strip().rstrip(":")
    return line


def read_answer(content: str, query: str) -> Answer | None:
    """The answer text and next question, or None when nothing usable came back."""
    # Qwen sometimes puts the suggestion on the same line.
    lines = re.sub(r"(?<=[.!?]) +(?=Next:)", "\n", content or "").strip().splitlines()
    next_question = ""
    kept = []
    for line in lines:
        found = NEXT_LINE.match(line)
        if found:
            next_question = found.group(1)
            continue
        kept.append(_tidy_line(line))
    text = LABEL.sub("", "\n".join(kept).strip(), count=1).strip()
    if not text:
        return None
    return Answer(text, clean_next_question(next_question, query))


class StreamGate:
    """Passes streamed text on as it comes, except the "Next:" line.

    Whole lines go out at once; the line still being written goes out as soon as
    it cannot be the start of "Next:".
    """

    def __init__(self):
        self.line = ""
        self.line_sent = 0  # how much of the current line has gone out

    def _maybe_next(self, line: str) -> bool:
        start = line.lstrip().lower()
        return any(p.startswith(start) or start.startswith(p) for p in NEXT_PREFIXES) if start else True

    def feed(self, text: str) -> str:
        out = []
        for char in text:
            self.line += char
            if char == ":" and self.line.endswith("Next:"):
                marker = re.search(r"(?<=[.!?]) +Next:$", self.line)
                if marker:
                    out.append(self.line[self.line_sent:marker.start()])
                    self.line, self.line_sent = "Next:", 0
            if char == "\n":
                if not self._maybe_next(self.line.rstrip("\n")) or not NEXT_LINE.match(self.line.rstrip("\n")):
                    out.append(self.line[self.line_sent:])
                self.line, self.line_sent = "", 0
        if self.line_sent or not self._maybe_next(self.line):
            # Don't flash the start of an inline "Next:" between chunks.
            pending = re.search(r"(?<=[.!?]) +(N|Ne|Nex|Next)?$", self.line)
            end = pending.start() if pending else len(self.line)
            out.append(self.line[self.line_sent:end])
            self.line_sent = end
        return "".join(out)
