// js/chat/dock.js
// Bottom-docked AI chat. The input bar is always visible; the message panel
// collapses by default and opens on send/focus. Reuses the existing api.js
// (backend fallback + warm-up) and ui.js (rendering) modules.

import * as UI from '../ui.js?v=3';
import * as API from '../api.js?v=3';
import * as Config from '../config.js';
import { buildQuestions, onAsk, onOpen } from './questions.js';
import { bulbIcon } from '../wiki/icons.js';

const GREETING = "I'm Justin's AI assistant. Ask me about his projects, skills, education or experience.";
const LOGGING_NOTICE = 'Chats are saved on a locally hosted server and may be used to train future models. Please don\'t share private details.';

// A random id for this visit, so the saved turns of one conversation stay together
const newSessionId = () => (crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).slice(2, 10));

function buildWelcome() {
    const box = document.createElement('div');
    box.className = 'chat-welcome';
    const line = (cls, text) => {
        const p = document.createElement('p');
        p.className = cls;
        p.append(text);
        box.append(p);
        return p;
    };
    line('chat-welcome-title', 'Welcome!');
    line('', GREETING);
    line('chat-notice', LOGGING_NOTICE);
    line('chat-try', 'Try one of these');
    box.append(buildQuestions());
    return box;
}

export function initDock() {
    const dock = document.getElementById('chat-dock');
    const chatWindow = document.getElementById('chat-window');
    const userInput = document.getElementById('user-input');
    const sendBtn = document.getElementById('send-btn');
    const toggle = document.getElementById('chat-dock-toggle');
    const closeBtn = document.getElementById('chat-dock-close');
    if (!dock || !chatWindow || !userInput || !sendBtn) return;

    dock.querySelector('.chat-dock-title').insertAdjacentHTML('afterbegin', bulbIcon(23));
    UI.initUIElements({ chatWindow, userInput, sendBtn, suggestionBtns: null });

    let botBusy = false;
    let activeBackendUrl = null;
    const chatHistory = [];

    const state = {
        get isBotBusy() { return botBusy; },
        setBotBusy: (value, shouldFocus = true) => {
            botBusy = value;
            UI.setUIDisabledState(value, !value ? shouldFocus : false);
        },
        chatHistory,
        sessionId: newSessionId(),
        addMessageToHistory: (role, text) => {
            if (typeof text === 'string' && text.trim()) {
                chatHistory.push({ role, parts: [{ text: text.trim() }] });
            }
        },
        getActiveBackendUrl: () => activeBackendUrl,
        setActiveBackendUrl: (url) => { activeBackendUrl = url; },
        hideWarmupNotice: () => {}
    };

    const ctx = { dom: { chatWindow, userInput, sendBtn }, state, config: Config, ui: UI, api: API };
    UI.initAppContext(ctx);

    const setOpen = expanded => {
        dock.classList.toggle('open', expanded);
        toggle.setAttribute('aria-expanded', String(expanded));
        toggle.title = expanded ? 'Collapse chat' : 'Expand chat';
        toggle.setAttribute('aria-label', toggle.title);
    };
    const open = () => setOpen(true);
    const close = () => setOpen(false);

    let greeted = false;
    const ensureGreeting = () => {
        if (greeted) return;
        greeted = true;
        chatWindow.append(buildWelcome());
        chatHistory.push({ role: 'model', parts: [{ text: GREETING }] });
    };

    const send = () => {
        const q = userInput.value.trim();
        if (!q || botBusy) return;
        open();
        ensureGreeting();
        dock.classList.add('has-asked');
        UI.addNextQuestion('');
        UI.addMessage(q, 'user');
        state.addMessageToHistory('user', q);
        userInput.value = '';
        API.callJustinAI(q, (resp) => UI.renderMarkdown(resp, 'bot', ctx), null, ctx, true);
    };

    toggle.addEventListener('click', () => {
        if (dock.classList.contains('open')) { close(); }
        else { open(); ensureGreeting(); }
    });
    if (closeBtn) closeBtn.addEventListener('click', close);
    sendBtn.addEventListener('click', send);
    userInput.addEventListener('keydown', e => {
        if (e.key === 'Enter') { e.preventDefault(); send(); }
    });
    userInput.addEventListener('focus', () => { open(); ensureGreeting(); });
    dock.addEventListener('keydown', e => {
        if (e.key !== 'Escape') return;
        close();
        toggle.focus();
    });
    onOpen(() => {
        open();
        ensureGreeting();
        userInput.focus({ preventScroll: true });
    });
    onAsk(question => {
        if (botBusy) { open(); return; }
        userInput.value = question;
        send();
    });
}
