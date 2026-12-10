"""Tests for the step-by-step chat reply, the chat log, ratings and the export.

Run from server/:  python -m pytest -q
"""
import json

import pytest

import ai_service
import app as appmod
import export_chat_logs
import model_status
import search
from chat_log import ChatLog
from test_chat_api import FakeModel, _no_embeddings, _status_error, _stream

FULL_STEPS = ["prepared", "model", "scope", "search", "answer"]


class Usage:
    def __init__(self, prompt, completion):
        self.prompt_tokens, self.completion_tokens = prompt, completion


class CountingModel(FakeModel):
    """FakeModel whose replies report 100 prompt and 10 completion tokens each."""

    def create(self, model, messages, **options):
        self.calls.append(messages)
        self.options.append(options)
        if self.fail is not None:
            raise self.fail
        if options.get("stream"):
            return _stream(self.answer, Usage(100, 10))
        content = '{"in_scope": %s}' % ("true" if self.in_scope else "false")
        reply = _stream_free_reply(content)
        reply.usage = Usage(100, 10)
        return reply


def _stream_free_reply(content):
    message = type("Message", (), {"content": content})()
    return type("Response", (), {"choices": [type("Choice", (), {"message": message})()]})()


@pytest.fixture
def log(monkeypatch, tmp_path):
    chat_log = ChatLog(tmp_path / "chat-logs")
    monkeypatch.setattr(appmod, "chat_log", chat_log)
    return chat_log


@pytest.fixture
def model(monkeypatch, log):
    fake = CountingModel(answer="He built a chat.\nNext: What else did he build?")
    monkeypatch.setattr(ai_service, "client", fake)
    monkeypatch.setattr(search, "embed", _no_embeddings)
    monkeypatch.setattr(model_status, "model_state", lambda *a, **k: model_status.READY)
    appmod.limiter.reset()
    return fake


@pytest.fixture
def http():
    return appmod.app.test_client()


def stream(http, query, **extra):
    reply = http.post("/ask", json={"query": query, "stream": True, "session": "session-1234", **extra})
    assert reply.status_code == 200
    assert reply.mimetype == "application/x-ndjson"
    return [json.loads(line) for line in reply.get_data(as_text=True).splitlines()]


def log_lines(log, kind):
    return [json.loads(line) for path in sorted((log.folder / kind).glob("*.jsonl")) for line in path.open(encoding="utf-8")]


def test_streamed_reply_reports_each_step_in_order(model, http):
    events = stream(http, "What has he built?")
    assert events[0]["type"] == "start"
    assert [s["key"] for s in events[0]["steps"]] == FULL_STEPS
    steps = [(e["key"], e["status"]) for e in events if e["type"] == "step"]
    assert steps == [("prepared", "done")] + [(k, s) for k in FULL_STEPS[1:] for s in ("active", "done")]
    assert "".join(e["text"] for e in events if e["type"] == "delta") == "He built a chat.\n"
    final = events[-1]
    assert final["type"] == "answer" and final["response"] == "He built a chat."
    assert final["id"] == events[0]["id"]
    assert final["next_question"] == "What else did he build?"


def test_tokens_and_times_are_counted_per_step_and_in_total(model, http):
    stats = stream(http, "What has he built?")[-1]["stats"]
    by_key = {s["key"]: s for s in stats["steps"]}
    assert by_key["model"]["calls"] == by_key["search"]["calls"] == 0
    for key in ("scope", "answer"):
        assert (by_key[key]["prompt_tokens"], by_key[key]["completion_tokens"], by_key[key]["calls"]) == (100, 10, 1)
    assert stats["total_tokens"] == 220 and stats["model_calls"] == 2
    assert stats["total_ms"] >= sum(s["ms"] for s in stats["steps"])


def test_off_topic_question_stops_after_the_check(model, http):
    model.in_scope = False
    events = stream(http, "What is the capital of France?")
    statuses = {e["key"]: e["status"] for e in events if e["type"] == "step"}
    assert statuses == {"prepared": "done", "model": "done", "scope": "stopped", "search": "skipped", "answer": "skipped"}
    assert events[-1]["type"] == "answer" and events[-1]["next_question"]
    assert log_lines(appmod.chat_log, "interactions")[0]["kind"] == "off_topic"


def test_small_talk_has_one_quick_step_and_no_model_call(model, http):
    events = stream(http, "hello")
    assert [s["key"] for s in events[0]["steps"]] == ["reply"]
    assert events[-1]["stats"]["model_calls"] == 0
    assert model.calls == []


def test_an_outage_mid_answer_ends_the_stream_with_an_error(model, http):
    model.fail = _status_error(404, "model not found")
    events = stream(http, "What has he built?")
    assert {"key": "scope", "status": "failed"}.items() <= next(e for e in events if e.get("status") == "failed").items()
    assert events[-1]["type"] == "error" and events[-1]["http_status"] == 503
    assert log_lines(appmod.chat_log, "interactions")[0]["kind"] == "error"


def test_a_chat_that_does_not_ask_for_steps_still_gets_one_reply(model, http):
    reply = http.post("/ask", json={"query": "What has he built?"})
    body = reply.get_json()
    assert reply.status_code == 200
    assert body["response"] == "He built a chat." and len(body["id"]) == 32
    assert body["stats"]["total_tokens"] == 220


def test_each_question_is_logged_with_its_answer_and_no_ip(model, http):
    stream(http, "What has he built?", history=[{"role": "user", "parts": [{"text": "hi"}]}])
    [record] = log_lines(appmod.chat_log, "interactions")
    assert record["kind"] == "answer" and record["query"] == "What has he built?"
    assert record["answer"] == "He built a chat." and record["session"] == "session-1234"
    assert record["pages"] and record["history"][0]["parts"][0]["text"] == "hi"
    assert record["stats"]["total_tokens"] == 220
    assert "203.0.113" not in json.dumps(record) and "ip" not in record
    assert (appmod.chat_log.folder / "README.md").exists()


def test_a_bad_session_id_is_not_stored(model, http):
    stream(http, "What has he built?", session="<script>")
    assert log_lines(appmod.chat_log, "interactions")[0]["session"] == ""


def test_an_answer_can_be_rated_one_to_five(model, http):
    answer_id = stream(http, "What has he built?")[-1]["id"]
    assert http.post("/rate", json={"id": answer_id, "rating": 4}).status_code == 200
    assert http.post("/rate", json={"id": answer_id, "rating": 5}).status_code == 200
    assert [r["rating"] for r in log_lines(appmod.chat_log, "ratings")] == [4, 5]


@pytest.mark.parametrize("rating", [0, 6, 3.5, "5", True, None])
def test_ratings_outside_one_to_five_are_refused(model, http, rating):
    answer_id = stream(http, "What has he built?")[-1]["id"]
    assert http.post("/rate", json={"id": answer_id, "rating": rating}).status_code == 400


def test_only_answers_this_server_gave_can_be_rated(model, http):
    assert http.post("/rate", json={"id": "f" * 32, "rating": 5}).status_code == 404
    assert http.post("/rate", json={"id": "../../etc", "rating": 5}).status_code == 404
    assert not (appmod.chat_log.folder / "ratings").exists()


def test_a_failed_answer_cannot_be_rated(model, http):
    model.fail = _status_error(404, "model not found")
    answer_id = stream(http, "What has he built?")[0]["id"]
    assert http.post("/rate", json={"id": answer_id, "rating": 1}).status_code == 404


def test_one_answer_takes_only_a_few_ratings(model, http):
    answer_id = stream(http, "What has he built?")[-1]["id"]
    codes = [http.post("/rate", json={"id": answer_id, "rating": 5}).status_code for _ in range(5)]
    assert codes == [200, 200, 200, 404, 404]


def test_a_broken_character_in_a_question_does_not_lose_the_answer(model, http):
    reply = http.post("/ask", data='{"query": "\\ud800hi"}', content_type="application/json")
    assert reply.status_code == 200
    assert len(log_lines(appmod.chat_log, "interactions")) == 1


def test_logging_can_be_turned_off(model, http, monkeypatch, tmp_path):
    monkeypatch.setattr(appmod, "chat_log", ChatLog(tmp_path / "off", enabled=False))
    answer_id = stream(http, "What has he built?")[-1]["id"]
    reply = http.post("/rate", json={"id": answer_id, "rating": 5})
    assert reply.status_code == 200 and reply.get_json()["saved"] is False
    assert not (tmp_path / "off").exists()


def test_export_joins_answers_to_their_latest_rating(model, http):
    first = stream(http, "What has he built?")[-1]["id"]
    stream(http, "What else?")
    stream(http, "hello")
    http.post("/rate", json={"id": first, "rating": 2})
    http.post("/rate", json={"id": first, "rating": 5})

    rows = export_chat_logs.export(appmod.chat_log.folder)
    assert len(rows) == 2  # the greeting is not a real answer
    assert rows[0]["rating"] == 5 and rows[1]["rating"] is None
    assert rows[0]["messages"][-2:] == [
        {"role": "user", "content": "What has he built?"},
        {"role": "assistant", "content": "He built a chat."},
    ]
    assert [r["id"] for r in export_chat_logs.export(appmod.chat_log.folder, min_rating=4)] == [first]


def test_the_search_step_names_the_pages_it_found(model, http):
    events = stream(http, "Tell me about the house prices project")
    search_done = next(e for e in events if e.get("key") == "search" and e["status"] == "done")
    assert "house-prices" in [p["id"] for p in search_done["pages"]]
    assert "House Prices" in model.calls[-1][-1]["content"]


def test_prepared_answers_skip_every_model_step(model, http):
    events = stream(http, "Is he open to remote work?")
    assert [s["key"] for s in events[0]["steps"]] == ["prepared"]
    assert events[-1]["source"] == "prepared" and "remote" in events[-1]["response"]
    assert model.calls == []


def test_model_state_reads_ollamas_loaded_models(monkeypatch):
    class Reply:
        def __init__(self, names):
            self.body = json.dumps({"models": [{"name": n} for n in names]}).encode()

        def read(self, *a):
            return self.body

        def __enter__(self):
            return self

        def __exit__(self, *a):
            return False

    monkeypatch.setattr(model_status, "urlopen", lambda url, timeout: Reply(["portfolio-chat:latest"]))
    assert model_status.model_state("portfolio-chat", "http://x/v1") == model_status.READY
    monkeypatch.setattr(model_status, "urlopen", lambda url, timeout: Reply(["other:latest"]))
    assert model_status.model_state("portfolio-chat", "http://x/v1") == model_status.LOADING

    def refuse(url, timeout):
        raise OSError("refused")
    monkeypatch.setattr(model_status, "urlopen", refuse)
    assert model_status.model_state("portfolio-chat", "http://x/v1") == model_status.UNKNOWN
