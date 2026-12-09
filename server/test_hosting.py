"""Tests for serving the backend from Justin's PC behind Tailscale Funnel.

Run from server/:  python -m pytest -q
"""
import os

os.environ.setdefault("LLM_BASE_URL", "http://127.0.0.1:9/v1")

import pytest

import app as appmod
import serve
from config import Config

SITE = "https://justinstutlerai.netlify.app"


@pytest.fixture
def http():
    appmod.limiter.reset()
    return appmod.app.test_client()


# --- serving ------------------------------------------------------------------

def test_waitress_listens_on_this_pc_only():
    # Funnel is the only way in; anything else on the network must not reach it
    assert serve.waitress_options()["host"] == "127.0.0.1"


def test_waitress_caps_request_bodies_and_threads():
    options = serve.waitress_options()
    # above Flask's limit (Flask answers with CORS headers), but still bounded
    assert appmod.MAX_BODY_BYTES < options["max_request_body_size"] <= 4 * appmod.MAX_BODY_BYTES
    assert 1 <= options["threads"] <= 8


def test_debug_mode_is_off():
    assert not appmod.app.debug


# --- model defaults -------------------------------------------------------------

def test_model_defaults_point_at_local_ollama(monkeypatch):
    import importlib
    import config
    for name in ("LLM_BASE_URL", "LLM_API_KEY", "LLM_MODEL"):
        monkeypatch.delenv(name, raising=False)
    monkeypatch.setattr(config, "load_dotenv", lambda *a, **k: None, raising=False)
    try:
        fresh = importlib.reload(config).Config
        assert fresh.LLM_BASE_URL == "http://127.0.0.1:11434/v1"
        assert fresh.LLM_MODEL == "portfolio-chat"
        assert fresh.LLM_API_KEY  # the SDK needs a non-empty value; Ollama ignores it
    finally:
        monkeypatch.undo()
        importlib.reload(config)


# --- CORS -----------------------------------------------------------------------

def test_the_live_site_is_an_allowed_origin():
    assert SITE in Config.ALLOWED_ORIGINS


def test_preflight_from_the_site_is_allowed(http):
    r = http.open("/ask", method="OPTIONS", headers={"Origin": SITE})
    assert r.headers.get("Access-Control-Allow-Origin") == SITE
    assert "POST" in r.headers.get("Access-Control-Allow-Methods", "")


@pytest.mark.parametrize("method", ["OPTIONS", "POST"])
def test_other_sites_get_no_cors_access(http, method):
    r = http.open("/ask", method=method, json={"query": ""},
                  headers={"Origin": "https://evil.example"})
    assert "Access-Control-Allow-Origin" not in r.headers


def test_unknown_paths_get_no_cors_access(http):
    r = http.get("/anything", headers={"Origin": "https://evil.example"})
    assert r.status_code == 404
    assert "Access-Control-Allow-Origin" not in r.headers


# --- request size -----------------------------------------------------------------

def test_oversized_bodies_are_rejected_before_reading(http):
    big = "x" * (appmod.MAX_BODY_BYTES + 1)
    r = http.post("/ask", data=big, content_type="application/json",
                  headers={"Origin": SITE, "X-Forwarded-For": "203.0.113.50"})
    assert r.status_code == 413
    assert r.headers.get("Access-Control-Allow-Origin") == SITE  # the chat can show why
