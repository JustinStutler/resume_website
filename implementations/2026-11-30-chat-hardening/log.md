# Chat assistant test pass and fixes — log

## 2026-11-30

Goal: test the AI chat end to end against what the How This Portfolio Website
Works pages (`about-this-website`, `query-flow`, `site-pages`, `tech-stack`)
describe, and fix what is broken.

### How it was tested

- Live backend (`https://resume-website-c625.onrender.com/ask`): CORS preflight
  from the Netlify origin plus six questions (site question, off-topic, greeting,
  unknown fact, follow-up with history, prompt-injection attempt).
- Local: the real Flask app on :5001 with a scripted stand-in for the OpenRouter
  client (no API key in this checkout), driven from the site in the browser pane
  (typed questions, injection strings, slow reply, quota failure, server down).
- New automated tests: `server/test_chat_api.py` (21 pytest cases, stand-in
  model, no network) and `tests/chat.test.mjs` (6 node:test cases).

### Findings

1. **Live chat is down.** Every live question, including "hi", returned the
   "free-tier model returned an empty answer" fallback within 0.4–4.5 s. The
   CORS preflight works and `openrouter/free` still exists in OpenRouter's model
   list, so the model calls are being refused on the account side (API key
   rejected, or the free-model daily quota used up). Render logs are needed to
   tell which. Not fixable from the repo. Note each question costs 3 model calls
   (up to 5 with retries), so OpenRouter's free 50-requests/day allowance
   covers only about 16 questions a day, far below the 500/day site limit.
2. **XSS from visitor input.** Visitor text was inserted with `innerHTML`;
   `<img src=x onerror=…>` typed into the chat ran.
3. **XSS from model output.** `marked.parse()` output was inserted unsanitized:
   raw HTML and `javascript:` links from the model ran or were clickable.
4. **Answer links left the site.** Links opened in the same tab, navigating
   away and losing the conversation.
5. **Per-visitor rate limits were really global on Render.** Behind Render's
   proxy every request has the proxy's address; no `ProxyFix`.
6. **CORS preflights counted toward the limits,** halving every documented limit
   for cross-origin visitors (20/min became 10/min, etc.).
7. **Malformed requests returned 500** (non-string query, non-JSON body), empty
   questions ran the whole pipeline, and question/history length was unbounded.
8. **Account-level failures were retried and misreported.** A rejected key or
   exhausted quota triggered three generation retries plus two other failing
   calls, then told the visitor the model "returned an empty answer".
9. **Frontend error paths were stubs.** The failure message was a truncated
   placeholder ("Sorry, I couldn't connect to the AI assistant. "), unexpected
   errors showed nothing, there was no request timeout, and production visitors
   fell back to `http://localhost:5001` (which can trigger a browser
   local-network permission prompt).

Verified working as documented: off-topic refusal text, fail-open scope check,
greeting short-circuit, invalid page ids dropped, 6-page cap, three retries on
empty replies, warm-up note, conversation history.

### Changes

- `server/model_errors.py` (new): classifies 401/402/403/429 provider errors as
  `ProviderUnavailable`.
- `server/scope_guard.py`, `server/ai_service.py`: re-raise provider-unavailable
  errors instead of failing open/retrying; validate the page-picker's JSON;
  honest generic failure text.
- `server/app.py`: `ProxyFix(x_for=1)`; limits apply to POST only; validated
  request body (string, non-empty, ≤1000 chars → else 400); history cleaned and
  capped (20 turns, 4000 chars each); 503 with a clear message when the provider
  is unavailable.
- `client/js/chat/sanitize.js` (new): `escapeHtml`, `safeLink`, allow-list
  `sanitizeHtml`; outside links get `target="_blank" rel="noopener noreferrer"`.
- `client/js/ui.js`: visitor text escaped; model markdown sanitized.
- `client/js/api.js`: rewritten request path: 120 s timeout, Render only in
  production, history capped at 20 turns, specific messages for 400/429/503/
  timeout/network/other, failure messages kept out of model history.
- `client/index.html`: chat input `maxlength="1000"`; chat log `role="log"
  aria-live="polite"`.
- `query-flow.md`: documented the provider-unavailable and unreachable cases.

### Results

- `python -m pytest` (server): 21 passed. Against the original server code the
  same file fails 12 (the validation, provider and rate-limit cases).
- `node --test tests/*.test.mjs`: 23 passed (17 existing + 6 new).
- `python server/test_vault_integrity.py`: passed. `gen_wiki_index.py` rerun
  (index unchanged; only page body text changed).
- Browser re-check: injection strings render as text, `javascript:` link
  dropped, `<hr>` kept, outside link opens in a new tab, off-topic refusal,
  503 message, warm-up note shown then cleared, input disabled while busy,
  server-down message.

### Not done

- Live outage (finding 1) needs the owner to check Render logs and the
  OpenRouter key/credits. Fixes here are not deployed.
- `ProxyFix(x_for=1)` assumes one proxy hop on Render; confirm per-visitor
  limits from the `X-RateLimit-*` headers after deploying.

## 2026-12-01 — review fixes before deploying

Code review (code-reviewer agent): no critical/high findings. Acted on:

- **Rate-limit key on Render.** Live response headers show Cloudflare in front of
  Render (`server: cloudflare`, `cf-ray`), so `X-Forwarded-For`'s last hop could
  be a Cloudflare edge shared by many visitors. Visitors are now keyed on
  `CF-Connecting-IP` (set and overwritten by Cloudflare), falling back to the
  ProxyFix'd address elsewhere.
- **Outage rule narrowed.** Only 401, 402 and the 429 "free-models-per-day"
  quota stop the pipeline. Per-minute 429 bursts and 403 moderation refusals
  go back to the normal path (scope check fails open, selection falls back,
  generation retries), with a 2 s pause before retrying a 429.
- **Diagnosable outages.** The 503 body now includes the provider's HTTP
  status, so the live failure cause can be read without Render logs.
- **History after a failure.** The unanswered question is removed from the
  history, so the model never sees two questions in a row.
- **Sanitizer DOM check.** Ten mutation/namespace/attribute payloads (svg and
  math namespace tricks, `<noscript>`/`<template>` content, mixed-case and
  whitespace `javascript:` links, `formaction`, `srcdoc`, event attributes) run
  through `sanitizeHtml` in the browser: none executed, no attributes left
  except a validated `href`/`target`/`rel`. Node has no DOM, so this check is
  manual, not in the test suite.
- Markdown images are intentionally dropped from chat answers (answers are
  prose; the prompt never asks for images).

Results: server pytest 24 passed; `node --test tests/*.test.mjs` 24 passed.

Deploy decision (user): ship everything on `codex/academics-timeline`, i.e.
the approved pages-1.2.0 redesign plus these chat fixes, by fast-forwarding
`main`.

## 2026-12-01 — deployed

- `main` fast-forwarded to 666c2b6 (pages-1.2.0 redesign + chat fixes) and
  pushed; Netlify and Render redeployed automatically within a few minutes.
- Live backend: empty question → 400; preflights no longer carry rate-limit
  headers (not counted); CORS still allows the Netlify origin.
- **Live outage cause: OpenRouter returns 401 for every call**, i.e. the
  `OPENROUTER_API_KEY` set on Render is rejected (revoked, expired, or mistyped).
  The chat now says it is temporarily unavailable instead of retrying.
  Fix: create a new key at openrouter.ai and set it as `OPENROUTER_API_KEY` in
  the Render service's environment; Render restarts the service on save.
- Live site check: home page renders, visitor HTML shows as text, chat shows the
  unavailable message.
