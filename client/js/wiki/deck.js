// js/wiki/deck.js
// A page's cards read as a vertical carousel. The moving is done entirely by native
// scrolling plus CSS scroll-snap, so a wheel tick, a trackpad flick, a drag of the
// scrollbar, Page Down and a find-in-page jump all behave the way the reader already
// expects. This module never intercepts an event; it only watches where the scroll
// ended up and marks which card owns the focus line, so the others can recede.
//
// This replaced an earlier deck that swallowed wheel events and flipped one card at a
// time behind a travel threshold. Hiding the other cards made the page height jump on
// every flip, and the threshold plus its momentum lock meant an ordinary scroll landed
// somewhere the reader had not asked for. Do not reintroduce scroll interception here.

// Where down the usable viewport a card counts as "in focus". This is what sets how far
// the reader has to scroll to hand focus to the next card: the handover happens when the
// next card's top crosses this line, so a LOW line (near the toolbar) means most of a card
// has to be scrolled away first. At 0.34 that was ~50% of a card's height; sitting it just
// below centre puts the handover at ~30%, so a single flick moves the deck on.
const FOCUS_BAND = 0.44;
const END_SLACK = 2;       // sub-pixel scroll positions round unpredictably at the bottom

export const DECK_CHANGE = 'deck:change';

let mounted = null;

function prefersReducedMotion() {
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function focusLine(state) {
    return state.topOffset + (window.innerHeight - state.topOffset) * FOCUS_BAND;
}

// There is no runway below the deck, so the document ends with the last card. When a tall
// card sits above it (an expanded one, say) the focus line can still be inside THAT card
// at maximum scroll, leaving the last card receded while it is the only thing the reader
// can see. The end of the scroll is the end of the deck, so say so directly.
function atScrollEnd() {
    return window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - END_SLACK;
}

// The card the focus line falls inside, or the nearest one when the line lands in the
// gap between two cards. Distance is zero while the line is inside a card, so a tall
// card holds focus for its whole length.
function pick(state) {
    if (atScrollEnd()) return state.cards.length - 1;
    const line = focusLine(state);
    let best = 0;
    let bestDist = Infinity;
    for (let i = 0; i < state.cards.length; i++) {
        const r = state.cards[i].getBoundingClientRect();
        let dist = 0;
        if (r.top > line) dist = r.top - line;
        else if (r.bottom < line) dist = line - r.bottom;
        if (dist < bestDist) {
            bestDist = dist;
            best = i;
        }
    }
    return best;
}

// `deck-near` is the immediate neighbour on either side: it recedes less than the rest,
// which is what gives the column depth instead of a flat on/off pair of states.
function apply(state, next) {
    if (next === state.index && state.painted) return state.cards[next];
    state.index = next;
    state.painted = true;
    state.cards.forEach((card, i) => {
        const rel = Math.abs(i - next);
        card.classList.toggle('deck-active', rel === 0);
        card.classList.toggle('deck-near', rel === 1);
    });

    // The contents nav mirrors the carousel's position; it listens rather than polls.
    document.dispatchEvent(new CustomEvent(DECK_CHANGE, { detail: { card: state.cards[next] } }));
    return state.cards[next];
}

function reveal(card) {
    card.scrollIntoView({
        behavior: prefersReducedMotion() ? 'auto' : 'smooth',
        block: 'start'
    });
}

export function unmountDeck() {
    if (!mounted) return;
    mounted.destroy();
    mounted = null;
}

// `cards` are the page's cards in document order; `topOffset` is the sticky toolbar
// height they scroll beneath, which is where the usable viewport starts.
export function mountDeck(cards, topOffset) {
    unmountDeck();
    if (cards.length === 0) return null;

    const state = { cards, topOffset, index: -1, painted: false, pending: false, frame: 0 };
    cards.forEach(card => card.classList.add('deck-card'));

    // Scroll fires far more often than the active card can actually change, so the
    // measuring is deferred to the next frame and coalesced. The guard is its own flag
    // rather than the frame id, because the id is only assigned once the scheduling call
    // returns: anything that runs the callback synchronously would otherwise leave the id
    // set behind its own reset and latch the handler off for good.
    const sync = () => {
        state.pending = false;
        apply(state, pick(state));
    };
    const onScroll = () => {
        if (state.pending) return;
        state.pending = true;
        state.frame = requestAnimationFrame(sync);
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });

    mounted = {
        active() {
            return state.cards[state.index] || null;
        },
        // Used by the contents nav. The scroll listener picks the active card up as the
        // smooth scroll lands, but marking it now keeps the nav from lagging the click.
        focus(card) {
            const i = cards.indexOf(card);
            if (i < 0) return false;
            reveal(card);
            apply(state, i);
            return true;
        },
        destroy() {
            window.removeEventListener('scroll', onScroll);
            window.removeEventListener('resize', onScroll);
            if (state.frame) cancelAnimationFrame(state.frame);
            cards.forEach(card => {
                card.classList.remove('deck-card', 'deck-active', 'deck-near');
            });
        }
    };

    apply(state, 0);
    return mounted;
}

export function focusCard(card) {
    return mounted ? mounted.focus(card) : false;
}

// The card the carousel is currently showing, for anything built after it mounts.
export function activeCard() {
    return mounted ? mounted.active() : null;
}
