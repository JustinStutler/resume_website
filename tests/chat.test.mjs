import test from 'node:test';
import assert from 'node:assert/strict';
import { escapeHtml, safeLink } from '../client/js/chat/sanitize.js';
import {
    backendCandidates, historyForRequest, failureMessage, postQuestion, dropUnansweredQuestion, MAX_HISTORY_TURNS
} from '../client/js/api.js';

const SITE = 'https://justinstutlerai.netlify.app/';
const config = { IS_LOCAL_DEVELOPMENT: false, BACKEND_URL: 'https://pc.example.ts.net/ask', LOCAL_BACKEND_URL: 'http://localhost:5001/ask' };

test('visitor text is escaped, so typed HTML shows literally', () => {
    assert.equal(escapeHtml('<img src=x onerror="a()"> & \'b\''),
        '&lt;img src=x onerror=&quot;a()&quot;&gt; &amp; &#39;b&#39;');
});

test('answer links: web, mail and in-site routes allowed; script and data URLs refused', () => {
    assert.deepEqual(safeLink('https://github.com/JustinStutler', SITE), { href: 'https://github.com/JustinStutler', external: true });
    assert.deepEqual(safeLink('mailto:StutlerJustin@gmail.com', SITE), { href: 'mailto:StutlerJustin@gmail.com', external: false });
    assert.deepEqual(safeLink('#/wiki/query-flow', SITE), { href: '#/wiki/query-flow', external: false });
    assert.equal(safeLink(SITE + '#/wiki/home', SITE).external, false);
    for (const bad of ['javascript:alert(1)', ' JavaScript:alert(1)', 'data:text/html,x', 'vbscript:x', '/relative', '', null]) {
        assert.equal(safeLink(bad, SITE), null, String(bad));
    }
});

test('visitors on the live site only ever call the self-hosted backend', () => {
    assert.deepEqual(backendCandidates(config, null), ['https://pc.example.ts.net/ask']);
    assert.deepEqual(backendCandidates({ ...config, IS_LOCAL_DEVELOPMENT: true }, null), ['http://localhost:5001/ask']);
    assert.deepEqual(backendCandidates(config, 'https://pc.example.ts.net/ask'), ['https://pc.example.ts.net/ask']);
});

test('history sent with a question excludes that question and keeps only recent turns', () => {
    const turns = Array.from({ length: 30 }, (_, i) => ({ role: 'user', parts: [{ text: 't' + i }] }));
    const sent = historyForRequest(turns);
    assert.equal(sent.length, MAX_HISTORY_TURNS);
    assert.equal(sent.at(-1).parts[0].text, 't28');
    assert.deepEqual(historyForRequest([{ role: 'user', parts: [{ text: 'q' }] }]), []);
});

test('a question that got no answer is taken back out of the history', () => {
    const history = [{ role: 'model', parts: [{ text: 'Hi!' }] }, { role: 'user', parts: [{ text: 'q' }] }];
    dropUnansweredQuestion(history, 'q');
    assert.deepEqual(history.map(t => t.role), ['model']);
    dropUnansweredQuestion(history, 'q'); // nothing to drop: left alone
    assert.equal(history.length, 1);
});

test('every failure gets a specific, non-empty message', () => {
    const unavailable = 'The AI assistant is temporarily unavailable...';
    assert.equal(failureMessage({ errorStatus: 503, data: { response: unavailable } }), unavailable);
    assert.match(failureMessage({ errorStatus: 429, data: null }), /wait a moment/);
    assert.match(failureMessage({ errorStatus: 400, data: { error: 'Your question is too long. Please keep it under 1000 characters.' } }), /too long/);
    assert.match(failureMessage({ errorStatus: 400, data: { error: "Invalid request: 'query' is empty." } }), /rephrase/);
    assert.match(failureMessage({ errorStatus: 'TIMEOUT', data: null }), /too long to answer/);
    assert.doesNotMatch(failureMessage({ errorStatus: 'TIMEOUT', data: null }), /wak/);
    assert.match(failureMessage({ errorStatus: 413, data: null }), /too long/);
    assert.match(failureMessage({ errorStatus: 500, data: null }), /went wrong/);
});

test('a backend that cannot be reached at all (PC off) shows the unavailable message', () => {
    // with the PC off nothing answers, or Funnel answers 502/504 without CORS
    // headers, which the browser also reports as a network error
    for (const errorStatus of ['NETWORK_ERROR', 502, 504]) {
        assert.match(failureMessage({ errorStatus, data: null }), /temporarily unavailable/, String(errorStatus));
    }
});

const reply = (status, body) => async () => ({ ok: status < 400, status, json: async () => body });
const quiet = fn => async () => { const [e, w] = [console.error, console.warn]; console.error = console.warn = () => {}; try { await fn(); } finally { console.error = e; console.warn = w; } };

test('postQuestion reports answers, HTTP errors, bad bodies, network errors and timeouts', quiet(async () => {
    assert.deepEqual(await postQuestion('u', {}, reply(200, { response: 'hi' })), { success: true, data: { response: 'hi' }, errorStatus: null });
    assert.equal((await postQuestion('u', {}, reply(503, { response: 'down' }))).errorStatus, 503);
    assert.equal((await postQuestion('u', {}, reply(200, { nope: 1 }))).errorStatus, 'BAD_RESPONSE');
    assert.equal((await postQuestion('u', {}, async () => { throw new TypeError('Failed to fetch'); })).errorStatus, 'NETWORK_ERROR');
    const hang = (_url, { signal }) => new Promise((_, reject) => signal.addEventListener('abort', () => reject(Object.assign(new Error('aborted'), { name: 'AbortError' }))));
    assert.equal((await postQuestion('u', {}, hang, 10)).errorStatus, 'TIMEOUT');
}));

test('pages an answer used are read safely, and an older server sends none', async () => {
    const { pagesRead } = await import('../client/js/api.js');
    assert.deepEqual(pagesRead({ response: 'x' }), []);
    assert.deepEqual(pagesRead({ pages: 'projects' }), []);
    assert.deepEqual(pagesRead({ pages: [{ id: 'projects', title: 'Projects' }, null, { id: 3 }] }), [{ id: 'projects', title: 'Projects' }]);
});

test('the next question is read only when the server sends text', async () => {
    const { nextQuestion } = await import('../client/js/api.js');
    assert.equal(nextQuestion({ next_question: ' Who won? ' }), 'Who won?');
    for (const data of [null, {}, { next_question: 3 }]) assert.equal(nextQuestion(data), '');
});

// --- step-by-step replies, stats and ratings --------------------------------
import { splitLines, readEvents, rateUrl, STREAM_TYPE } from '../client/js/chat/stream.js';
import { formatMs, formatCount, summaryText, tokenText } from '../client/js/chat/steps.js';
import { sendRating } from '../client/js/chat/rating.js';
import { streamOutcome, answerId } from '../client/js/api.js';

const streamed = (chunks, status = 200) => async () => new Response(
    new ReadableStream({ start(c) { for (const chunk of chunks) c.enqueue(new TextEncoder().encode(chunk)); c.close(); } }),
    { status, headers: { 'content-type': STREAM_TYPE } });

test('received text is split into whole lines, keeping the unfinished rest', () => {
    assert.deepEqual(splitLines('{"a":1}\n{"b"'), { lines: ['{"a":1}'], rest: '{"b"' });
    assert.deepEqual(splitLines('\n\n'), { lines: [], rest: '' });
});

test('each step event is handed on as it arrives, even when split across chunks', async () => {
    const seen = [];
    const response = await streamed(['{"type":"start","id":"x"}\n{"type":"st', 'ep","key":"scope","status":"active"}\nnot json\n', '{"type":"answer","response":"hi"}'])();
    const last = await readEvents(response, event => seen.push(event.type));
    assert.deepEqual(seen, ['start', 'step', 'answer']);
    assert.equal(last.response, 'hi');
});

test('postQuestion follows a step-by-step reply to its answer or error', quiet(async () => {
    const events = [];
    const handlers = { onConnected: () => events.push('connected'), onEvent: e => events.push(e.type) };
    const ok = await postQuestion('u', {}, streamed(['{"type":"start"}\n', '{"type":"answer","response":"hi","id":"' + 'a'.repeat(32) + '"}\n']), 1000, handlers);
    assert.equal(ok.success, true);
    assert.equal(ok.data.response, 'hi');
    assert.deepEqual(events, ['connected', 'start', 'answer']);
    const down = await postQuestion('u', {}, streamed(['{"type":"error","http_status":503,"response":"down"}\n']));
    assert.deepEqual([down.success, down.errorStatus, failureMessage(down)], [false, 503, 'down']);
    assert.equal((await postQuestion('u', {}, streamed(['{"type":"start"}\n']))).errorStatus, 'BAD_RESPONSE');
}));

test('outcome, answer id and rating address are read safely', () => {
    assert.equal(streamOutcome(null).errorStatus, 'BAD_RESPONSE');
    assert.equal(streamOutcome({ type: 'error' }).errorStatus, 500);
    assert.equal(answerId({ id: 'f'.repeat(32) }), 'f'.repeat(32));
    for (const bad of [{ id: '../x' }, { id: 5 }, null]) assert.equal(answerId(bad), '');
    assert.equal(rateUrl('https://pc.example.ts.net/ask'), 'https://pc.example.ts.net/rate');
});

test('times, tokens and the folded summary read plainly', () => {
    assert.equal(formatMs(850.4), '850 ms');
    assert.equal(formatMs(12345), '12.3 s');
    assert.equal(formatCount(2431), '2,431');
    assert.equal(tokenText({ calls: 1, prompt_tokens: 1204, completion_tokens: 56 }), '1,204 in · 56 out');
    assert.equal(tokenText({ calls: 0 }), '');
    assert.equal(summaryText({ totalMs: 9800, stats: { total_tokens: 2431, model_calls: 3 } }), 'Answered in 9.8 s · 2,431 tokens · 3 model calls');
    assert.equal(summaryText({ totalMs: 120, stats: { total_tokens: 0, model_calls: 0 } }), 'Answered in 120 ms');
    assert.equal(summaryText({ totalMs: 2000, stats: { total_tokens: 1, model_calls: 1 } }), 'Answered in 2.0 s · 1 token · 1 model call');
});

test('a rating is sent as id and number, and a failure is reported not thrown', async () => {
    let sent;
    assert.equal(await sendRating('r', 'abc', 4, async (url, options) => { sent = [url, JSON.parse(options.body)]; return { ok: true }; }), true);
    assert.deepEqual(sent, ['r', { id: 'abc', rating: 4 }]);
    assert.equal(await sendRating('r', 'abc', 4, async () => ({ ok: false })), false);
    assert.equal(await sendRating('r', 'abc', 4, async () => { throw new TypeError('offline'); }), false);
});

test('openAssistant opens the chat without asking a question', async () => {
    const saved = globalThis.document;
    globalThis.document = new EventTarget();
    try {
        const { openAssistant, onOpen, onAsk } = await import('../client/js/chat/questions.js');
        let opened = 0, asked = 0;
        onOpen(() => { opened++; });
        onAsk(() => { asked++; });
        openAssistant();
        assert.equal(opened, 1);
        assert.equal(asked, 0);
    } finally {
        globalThis.document = saved;
    }
});
