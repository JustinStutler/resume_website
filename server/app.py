# server/app.py
from flask import Flask, request, jsonify, make_response
from flask_cors import CORS
from flask_limiter import Limiter
from flask_limiter.util import get_remote_address
from werkzeug.middleware.proxy_fix import ProxyFix
import ai_service
import scope_guard
from ai_service import client, MODEL_NAME
from config import Config
from model_errors import ProviderUnavailable, UNAVAILABLE_MESSAGE

app = Flask(__name__)

# Requests reach the app through proxies, so the socket address is a proxy's,
# not the visitor's: keyed on that, the "per visitor" limits below would really
# be one limit shared by everyone. Render's edge is Cloudflare, which puts the
# visitor's address in CF-Connecting-IP and overwrites any value a visitor sends
# themselves. Elsewhere, fall back to the last X-Forwarded-For hop.
app.wsgi_app = ProxyFix(app.wsgi_app, x_for=1)


def visitor_address():
    return request.headers.get("CF-Connecting-IP") or get_remote_address()


# Basic CORS setup (allows everything by default, but we fine-tune in handlers)
CORS(app)

limiter = Limiter(
    key_func=visitor_address,
    app=app,
    default_limits=[],
    headers_enabled=True,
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
        # bad API key, no credits or free quota used up: say so plainly
        print(f"MODEL PROVIDER UNAVAILABLE: {e}")
        # the provider's status (401 bad key, 402 no credits, 429 daily quota)
        # is included so an outage can be diagnosed without server logs
        response = jsonify(
            {"error": "provider_unavailable", "status": e.status, "response": UNAVAILABLE_MESSAGE}
        )
        return _with_cors(response), 503
    except Exception as e:
        print(f"SERVER ERROR: {type(e).__name__}: {e}")
        return _with_cors(jsonify({"error": "An internal server error occurred."})), 500


if __name__ == "__main__":
    app.run(debug=True, port=5001)
