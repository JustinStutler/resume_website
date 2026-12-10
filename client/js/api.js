// js/api.js
// Sends a chat question to the Flask backend and shows the outcome, step by step.

import { STREAM_TYPE, readEvents, rateUrl } from './chat/stream.js';
import { createStepTimeline } from './chat/steps.js';

// A normal answer is three model calls on the backend (five with retries, at
// most 35 s each); past this the request is abandoned instead of spinning.
export const REQUEST_TIMEOUT_MS = 120000;
// Recent turns sent as context. The server keeps at most 20 as well.
export const MAX_HISTORY_TURNS = 20;
export const MAX_QUERY_CHARS = 1000;

const CONTACT = 'You can also reach Justin directly at StutlerJustin@gmail.com.';
// same text as the backend's UNAVAILABLE_MESSAGE (server/model_errors.py)
const UNAVAILABLE = "The AI assistant is temporarily unavailable, so I can't answer right now. " +
    'Please try again later, browse the wiki above, or reach Justin directly at StutlerJustin@gmail.com.';

/**
 * Which backends to try, in order. Visitors on the live site only ever talk to
 * the self-hosted backend: falling back to their own localhost would make browsers ask for
 * local-network access and could never succeed anyway.
 * @returns {string[]}
 */
export function backendCandidates(config, activeUrl) {
    if (activeUrl) return [activeUrl];
    return [config.IS_LOCAL_DEVELOPMENT ? config.LOCAL_BACKEND_URL : config.BACKEND_URL];
}

/**
 * The conversation so far, without the question being asked (the server gets
 * that separately), trimmed to the most recent turns.
 */
export function historyForRequest(chatHistory) {
    return chatHistory.slice(0, -1).slice(-MAX_HISTORY_TURNS);
}

/**
 * Remove a question that got no answer from the end of the history, so the
 * next request doesn't send two questions in a row with no reply between them.
 */
export function dropUnansweredQuestion(chatHistory, query) {
    const last = chatHistory[chatHistory.length - 1];
    if (last && last.role === 'user' && last.parts[0].text === query) chatHistory.pop();
}

/**
 * What to tell the visitor when no answer came back.
 * @param {{ errorStatus: number|string|null, data: any }} result
 * @returns {string}
 */
export function failureMessage(result) {
    const serverText = result.data && typeof result.data.response === 'string' ? result.data.response : '';
    switch (result.errorStatus) {
        case 429:
            return "You've sent a lot of messages! Please wait a moment before asking again.";
        case 503:
            return serverText || UNAVAILABLE;
        // The backend runs on Justin's PC: while it is off nothing answers (a
        // network error), or Funnel answers 502/504 itself
        case 'NETWORK_ERROR':
        case 502:
        case 504:
            return UNAVAILABLE;
        case 413:
            return "That question is too long. Please ask a shorter one.";
        case 400:
            return (result.data && typeof result.data.error === 'string' && !result.data.error.startsWith('Invalid request'))
                ? result.data.error
                : "I couldn't read that question. Please rephrase it and try again.";
        case 'TIMEOUT':
            return "The assistant took too long to answer. Please try again in a moment. " + CONTACT;
        default:
            return "Sorry, something went wrong on the assistant's side. Please try again in a moment. " + CONTACT;
    }
}

/** Pages the server says it used, ignoring anything malformed. An older server sends none. */
export function pagesRead(data) {
    if (!Array.isArray(data?.pages)) return [];
    return data.pages.filter(page => typeof page?.id === 'string' && typeof page?.title === 'string');
}

/** The question offered as a button under an answer, or '' when there is none. */
export function nextQuestion(data) {
    return typeof data?.next_question === 'string' ? data.next_question.trim().slice(0, MAX_QUERY_CHARS) : '';
}

/** The id the server gave an answer, needed to rate it, or '' (older servers give none). */
export function answerId(data) {
    return typeof data?.id === 'string' && /^[0-9a-f]{32}$/.test(data.id) ? data.id : '';
}

async function readJson(response) {
    try { return await response.json(); } catch { return null; }
}

/** The outcome of a step-by-step reply, from its last event. */
export function streamOutcome(last) {
    if (last?.type === 'answer' && typeof last.response === 'string') return { success: true, data: last, errorStatus: null };
    if (last?.type === 'error') return { success: false, data: last, errorStatus: Number(last.http_status) || 500 };
    return { success: false, data: last, errorStatus: 'BAD_RESPONSE' };
}

/**
 * POST the question. Never throws: the outcome is in the result. A server that sends its
 * steps as they happen reports each to handlers.onEvent; an older one sends one JSON reply.
 * @param {{ onConnected?: () => void, onEvent?: (event: object) => void }} [handlers]
 * @returns {Promise<{ success: boolean, data: any, errorStatus: number|string|null }>}
 */
export async function postQuestion(url, payload, fetchImpl = fetch, timeoutMs = REQUEST_TIMEOUT_MS, handlers = {}) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
        const response = await fetchImpl(url, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload),
            signal: controller.signal,
        });
        handlers.onConnected?.();
        const type = response.headers?.get?.('content-type') || '';
        if (response.ok && type.includes(STREAM_TYPE) && response.body) {
            return streamOutcome(await readEvents(response, event => handlers.onEvent?.(event)));
        }
        const data = await readJson(response);
        if (!response.ok) {
            console.error(`API Error from ${url}: ${response.status}`, data);
            return { success: false, data, errorStatus: response.status };
        }
        if (!data || typeof data.response !== 'string') {
            return { success: false, data, errorStatus: 'BAD_RESPONSE' };
        }
        return { success: true, data, errorStatus: null };
    } catch (error) {
        const timedOut = error && error.name === 'AbortError';
        console.warn(`${timedOut ? 'Timeout' : 'Network/Fetch Error'} from ${url}:`, error && error.message);
        return { success: false, data: null, errorStatus: timedOut ? 'TIMEOUT' : 'NETWORK_ERROR' };
    } finally {
        clearTimeout(timer);
    }
}

export async function callJustinAI(queryText, callback, currentButton, mainContext, shouldFocusAfterCompletion = true) {
    const { state, ui, config } = mainContext;
    const query = typeof queryText === 'string' ? queryText.trim() : '';
    if (!query) return;

    state.setBotBusy(true, false);
    // every light bulb on the page "charges" while the assistant works (see .bulb in chat.css)
    if (typeof document !== 'undefined') document.documentElement.dataset.chat = 'working';
    const timeline = createStepTimeline(ui.addMessage('', 'bot', false, false, ['chat-steps']));
    const payload = {
        query: query.slice(0, MAX_QUERY_CHARS), history: historyForRequest(state.chatHistory), stream: true, session: state.sessionId,
    };
    let pagesShown = false;
    const showPages = pages => {
        if (pagesShown || !pages.length) return;
        pagesShown = true;
        ui.addPagesRead(pages);
    };
    const handlers = {
        onConnected: () => timeline.connected(),
        onEvent: event => {
            timeline.handle(event);
            if (event.type === 'delta' && typeof event.text === 'string') ui.streamDraft(event.text);
            if (event.type === 'step' && Array.isArray(event.pages)) showPages(pagesRead(event));
        },
    };

    try {
        let result = { success: false, data: null, errorStatus: 'NETWORK_ERROR' };
        let answeredBy = null;
        for (const url of backendCandidates(config, state.getActiveBackendUrl())) {
            result = await postQuestion(url, payload, fetch, REQUEST_TIMEOUT_MS, handlers);
            if (result.success) { state.setActiveBackendUrl(url); answeredBy = url; break; }
            // the server got the question: asking another one would run (and log) it twice
            if (result.errorStatus !== 'NETWORK_ERROR') break;
        }
        if (!result.success && state.getActiveBackendUrl()) state.setActiveBackendUrl(null);

        if (result.success) {
            timeline.finish(result.data.stats, result.data.source);
            showPages(pagesRead(result.data));
            callback(result.data.response.trim() || "I received an empty response. Please try again.", currentButton);
            if (answerId(result.data)) ui.addRating(rateUrl(answeredBy), answerId(result.data));
            ui.addNextQuestion(nextQuestion(result.data));
            if (state.hideWarmupNotice) state.hideWarmupNotice();
        } else {
            timeline.fail();
            ui.endDraft();
            // shown to the visitor but kept out of the history sent to the model,
            // and the unanswered question is taken back out with it
            ui.addMessage(failureMessage(result), 'bot', false, false, ['error-message']);
            dropUnansweredQuestion(state.chatHistory, query);
        }
    } catch (error) {
        console.error('Chat request failed unexpectedly:', error);
        timeline.fail();
        ui.endDraft();
        ui.addMessage(failureMessage({ errorStatus: null, data: null }), 'bot', false, false, ['error-message']);
    } finally {
        timeline.stop();
        if (typeof document !== 'undefined') delete document.documentElement.dataset.chat;
        state.setBotBusy(false, shouldFocusAfterCompletion);
    }
}
