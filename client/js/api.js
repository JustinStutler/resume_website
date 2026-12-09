// js/api.js
// Sends a chat question to the Flask backend and shows the outcome.

// A normal answer is three model calls on the backend (five with retries, at
// most 35 s each); past this the request is abandoned instead of spinning.
export const REQUEST_TIMEOUT_MS = 120000;
export const WARM_UP_NOTICE_MS = 3500;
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

async function readJson(response) {
    try { return await response.json(); } catch { return null; }
}

/**
 * POST the question. Never throws: the outcome is in the result.
 * @returns {Promise<{ success: boolean, data: any, errorStatus: number|string|null }>}
 */
export async function postQuestion(url, payload, fetchImpl = fetch, timeoutMs = REQUEST_TIMEOUT_MS) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
        const response = await fetchImpl(url, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload),
            signal: controller.signal,
        });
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

function showWarmUpNote(dom, loadingElement) {
    if (!loadingElement || loadingElement.parentNode !== dom.chatWindow) return;
    if (dom.chatWindow.querySelector('.warm-up-message')) return;
    const note = document.createElement('div');
    note.classList.add('message', 'bot', 'warm-up-message');
    note.textContent = "Thinking... (Detailed answers can take up to half a minute.)";
    dom.chatWindow.insertBefore(note, loadingElement);
    dom.chatWindow.scrollTop = dom.chatWindow.scrollHeight;
}

export async function callJustinAI(queryText, callback, currentButton, mainContext, shouldFocusAfterCompletion = true) {
    const { state, ui, config, dom } = mainContext;
    const query = typeof queryText === 'string' ? queryText.trim() : '';
    if (!query) return;

    state.setBotBusy(true, false);
    const loadingElement = ui.showLoadingIndicator();
    const warmUpTimer = setTimeout(() => showWarmUpNote(dom, loadingElement), WARM_UP_NOTICE_MS);
    const payload = { query: query.slice(0, MAX_QUERY_CHARS), history: historyForRequest(state.chatHistory) };

    try {
        let result = { success: false, data: null, errorStatus: 'NETWORK_ERROR' };
        for (const url of backendCandidates(config, state.getActiveBackendUrl())) {
            result = await postQuestion(url, payload);
            if (result.success) { state.setActiveBackendUrl(url); break; }
        }
        if (!result.success && state.getActiveBackendUrl()) state.setActiveBackendUrl(null);

        clearTimeout(warmUpTimer);
        dom.chatWindow.querySelector('.warm-up-message')?.remove();
        ui.removeLoadingIndicator(loadingElement);

        if (result.success) {
            callback(result.data.response.trim() || "I received an empty response. Please try again.", currentButton);
            if (state.hideWarmupNotice) state.hideWarmupNotice();
        } else {
            // shown to the visitor but kept out of the history sent to the model,
            // and the unanswered question is taken back out with it
            ui.addMessage(failureMessage(result), 'bot', false, false, ['error-message']);
            dropUnansweredQuestion(state.chatHistory, query);
        }
    } catch (error) {
        console.error('Chat request failed unexpectedly:', error);
        ui.addMessage(failureMessage({ errorStatus: null, data: null }), 'bot', false, false, ['error-message']);
    } finally {
        clearTimeout(warmUpTimer);
        dom.chatWindow.querySelector('.warm-up-message')?.remove();
        ui.removeLoadingIndicator(loadingElement);
        state.setBotBusy(false, shouldFocusAfterCompletion);
    }
}
