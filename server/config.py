import os
from pathlib import Path

from dotenv import load_dotenv

load_dotenv()

LIVE_SITE_ORIGIN = "https://justinstutlerai.netlify.app"
REPO_ROOT = Path(__file__).resolve().parent.parent


class Config:
    # The backend runs on Justin's PC next to Ollama, so by default it calls
    # Ollama's OpenAI-compatible API on localhost directly
    LLM_BASE_URL = os.getenv("LLM_BASE_URL") or "http://127.0.0.1:11434/v1"
    # Ollama ignores the key, but the OpenAI SDK refuses an empty one
    LLM_API_KEY = os.getenv("LLM_API_KEY") or "ollama"
    # built by local_llm/start.ps1: the base model with a fixed 8k context
    LLM_MODEL = os.getenv("LLM_MODEL") or "portfolio-chat"
    # small model that turns text into vectors for search, run on the processor
    EMBED_MODEL = os.getenv("EMBED_MODEL") or "nomic-embed-text"
    # page vectors, kept so a restart does not have to embed every page again
    SEARCH_CACHE = os.getenv("SEARCH_CACHE") or str(REPO_ROOT / "private" / "search-cache" / "embeddings.json")
    # longest reply any pipeline stage may ask for
    LLM_MAX_TOKENS = 240
    SCOPE_MAX_TOKENS = 48

    # Every question, answer and rating is saved on this PC, one JSON line each,
    # under private/ so it never reaches the public repository
    CHAT_LOG_DIR = os.getenv("CHAT_LOG_DIR") or str(REPO_ROOT / "private" / "chat-logs")
    CHAT_LOG_ENABLED = os.getenv("CHAT_LOG_ENABLED", "1") != "0"

    # Rate Limiting, per IP
    RATE_LIMIT_PER_MINUTE = "20 per minute"
    RATE_LIMIT_PER_DAY = "100 per day"

    # Rate Limiting, global (all users combined)
    RATE_LIMIT_GLOBAL_PER_MINUTE = "50 per minute"
    RATE_LIMIT_GLOBAL_PER_DAY = "500 per day"
    # ratings are tiny, but each one is a line on disk
    RATE_LIMIT_RATINGS_PER_MINUTE = "30 per minute"
    RATE_LIMIT_RATINGS_PER_DAY = "300 per day"
    RATE_LIMIT_RATINGS_GLOBAL_PER_DAY = "2000 per day"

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
