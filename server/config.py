import os
from dotenv import load_dotenv

load_dotenv()

LIVE_SITE_ORIGIN = "https://justinstutlerai.netlify.app"


class Config:
    # The backend runs on Justin's PC next to Ollama, so by default it calls
    # Ollama's OpenAI-compatible API on localhost directly
    LLM_BASE_URL = os.getenv("LLM_BASE_URL") or "http://127.0.0.1:11434/v1"
    # Ollama ignores the key, but the OpenAI SDK refuses an empty one
    LLM_API_KEY = os.getenv("LLM_API_KEY") or "ollama"
    # built by local_llm/start.ps1: the base model with a fixed 8k context
    LLM_MODEL = os.getenv("LLM_MODEL") or "portfolio-chat"
    # longest reply any pipeline stage may ask for
    LLM_MAX_TOKENS = 1024

    # Rate Limiting, per IP
    RATE_LIMIT_PER_MINUTE = "20 per minute"
    RATE_LIMIT_PER_DAY = "100 per day"

    # Rate Limiting, global (all users combined)
    RATE_LIMIT_GLOBAL_PER_MINUTE = "50 per minute"
    RATE_LIMIT_GLOBAL_PER_DAY = "500 per day"

    # Sites allowed to call the chat from a browser
    ALLOWED_ORIGINS = [
        LIVE_SITE_ORIGIN,
        "http://127.0.0.1:5501",
        "http://localhost:5501",
        "http://127.0.0.1:5500",
        "http://localhost:5500",
        os.getenv("NETLIFY_APP_URL"),  # optional extra, e.g. a preview deploy
    ]

    # Clean up the list to remove None or empty values
    ALLOWED_ORIGINS = [url.rstrip("/") for url in ALLOWED_ORIGINS if url]
