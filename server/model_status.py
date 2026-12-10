"""Whether Ollama already has the chat model in memory.

A model that is not loaded yet takes several seconds longer on its first
call, so the chat says so instead of looking stuck.
"""
from __future__ import annotations

import json
from urllib.request import urlopen

from config import Config

STATUS_TIMEOUT_SECONDS = 2.0

READY = "ready"
LOADING = "loading"
UNKNOWN = "unknown"


def _ollama_root(base_url: str) -> str:
    root = base_url.rstrip("/")
    return root[: -len("/v1")] if root.endswith("/v1") else root


def _names_match(loaded: str, wanted: str) -> bool:
    """An untagged name means its :latest tag, as in Ollama."""
    return loaded == wanted or (":" not in wanted and loaded == f"{wanted}:latest")


def model_state(model_name: str = Config.LLM_MODEL, base_url: str = Config.LLM_BASE_URL) -> str:
    """READY when the model is in memory, LOADING when it is not, UNKNOWN when Ollama
    could not be asked (the next model call then reports the real problem)."""
    try:
        with urlopen(f"{_ollama_root(base_url)}/api/ps", timeout=STATUS_TIMEOUT_SECONDS) as reply:
            loaded = json.load(reply).get("models") or []
    except Exception as e:
        print(f"Model status check failed: {type(e).__name__}: {e}")
        return UNKNOWN
    names = [m.get("name", "") for m in loaded if isinstance(m, dict)]
    return READY if any(_names_match(name, model_name) for name in names) else LOADING
