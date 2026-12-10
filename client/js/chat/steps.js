// js/chat/steps.js
// A small timeline of what the assistant is doing, filled in live as the server reports each
// step: the same steps as the "How this works" diagram. While it works the dots are gold;
// when the answer arrives every dot takes the color of the path the question took
// (the same colors as the diagram), and the timeline folds into one line with the totals.

export const CONNECT = 'connect';
const CONNECT_LABEL = 'Contacting the server';
const TICK_MS = 100;
// how a question ended -> its path in the "How this works" diagram (colors in chat.css)
export const OUTCOMES = { model: 'answer', prepared: 'prepared', refusal: 'refused', set_reply: 'prepared' };
const FINISHED = new Set(['done', 'stopped', 'skipped', 'failed']);

/** @param {number} ms */
export function formatMs(ms) {
    const value = Math.max(0, Number(ms) || 0);
    return value < 1000 ? Math.round(value) + ' ms' : (value / 1000).toFixed(1) + ' s';
}

/** @param {number} n */
export function formatCount(n) {
    return Math.round(Number(n) || 0).toLocaleString('en-US');
}

const plural = (n, word) => formatCount(n) + ' ' + word + (n === 1 ? '' : 's');

/**
 * The folded line under a finished answer.
 * @param {{ totalMs: number, stats?: { total_tokens?: number, model_calls?: number } | null }} result
 */
export function summaryText({ totalMs, stats }) {
    const parts = ['Answered in ' + formatMs(totalMs)];
    if (stats && stats.model_calls) parts.push(plural(stats.total_tokens, 'token'), plural(stats.model_calls, 'model call'));
    return parts.join(' · ');
}

/** "1,204 in · 56 out" for a step that called the model, else ''. */
export function tokenText(step) {
    if (!step || !step.calls) return '';
    return formatCount(step.prompt_tokens) + ' in · ' + formatCount(step.completion_tokens) + ' out';
}

function element(tag, className, text) {
    const node = document.createElement(tag);
    node.className = className;
    if (text) node.textContent = text;
    return node;
}

function buildRow(key, label) {
    const row = element('li', 'step');
    row.dataset.status = 'pending';
    const text = element('span', 'step-text');
    text.append(element('span', 'step-label', label), element('span', 'step-detail'));
    const time = element('span', 'step-time');
    time.setAttribute('aria-hidden', 'true');
    row.append(element('span', 'step-dot'), text, element('span', 'step-tokens'), time);
    return row;
}

/**
 * Starts the timeline inside a chat message, with "Contacting the server" already running.
 * @param {HTMLElement} message
 */
export function createStepTimeline(message) {
    const started = performance.now();
    const report = document.createElement('details');
    report.className = 'step-report';
    report.open = true;
    const summary = element('summary', 'step-summary');
    const summaryLabel = element('span', 'step-summary-label', 'Working…');
    const elapsed = element('span', 'step-elapsed');
    elapsed.setAttribute('aria-hidden', 'true');
    summary.append(summaryLabel, elapsed);
    const list = element('ol', 'step-list');
    report.append(summary, list);
    message.append(report);

    const rows = new Map();
    const times = new Map();
    let active = null;
    let activeSince = started;

    const row = (key, label) => {
        if (!rows.has(key)) {
            const created = buildRow(key, label || key);
            rows.set(key, created);
            list.append(created);
        }
        return rows.get(key);
    };
    const setStatus = (key, status) => { row(key).dataset.status = status; };
    const begin = key => {
        active = key;
        activeSince = performance.now();
        setStatus(key, 'active');
    };
    const end = (key, { status = 'done', detail = '', ms = performance.now() - activeSince, step = null } = {}) => {
        const target = row(key);
        target.dataset.status = status;
        target.querySelector('.step-detail').textContent = status === 'skipped' ? 'skipped' : detail;
        target.querySelector('.step-tokens').textContent = tokenText(step);
        if (status !== 'skipped') {
            target.querySelector('.step-time').textContent = formatMs(ms);
            times.set(key, ms);
        }
        if (active === key) active = null;
    };

    const tick = () => {
        const now = performance.now();
        elapsed.textContent = formatMs(now - started);
        if (active) rows.get(active).querySelector('.step-time').textContent = formatMs(now - activeSince);
    };
    const timer = setInterval(tick, TICK_MS);
    row(CONNECT, CONNECT_LABEL);
    begin(CONNECT);
    tick();

    const stop = () => clearInterval(timer);
    const closeOpenSteps = status => {
        for (const [key, target] of rows) {
            if (target.dataset.status === 'active') end(key, { status, detail: status === 'failed' ? 'failed' : '' });
            else if (!FINISHED.has(target.dataset.status)) end(key, { status: 'skipped' });
        }
    };

    function addSplit(total) {
        const bar = element('div', 'step-split');
        bar.setAttribute('aria-hidden', 'true');
        let shade = 0;
        for (const [key, ms] of times) {
            const piece = element('span', 'step-split-piece');
            piece.style.flexGrow = String(Math.max(ms, 1));
            // one color for the whole path; neighbouring steps differ only in strength
            piece.style.opacity = String(shade++ % 2 ? 0.55 : 1);
            piece.title = rows.get(key).querySelector('.step-label').textContent + ': ' + formatMs(ms);
            bar.append(piece);
        }
        const caption = element('p', 'step-split-caption', 'Where the ' + formatMs(total) + ' went');
        report.append(caption, bar);
    }

    return {
        /** The server answered: its own steps follow. */
        connected() {
            if (active === CONNECT) end(CONNECT, { detail: 'connected' });
        },
        /** One event from the server's step-by-step reply. */
        handle(event) {
            if (event.type === 'start' && Array.isArray(event.steps)) {
                this.connected();
                for (const step of event.steps) if (typeof step?.key === 'string') row(step.key, String(step.label || step.key));
            } else if (event.type === 'step' && typeof event.key === 'string') {
                if (event.status === 'active') begin(event.key);
                else end(event.key, { status: event.status, detail: event.detail || '', ms: Number(event.ms) || 0, step: event });
            }
        },
        /** The answer is in: color the path, fold the timeline into one line with the totals. */
        finish(stats, source) {
            stop();
            report.dataset.outcome = OUTCOMES[source] || 'answer';
            this.connected();
            closeOpenSteps('done');
            const total = performance.now() - started;
            summaryLabel.textContent = summaryText({ totalMs: total, stats });
            elapsed.textContent = '';
            if (times.size > 1) addSplit(total);
            report.open = false;
        },
        /** No answer came: mark where it stopped. */
        fail() {
            stop();
            report.dataset.outcome = 'failed';
            closeOpenSteps('failed');
            summaryLabel.textContent = 'Stopped after ' + formatMs(performance.now() - started);
            elapsed.textContent = '';
        },
        stop,
    };
}
