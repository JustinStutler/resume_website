"""Classify model-provider failures.

The chat model runs on Justin's own PC: Ollama on localhost, called by this
backend on the same PC. Some failures cannot be fixed by retrying: Ollama is
stopped, or the served model has not been built. Retrying those
only burns time and hides the real cause behind a vague message, so the
pipeline stops at the first one and reports the outage instead.

Everything else keeps the normal handling (scope check fails open, page
selection falls back, generation retries): that includes a busy 429 and a
single bad request, which say nothing about whether the next question will work.
"""
import openai

# 404 model not found (start.ps1 not run), 502/504 from anything in between
UNAVAILABLE_STATUS = frozenset({404, 502, 504})
# reported for a connection that never got an HTTP reply (Ollama not running)
UNREACHABLE_STATUS = 503

UNAVAILABLE_MESSAGE = (
    "The AI assistant is temporarily unavailable, so I can't answer right now. "
    "Please try again later, browse the wiki above, or reach Justin directly at "
    "StutlerJustin@gmail.com."
)


class ProviderUnavailable(Exception):
    """The model server refused or missed the call for a reason retrying won't fix."""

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


def _is_unreachable(exc: Exception) -> bool:
    """No HTTP reply at all: refused, reset, or the connection never opened."""
    if not isinstance(exc, openai.APIConnectionError):
        return False
    # APITimeoutError subclasses APIConnectionError. A slow answer (read
    # timeout) is not an outage and keeps the retry path; a connect timeout
    # means Ollama never answered
    if isinstance(exc, openai.APITimeoutError):
        return type(exc.__cause__).__name__ == "ConnectTimeout"
    return True


def raise_if_unavailable(exc: Exception) -> None:
    """Re-raise exc as ProviderUnavailable when retrying cannot help."""
    if _is_unreachable(exc):
        raise ProviderUnavailable(UNREACHABLE_STATUS, str(exc)[:200]) from exc
    status = provider_status(exc)
    if status in UNAVAILABLE_STATUS:
        raise ProviderUnavailable(status, str(exc)[:200]) from exc
