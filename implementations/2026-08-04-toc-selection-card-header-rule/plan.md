# TOC selection state + card header rule

## Requirements

1. Table of contents: the entry glyph sits at the top of a multi-line label; center it on the
   whole label block instead.
2. Table of contents: show which card the deck is currently displaying. First asked as a small
   colored underline, then changed mid-implementation to a full border highlight.
3. Cards: nudge the header glyph down so it reads as centered with the title text.
4. Cards: the 38px accent bar under the header becomes a full-width rule.

## Design

- `.wiki-toc a` switches from `align-items: flex-start` to `center` and the glyph's
  `margin-top: 1px` goes away, so the mark centers on however many lines the label wraps to.
- Selection state needs the deck to tell the nav where it is. `deck.js` exports `DECK_CHANGE`
  and dispatches it from `apply()` on every flip, plus `activeCard()` for the initial sync
  (the TOC is built after `mountDeck`, so it misses the first event). `view.js::buildToc`
  collects `{ a, card }` pairs and toggles `.toc-active`.
- `.toc-active` reuses the chip language: the section-colored border with a 20% tint, one step
  above the hover state that uses the same border at 12%.
- The card glyph is centered geometrically already; its ink sits ~0.8 viewBox units high, so the
  fix is a 1px optical `translateY`, not an alignment change.
- `.card-head::after` goes `left/right: 0` at 1px. A full-width bar at the old 2px would read as
  loud, so spanning the card is paid for with half the weight.

## Decisions

- The nav listens for an event rather than polling or being pushed to by the router: the deck
  already owns "which card is showing" and nothing else needs to know.
- The listener self-retires on `!nav.isConnected` instead of being torn down by the renderer, so
  a page rebuild cannot stack dead handlers.

## Risks

- A stale listener per navigation if the `isConnected` guard is ever removed. Verified by
  navigating and flipping the deck with the console clean.
- In-body `##` mini rules stay 28px, so the card header rule is now the only full-width one.
