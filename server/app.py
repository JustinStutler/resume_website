# server/app.py
import ipaddress

from flask import Flask, request, jsonify, make_response
from flask_limiter import Limiter
from flask_limiter.util import get_remote_address
from werkzeug.middleware.proxy_fix import ProxyFix
import ai_service
import scope_guard
from ai_service import client, MODEL_NAME
from config import Config
from model_errors import ProviderUnavailable, UNAVAILABLE_MESSAGE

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
    # --- 1. CORS Preflight Handling ---
    if request.method == "OPTIONS":
        response = _with_cors(make_response())
        if "Access-Control-Allow-Origin" in response.headers:
            response.headers["Access-Control-Allow-Headers"] = (
                "Content-Type, Authorization"
            )
            response.headers["Access-Control-Allow-Methods"] = "POST, OPTIONS"
        return response

    # --- 2. Validate the request ---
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

    valid_history = _clean_history(data.get("history", []))

    # --- 3. Answer ---
    try:
        # A. Scope Guard (Stage 0): reject off-topic queries
        if not scope_guard.check_scope(user_query, client, MODEL_NAME):
            print(f"DEBUG: Query: '{user_query}' -> OUT OF SCOPE (rejected)")
            return _with_cors(jsonify({"response": scope_guard.HARD_REFUSAL})), 200

        # B. Select Context (The "Router")
        selected_keys = ai_service.select_context(user_query, valid_history[-4:])
        print(f"DEBUG: Query: '{user_query}' -> Selected Context: {selected_keys}")

        # C. Generate Answer (The "Generator")
        bot_response = ai_service.generate_answer(
            user_query, valid_history, selected_keys
        )
        return _with_cors(jsonify({"response": bot_response})), 200

    except ProviderUnavailable as e:
        # Ollama stopped or the model is missing: say so plainly
        print(f"MODEL PROVIDER UNAVAILABLE: {e}")
        # the status (404 model missing, 503 Ollama unreachable) is included so an outage can be diagnosed without server logs
        response = jsonify(
            {"error": "provider_unavailable", "status": e.status, "response": UNAVAILABLE_MESSAGE}
        )
        return _with_cors(response), 503
    except Exception as e:
        print(f"SERVER ERROR: {type(e).__name__}: {e}")
        return _with_cors(jsonify({"error": "An internal server error occurred."})), 500


if __name__ == "__main__":
    # development only; serve.py runs the real server
    app.run(host="127.0.0.1", port=5001)
