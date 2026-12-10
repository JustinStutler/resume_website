"""Times each step of answering a question and counts the tokens it used.

The pipeline runs a step inside `trace.step(...)`; model calls made in that
step report their usage with `trace.count(response)`. Each finished step is
kept for the log and sent to the chat so the visitor can watch it happen.
"""
from __future__ import annotations

from dataclasses import dataclass, field
from time import perf_counter


@dataclass
class Step:
    key: str
    label: str
    detail: str = ""
    ms: int = 0
    prompt_tokens: int = 0
    completion_tokens: int = 0
    calls: int = 0
    status: str = "done"

    def as_dict(self) -> dict:
        return {
            "key": self.key,
            "label": self.label,
            "detail": self.detail,
            "ms": self.ms,
            "prompt_tokens": self.prompt_tokens,
            "completion_tokens": self.completion_tokens,
            "calls": self.calls,
            "status": self.status,
        }


def _usage_numbers(response) -> tuple[int, int]:
    """(prompt, completion) tokens from an OpenAI-style reply; 0 when not given."""
    usage = getattr(response, "usage", None)
    prompt = getattr(usage, "prompt_tokens", 0) if usage else 0
    completion = getattr(usage, "completion_tokens", 0) if usage else 0
    return (prompt if isinstance(prompt, int) else 0, completion if isinstance(completion, int) else 0)


@dataclass
class Trace:
    started: float = field(default_factory=perf_counter)
    steps: list[Step] = field(default_factory=list)
    _open: Step | None = None
    _open_at: float = 0.0

    @property
    def current(self) -> Step | None:
        """The step still running, if any."""
        return self._open

    def begin(self, key: str, label: str) -> Step:
        self._open = Step(key, label)
        self._open_at = perf_counter()
        return self._open

    def end(self, detail: str = "", status: str = "done") -> Step:
        step = self._open
        if step is None:
            raise RuntimeError("no step is open")
        step.ms = round((perf_counter() - self._open_at) * 1000)
        step.detail = detail
        step.status = status
        self.steps.append(step)
        self._open = None
        return step

    def count(self, response) -> None:
        """Add one model call's tokens to the open step."""
        if self._open is None:
            return
        prompt, completion = _usage_numbers(response)
        self._open.prompt_tokens += prompt
        self._open.completion_tokens += completion
        self._open.calls += 1

    def totals(self) -> dict:
        prompt = sum(s.prompt_tokens for s in self.steps)
        completion = sum(s.completion_tokens for s in self.steps)
        return {
            "total_ms": round((perf_counter() - self.started) * 1000),
            "prompt_tokens": prompt,
            "completion_tokens": completion,
            "total_tokens": prompt + completion,
            "model_calls": sum(s.calls for s in self.steps),
            "steps": [s.as_dict() for s in self.steps],
        }
