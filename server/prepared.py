"""Prepared answers: common questions answered at once, without the model.

The answers live in prepared_answers.md (see its header for the format). A
question matches when, after tidying, it equals the question or one of its
other wordings, or when its meaning is very close to one of them.
"""
from __future__ import annotations

import re
from dataclasses import dataclass, field
from pathlib import Path

ANSWERS_PATH = Path(__file__).resolve().parent / "prepared_answers.md"
# cosine similarity (nomic-embed-text) above which two questions are taken to mean
# the same thing; set from the checks in test_prepared.py and the eval run
MIN_SIMILARITY = 0.92


@dataclass(frozen=True)
class Prepared:
    question: str
    answer: str
    next_question: str = ""
    pages: tuple[str, ...] = ()
    wordings: tuple[str, ...] = field(default=())


def tidy(question: str) -> str:
    """Lowercase words only, with Justin's name and "he/his" treated the same."""
    words = re.findall(r"[a-z0-9]+", question.lower().replace("justin's", "his"))
    return " ".join("he" if w == "justin" else w for w in words)


def parse(text: str) -> list[Prepared]:
    answers = []
    for block in re.split(r"(?m)^## +", text)[1:]:
        question, _, rest = block.partition("\n")
        fields, _, body = rest.partition("\n\n")
        meta = {}
        for line in fields.splitlines():
            key, _, value = line.partition(":")
            meta[key.strip()] = value.strip()
        answers.append(Prepared(
            question=question.strip(),
            answer=body.strip(),
            next_question=meta.get("next", ""),
            pages=tuple(p.strip() for p in meta.get("pages", "").split(",") if p.strip()),
            wordings=(question.strip(), *(w.strip() for w in meta.get("also", "").split("|") if w.strip())),
        ))
    return answers


class PreparedAnswers:
    def __init__(self, answers: list[Prepared], embed_one=None):
        """embed_one(text) -> normalized vector or None; without it only exact wordings match."""
        self.answers = answers
        self.exact = {tidy(w): a for a in answers for w in a.wordings}
        self.embed_one = embed_one
        self._vectors: list[tuple[list[float], Prepared]] | None = None

    def _wording_vectors(self):
        if self._vectors is None and self.embed_one is not None:
            pairs = []
            for answer in self.answers:
                for wording in answer.wordings:
                    vector = self.embed_one(wording)
                    if vector is None:
                        return None
                    pairs.append((vector, answer))
            self._vectors = pairs
        return self._vectors

    def warm(self) -> None:
        """Work out the wordings' vectors ahead of the first question."""
        try:
            self._wording_vectors()
        except Exception as e:
            print(f"Prepared answers: meaning matching unavailable: {type(e).__name__}: {e}")

    def match(self, question: str) -> tuple[Prepared | None, str]:
        """The prepared answer for this question and how it matched ("exact", "meaning 0.93"), or (None, "")."""
        exact = self.exact.get(tidy(question))
        if exact:
            return exact, "exact"
        vectors = self._wording_vectors()
        if not vectors:
            return None, ""
        query = self.embed_one(question)
        if query is None:
            return None, ""
        score, best = max(((sum(a * b for a, b in zip(query, v)), answer) for v, answer in vectors), key=lambda p: p[0])
        return (best, f"meaning {score:.2f}") if score >= MIN_SIMILARITY else (None, "")


def load(embed_one=None) -> PreparedAnswers:
    return PreparedAnswers(parse(ANSWERS_PATH.read_text(encoding="utf-8")), embed_one)
