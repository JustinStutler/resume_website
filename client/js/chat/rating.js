// js/chat/rating.js
// "Rate this answer 1 2 3 4 5" under an answer. The rating is saved on Justin's PC with the answer.

export const RATINGS = [1, 2, 3, 4, 5];
const RATING_TIMEOUT_MS = 15000;

/**
 * Send one rating. Never throws.
 * @returns {Promise<boolean>} whether it was saved
 */
export async function sendRating(url, answerId, rating, fetchImpl = fetch) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), RATING_TIMEOUT_MS);
    try {
        const response = await fetchImpl(url, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ id: answerId, rating }),
            signal: controller.signal,
        });
        return response.ok;
    } catch {
        return false;
    } finally {
        clearTimeout(timer);
    }
}

/**
 * @param {string} url where ratings go
 * @param {string} answerId
 * @returns {HTMLElement}
 */
export function buildRating(url, answerId, send = sendRating) {
    const box = document.createElement('div');
    box.className = 'chat-rate';
    const label = document.createElement('span');
    label.className = 'chat-rate-label';
    label.id = 'rate-' + answerId;
    label.textContent = 'Rate this answer';
    const group = document.createElement('div');
    group.className = 'chat-rate-buttons';
    group.setAttribute('role', 'group');
    group.setAttribute('aria-labelledby', label.id);
    const note = document.createElement('span');
    note.className = 'chat-rate-note';
    note.setAttribute('aria-live', 'polite');

    const buttons = RATINGS.map(rating => {
        const button = document.createElement('button');
        button.type = 'button';
        button.textContent = String(rating);
        button.setAttribute('aria-label', rating + ' out of 5');
        button.setAttribute('aria-pressed', 'false');
        button.addEventListener('click', async () => {
            // aria-disabled, not disabled, so keyboard focus stays on the button while saving
            if (group.getAttribute('aria-disabled') === 'true') return;
            group.setAttribute('aria-disabled', 'true');
            note.textContent = 'Saving…';
            const saved = await send(url, answerId, rating);
            group.removeAttribute('aria-disabled');
            buttons.forEach(b => b.setAttribute('aria-pressed', String(saved && b === button)));
            note.textContent = saved ? 'Thanks, saved' : 'Could not save that rating';
        });
        return button;
    });
    group.append(...buttons);
    box.append(label, group, note);
    return box;
}
