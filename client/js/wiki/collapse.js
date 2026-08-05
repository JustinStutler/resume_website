// js/wiki/collapse.js
// Every card is a click-to-fold panel. A page loads with all of its cards OPEN and each
// one exactly as tall as its own content; clicking anywhere on a card that is not a link
// folds it down to its glyph and name, and clicking it again opens it back up.
//
// This replaced a fixed-height preview panel (`--panel-h`, a clamped `.card-body` behind a
// mask fade, and a `Read more` control below it). That version made every card one viewport
// so the carousel had uniform panels to recede between, but it cropped the prose whether or
// not the reader wanted it cropped and cost a click to see a card at all. Folding is the
// other trade: nothing is ever cropped, and the reader compacts the deck themselves.
//
// The card is the click surface, so anything the reader might legitimately click INSIDE a
// card has to be excluded or the card folds under them: links (wiki links, the PDF pill),
// form controls, and the in-body `##` headers that are their own collapse toggles.
const INTERACTIVE = 'a, button, input, textarea, select, label, summary, .collapse-toggle';

let cleanups = [];

// A click that ends a drag-select is the reader highlighting text, not asking to fold the
// card. Without this, copying a line out of a card closes it.
function selecting() {
    const sel = window.getSelection();
    return sel && !sel.isCollapsed && sel.toString().trim() !== '';
}

// Folding a card whose top has scrolled off would leave the reader somewhere they did not
// ask to be (the card shrinks out from under them), so pull it back to its snap position.
function restore(card) {
    if (card.getBoundingClientRect().top >= 0) return;
    card.scrollIntoView({
        behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth',
        block: 'start'
    });
}

function wire(card, title, contentEl, n) {
    const id = 'cardbody-' + n;
    contentEl.id = id;
    title.setAttribute('aria-controls', id);
    title.setAttribute('aria-expanded', 'true');

    const setOpen = open => {
        card.classList.toggle('card-collapsed', !open);
        title.setAttribute('aria-expanded', String(open));
        if (!open) restore(card);
    };

    const onClick = e => {
        if (e.target.closest(INTERACTIVE)) return;
        if (selecting()) return;
        setOpen(card.classList.contains('card-collapsed'));
    };
    card.addEventListener('click', onClick);

    cleanups.push(() => {
        card.removeEventListener('click', onClick);
        card.classList.remove('card-collapsed');
        title.removeAttribute('aria-controls');
        title.removeAttribute('aria-expanded');
        contentEl.removeAttribute('id');
    });
}

export function unmountCollapse() {
    for (const fn of cleanups) fn();
    cleanups = [];
}

// `cards` are the page's cards in document order. Called once per render.
export function mountCollapse(cards) {
    unmountCollapse();

    cards.forEach((card, n) => {
        const title = card.querySelector('.card-title');
        const contentEl = card.querySelector('.card-content');
        if (!title || !contentEl) return;
        wire(card, title, contentEl, n);
    });
}
