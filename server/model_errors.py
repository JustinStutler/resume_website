# server/model_errors.py
"""Classify model-provider failures.

Some OpenRouter errors cannot be fixed by retrying: a rejected API key, no
credits, or the free-tier daily quota being used up. Retrying those only burns
time and hides the real cause behind a vague message, so the pipeline stops at
the first one and reports the outage instead.

Everything else keeps the normal handling (scope check fails open, page
selection falls back, generation retries): that includes OpenRouter's short
per-minute 429 bursts and 403 moderation refusals of a single message, which
say nothing about whether the next question will work.
"""

# 401 bad key, 402 out of credits
ACCOUNT_STATUS = frozenset({401, 402})
# OpenRouter's daily free-model cap, e.g. "Rate limit exceeded: free-models-per-day"
DAILY_QUOTA_MARKERS = ("per-day", "per day")

UNAVAILABLE_MESSAGE = (
    "The AI assistant is temporarily unavailable, so I can't answer right now. "
    "Please try again later, browse the wiki above, or reach Justin directly at "
    "StutlerJustin@gmail.com."
)


class ProviderUnavailable(Exception):
    """The model provider refused the call for a reason retrying won't fix."""

    def __init__(self, status: int, detail: str = ""):
        super().__init__(f"model provider unavailable (HTTP {status}): {detail}")
        self.status = status


def provider_status(exc: Exception) -> int | None:
    """Return the HTTP status carried by an OpenAI SDK error, or None."""
    status = getattr(exc, "status_code", None)
    return status if isinstance(status, int) else None


def is_rate_limited(exc: Exception) -> bool:
    """A 429 of any kind: worth a short pause before trying again."""
    return provider_status(exc) == 429


def raise_if_unavailable(exc: Exception) -> None:
    """Re-raise exc as ProviderUnavailable when retrying cannot help."""
    status = provider_status(exc)
    text = str(exc).lower()
    daily_quota = status == 429 and any(m in text for m in DAILY_QUOTA_MARKERS)
    if status in ACCOUNT_STATUS or daily_quota:
        raise ProviderUnavailable(status, str(exc)[:200]) from exc
