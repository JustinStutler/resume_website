# server/app.py
import ipaddress
import json
import re

from flask import Flask, Response, request, jsonify, make_response, stream_with_context
from flask_limiter import Limiter
from flask_limiter.util import get_remote_address
from werkzeug.middleware.proxy_fix import ProxyFix
import pipeline
from chat_log import ChatLog, MAX_RATING, MIN_RATING
from config import Config

# Largest request accepted; a full 20-turn history is well under this
MAX_BODY_BYTES = 256 * 1024

app = Flask(__name__)
app.config["MAX_CONTENT_LENGTH"] = MAX_BODY_BYTES

# Every request arrives through Tailscale Funnel, so the socket address is
# always 127.0.0.1: keyed on that, the "per visitor" limits below would really
# be one limit shared by everyone. Funnel sets X-Forwarded-For to the visitor's
# address and replaces any value the visitor sent, so its last hop is trusted.
# Other headers such as CF-Connecting-IP pass through Funnel untouched and are
# ignored: a visitor could set a new one on every request.
# This is only safe because the server listens on 127.0.0.1 (see serve.py).
app.wsgi_app = ProxyFix(app.wsgi_app, x_for=1)

IPV6_VISITOR_PREFIX = 64


def visitor_key() -> str:
    """The visitor's address. An IPv6 visitor usually holds a whole /64, so
    it is keyed on that: per address, they could take a fresh limit each time."""
    address = get_remote_address()
    try:
        ip = ipaddress.ip_address(address)
    except ValueError:
        return address
    if ip.version == 6:
        return str(ipaddress.ip_network(f"{ip}/{IPV6_VISITOR_PREFIX}", strict=False))
    return address


# The per-process memory store is enough: serve.py runs a single process
limiter = Limiter(
    key_func=visitor_key,
    app=app,
    default_limits=[],
    headers_enabled=True,
    storage_uri="memory://",
)

# Bounds on what a visitor can send. The chat bar caps typing at the same
# length; history is trimmed client-side too, this is the server's backstop.
MAX_QUERY_CHARS = 1000
MAX_HISTORY_TURNS = 20
MAX_TURN_CHARS = 4000
HISTORY_ROLES = ("user", "model")

# Only the real question counts toward the limits: the browser's CORS
# preflight (OPTIONS) for each question would otherwise halve every limit.
LIMITED_METHODS = ["POST"]


def _with_cors(response):
    origin = request.headers.get("Origin")
    if origin in Config.ALLOWED_ORIGINS:
        response.headers["Access-Control-Allow-Origin"] = origin
    return response


def _clean_history(raw_history):
    """Keep well-formed {role, parts:[{text}]} turns, newest MAX_HISTORY_TURNS."""
    if not isinstance(raw_history, list):
        return []
    cleaned = []
    for item in raw_history:
        if not isinstance(item, dict) or item.get("role") not in HISTORY_ROLES:
            continue
        parts = item.get("parts")
        if not isinstance(parts, list) or not parts or not isinstance(parts[0], dict):
            continue
        text = parts[0].get("text")
        if not isinstance(text, str) or not text.strip():
            continue
        cleaned.append(
            {"role": item["role"], "parts": [{"text": text.strip()[:MAX_TURN_CHARS]}]}
        )
    return cleaned[-MAX_HISTORY_TURNS:]


# a random id the chat makes per page load, to group one conversation's turns in the log
SESSION_PATTERN = re.compile(r"[A-Za-z0-9-]{8,64}")

chat_log = ChatLog(Config.CHAT_LOG_DIR, Config.CHAT_LOG_ENABLED)


def _session_id(value) -> str:
    return value if isinstance(value, str) and SESSION_PATTERN.fullmatch(value) else ""


def _preflight():
    response = _with_cors(make_response())
    if "Access-Control-Allow-Origin" in response.headers:
        response.headers["Access-Control-Allow-Headers"] = "Content-Type, Authorization"
        response.headers["Access-Control-Allow-Methods"] = "POST, OPTIONS"
    return response


def _bad_request(message):
    return _with_cors(jsonify({"error": message})), 400


@app.errorhandler(413)
def request_too_large(e):
    response = jsonify({"error": "That request is too long. Please ask a shorter question."})
    return _with_cors(response), 413


@app.errorhandler(429)
def rate_limit_exceeded(e):
    response = jsonify(
        {"error": "Too many requests. Please wait a moment before asking again."}
    )
    return _with_cors(response), 429


@app.route("/ask", methods=["POST", "OPTIONS"])
@limiter.limit(Config.RATE_LIMIT_PER_MINUTE, methods=LIMITED_METHODS)
@limiter.limit(Config.RATE_LIMIT_PER_DAY, methods=LIMITED_METHODS)
@limiter.limit(
    Config.RATE_LIMIT_GLOBAL_PER_MINUTE,
    key_func=lambda: "global",
    methods=LIMITED_METHODS,
)
@limiter.limit(
    Config.RATE_LIMIT_GLOBAL_PER_DAY,
    key_func=lambda: "global",
    methods=LIMITED_METHODS,
)
def ask_justin_ai():
    if request.method == "OPTIONS":
        return _preflight()

    data = request.get_json(silent=True)
    if not isinstance(data, dict) or not isinstance(data.get("query"), str):
        return _bad_request("Invalid request: 'query' must be a string.")

    user_query = data["query"].strip()
    if not user_query:
        return _bad_request("Invalid request: 'query' is empty.")
    if len(user_query) > MAX_QUERY_CHARS:
        return _bad_request(
            f"Your question is too long. Please keep it under {MAX_QUERY_CHARS} characters."
        )

    events = pipeline.answer_events(
        user_query, _clean_history(data.get("history", [])), _session_id(data.get("session")), chat_log
    )
    if data.get("stream") is True:
        return _streamed(events)
    return _collected(events)


def _streamed(events):
    """Each step is sent the moment it happens, one JSON object per line."""
    lines = (json.dumps(event, ensure_ascii=False) + "\n" for event in events)
    response = Response(stream_with_context(lines), mimetype="application/x-ndjson")
    response.headers["Cache-Control"] = "no-cache"
    return _with_cors(response)


def _collected(events):
    """The whole answer as one JSON reply, for a chat that did not ask for steps."""
    *_, last = events
    if last["type"] == "error":
        body = {k: v for k, v in last.items() if k not in ("type", "http_status")}
        return _with_cors(jsonify(body)), last["http_status"]
    body = {k: v for k, v in last.items() if k != "type"}
    return _with_cors(jsonify(body)), 200


@app.route("/rate", methods=["POST", "OPTIONS"])
@limiter.limit(Config.RATE_LIMIT_RATINGS_PER_MINUTE, methods=LIMITED_METHODS)
@limiter.limit(Config.RATE_LIMIT_RATINGS_PER_DAY, methods=LIMITED_METHODS)
@limiter.limit(Config.RATE_LIMIT_RATINGS_GLOBAL_PER_DAY, key_func=lambda: "global", methods=LIMITED_METHODS)
def rate_answer():
    """Save a visitor's 1-5 rating of an answer this server gave."""
    if request.method == "OPTIONS":
        return _preflight()
    data = request.get_json(silent=True)
    if not isinstance(data, dict):
        return _bad_request("Invalid request.")
    rating = data.get("rating")
    if isinstance(rating, bool) or not isinstance(rating, int) or not MIN_RATING <= rating <= MAX_RATING:
        return _bad_request(f"A rating is a whole number from {MIN_RATING} to {MAX_RATING}.")
    answer_id = data.get("id")
    if not chat_log.can_rate(answer_id):
        return _with_cors(jsonify({"error": "That answer can no longer be rated."})), 404
    try:
        chat_log.record_rating(answer_id, rating)
    except Exception as e:
        print(f"RATING WRITE FAILED: {type(e).__name__}: {e}")
        return _with_cors(jsonify({"error": "The rating could not be saved."})), 500
    return _with_cors(jsonify({"saved": chat_log.enabled})), 200


if __name__ == "__main__":
    # development only; serve.py runs the real server
    app.run(host="127.0.0.1", port=5001)
