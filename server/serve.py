"""Serve the chat backend from this PC with Waitress.

Listens on 127.0.0.1 only: Tailscale Funnel is the one way in from the
internet, and app.py trusts the X-Forwarded-For header that Funnel sets. Never
bind this to 0.0.0.0, or anyone on the local network could reach the app
directly and fake their address to dodge the rate limits.

Run from server/:  python serve.py   (local_llm/start.ps1 does this)
"""
from __future__ import annotations

import os

from waitress import serve

import pipeline
from app import MAX_BODY_BYTES, app

HOST = "127.0.0.1"
DEFAULT_PORT = 5001
# Ollama answers one question at a time, so further questions queue in these
# threads; past four in flight, even preflights wait for a free thread
THREADS = 4
# longer than the slowest full answer: up to four model calls (the on-topic
# check and three answer tries) of at most 35 s each
CHANNEL_TIMEOUT_SECONDS = 180


def waitress_options() -> dict:
    return {
        "host": HOST,
        "port": int(os.getenv("CHAT_BACKEND_PORT", str(DEFAULT_PORT))),
        "threads": THREADS,
        "channel_timeout": CHANNEL_TIMEOUT_SECONDS,
        # above Flask's own limit, so Flask sends the 413 (with CORS headers the
        # chat can read); Waitress still drops anything far larger unread
        "max_request_body_size": 2 * MAX_BODY_BYTES,
        "ident": "",  # no server name or version in replies
    }


if __name__ == "__main__":
    options = waitress_options()
    pipeline.start()
    print(f"chat backend on http://{options['host']}:{options['port']}", flush=True)
    serve(app, **options)
