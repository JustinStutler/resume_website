// The sticky Contents column: one button per part of the page, with the part on screen marked.
const prefersReducedMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

function line(cls, text) {
    const span = document.createElement('span');
    if (cls) span.className = cls;
    span.textContent = text;
    return span;
}

/**
 * @param {{ entries: { label: string, note?: string, target: HTMLElement }[], onCurrent?: (index: number) => void }} options
 *   `note` is the small line above the name, like the years on Academics.
 *   A hidden target hides its entry. `onCurrent` gets -1 when every target is hidden.
 * @returns {{ nav: HTMLElement, refresh: () => void, stop: () => void }}
 */
export function buildContents({ entries, onCurrent = () => {} }) {
    const nav = document.createElement('nav');
    nav.className = 'ed-nav';
    nav.setAttribute('aria-label', 'Contents');
    const heading = document.createElement('p');
    heading.textContent = 'Contents';
    nav.append(heading);
    const buttons = entries.map(({ label, note, target }) => {
        const button = document.createElement('button');
        button.type = 'button';
        if (note) button.append(line('contents-note', note));
        button.append(line('', label));
        button.setAttribute('aria-controls', target.id);
        button.addEventListener('click', () => target.scrollIntoView({
            block: 'start', behavior: prefersReducedMotion() ? 'instant' : 'smooth'
        }));
        nav.append(button);
        return button;
    });

    const findCurrent = () => {
        const visible = entries.filter(({ target }) => !target.hidden);
        if (!visible.length) return -1;
        const offset = parseFloat(getComputedStyle(visible[0].target).scrollMarginTop) + 30;
        const atEnd = window.scrollY > 0 && window.scrollY + innerHeight >= document.documentElement.scrollHeight - 3;
        const passed = visible.filter(({ target }) => target.getBoundingClientRect().top <= offset);
        return entries.indexOf(atEnd ? visible.at(-1) : passed.at(-1) || visible[0]);
    };
    let frame = 0;
    const sync = () => {
        frame = 0;
        if (!nav.isConnected) return;
        const current = findCurrent();
        buttons.forEach((button, i) => {
            button.hidden = entries[i].target.hidden;
            if (i === current) button.setAttribute('aria-current', 'location');
            else button.removeAttribute('aria-current');
        });
        onCurrent(current);
    };
    const refresh = () => { if (!frame) frame = requestAnimationFrame(sync); };
    const controller = new AbortController();
    window.addEventListener('scroll', refresh, { passive: true, signal: controller.signal });
    window.addEventListener('resize', refresh, { passive: true, signal: controller.signal });
    refresh();
    return { nav, refresh, stop: () => { controller.abort(); cancelAnimationFrame(frame); } };
}
