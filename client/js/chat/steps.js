// js/chat/steps.js
// Live progress becomes a measured breakdown once the last event arrives.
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

const labels = { prepared: 'Preset lookup', model: 'Model status', scope: 'Scope check', search: 'Hybrid search', answer: 'Writing the answer', reply: 'Quick reply', other: 'Other time' };
export const share = p => p === 0 ? '0%' : p < .1 ? '<0.1%' : p > 99.9 && p < 100 ? '>99.9%' : Number(p.toFixed(1)) + '%';
export function splitTimes(total, steps) {
    const entries = steps.filter(s => s.status !== 'skipped' && Number.isFinite(s.ms) && s.ms >= 0);
    const used = entries.reduce((sum,s) => sum + s.ms, 0);
    const base = Math.max(used,total);
    if (total > used) entries.push({key:'other', label:'Other time', ms:total-used, detail:'transfer & overhead'});
    return { base, entries: entries.map(s => ({...s, pct: base ? 100*s.ms/base : 0})) };
}

function buildRow(key, label) {
    const row = element('li', 'step');
    row.dataset.status = 'pending';
    const text = element('span', 'step-text');
    text.append(element('span', 'step-label', label), element('span', 'step-detail'));
    const time = element('span', 'step-time');

    row.append(element('span', 'step-dot'), text, element('span', 'step-tokens'), time, element('span','step-share'));
    const track = element('span','step-track');
    track.setAttribute('aria-hidden','true');
    track.append(element('span','step-fill'));
    row.append(track);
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

    let firstTextMs = null;
    const firstText = () => {
        if (firstTextMs !== null) return;
        firstTextMs = Math.round(performance.now() - started);
        summaryLabel.textContent = 'First token in ' + formatCount(firstTextMs) + ' ms · Writing…';
    };
    let active = null;
    let activeSince = started;

    const row = (key, label) => {
        if (!rows.has(key)) {
            const created = buildRow(key, labels[key] || label || key);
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

    function breakdown(total, stats) {
        if (!stats?.steps?.length) {
            list.remove();
            return;
        }
        // Response headers can arrive after the preset lookup. Never add that
        // first wait to the server's own measurements.
        rows.get(CONNECT).remove();
        const { entries } = splitTimes(total, stats.steps);
        for (const item of entries) {
            const { key, ms, pct } = item;
            const target = row(key, item.label);
            end(key, { ...item, step: item });
            target.querySelector('.step-label').textContent = labels[key] || item.label;
            const detail = target.querySelector('.step-detail');
            if (key === 'model' && detail.textContent.startsWith('loading')) detail.textContent = 'not yet loaded';
            if (key === 'scope') detail.textContent = item.status === 'stopped' ? 'outside scope' : 'sent to search';
            if (key === 'prepared' && item.detail === 'none for this question') detail.textContent = 'no match';
            target.dataset.measured = 'true';
            target.querySelector('.step-time').textContent = formatCount(ms) + ' ms';
            target.querySelector('.step-share').textContent = share(pct);
            target.querySelector('.step-fill').style.width = pct + '%';
        }
        if (firstTextMs !== null) {
            const milestone = element('div', 'step-total step-first');
            milestone.title = 'From sending the question to displaying the first answer text. Included in total time.';
            milestone.append(element('span', 'step-label', 'Time to first token'),
                element('span', 'step-time', formatCount(firstTextMs) + ' ms'),
                element('span', 'step-share', total ? share(100 * firstTextMs / total) : '—'));
            report.append(milestone);
        }
        const footer = element('div', 'step-total');
        const duration = element('span', 'step-time');
        duration.append(element('span', 'step-seconds', (total / 1000).toFixed(3) + ' s'), element('span', '', formatCount(total) + ' ms'));
        footer.append(element('span', 'step-label', 'Total time'),
            duration,
            element('span', 'step-share', '100%'));
        report.append(footer);
    }

    return {
        firstText,
        /** The server answered: its own steps follow. */
        connected() {
            if (active === CONNECT) { end(CONNECT, { detail: 'connected' }); }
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
            const total = Math.round(performance.now() - started);
            summaryLabel.textContent = summaryText({ totalMs: total, stats });
            summaryLabel.title = formatCount(total) + ' ms total';
            elapsed.textContent = '';
            breakdown(total, stats);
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
