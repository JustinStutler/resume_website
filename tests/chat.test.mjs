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
