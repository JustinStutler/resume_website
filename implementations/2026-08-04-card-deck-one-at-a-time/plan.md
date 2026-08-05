# Card deck: one card at a time, unique glyphs, quieter card chrome

## Requirements

1. No duplicate logos anywhere. Every logo is unique.
2. Remove the quick-select / hide-other menu (the sticky `.card-rail`).
3. Show one card at a time. The next card shows only its top title and logo. Scrolling up or
   down transitions to the previous or next card. With no card in that direction, start the
   transition and bounce back so the failure is visible. Extend the bottom of the page so
   clicking the last contents entry can show the final card on its own.
4. Use a mini hr and a `|` to separate the parts of a card further (logo, then `|`, then title).
5. Remove the left-side highlight from cards; use a light neutral border that fits the theme.

## Design

### Glyph uniqueness

Audit found four collisions, none of them byte-identical, which is why they had survived:

- `education-usf-graduate` had no entry and fell back to the Academics mortarboard.
- `piehole`, `career-direction` and `deep-learning-capstone` all opened with the same
  `<circle cx="12" cy="12" r="9"/>` ring and differed only in the inner mark.
- `query-flow` and `uninformed-informed-search` were both three circles joined by a triangle
  of strokes, rotated.
- The root page `justin-stutler` had no glyph at all.
- `gre-scores` was an orphan entry with no matching wiki page.

Each redraw names its subject rather than being decoration: a pizza slice for Piehole, a
waveform for the song-genre capstone, a signpost arrow for career direction, request/response
arrows for the query flow, a laurel for the graduate degree (top of the academics progression,
leaving the mortarboard to the Academics section itself), and a four-point star for the root.

### The deck

New module `js/wiki/deck.js` owns card visibility. Three states: `.deck-active` (full card),
`.deck-peek` (glyph + `|` + title only, dimmed, clickable), `.deck-away` (`display: none`).

Advancing is intent-gated rather than raw wheel-jacking: the active card is read by ordinary
page scrolling, and only once its far edge is on screen does further travel in that direction
count as "next". A flip then locks the deck until the gesture settles, because trackpad
momentum keeps firing for about a second and would otherwise carry through three cards.

A `.deck-tail` runway below the deck gives the last card enough document height to be scrolled
to the top of the viewport.

The per-card collapse toggle and the sticky rail both go: with one card open at a time they had
nothing left to do, and three overlapping controls for the same thing is two too many.

### Card chrome

The colored left stripe is replaced by one even hairline in warm off-white at low alpha, so it
belongs to the cream ink family rather than introducing a cold gray. The card's accent survives
in its glyph and in two short rules: 38px under the header, 28px above each in-body `##`. Short
rules separate without spending a full-width line, which is what the accent budget allows.

## Risks

- Wheel interception can feel like a hijack. Mitigated by only acting at the card's edge, by
  requiring accumulated travel past a threshold, and by never calling `preventDefault`, so
  native scrolling is untouched throughout.
- Reduced-motion users get the state changes with no animation.
