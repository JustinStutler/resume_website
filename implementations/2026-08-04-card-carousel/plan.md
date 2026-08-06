# Card viewing experience: scroll-jacked deck to native vertical carousel

## Requirement

The card viewing experience should read like the vertical product carousels on Apple's
site, with the wiki's cards as the products.

## What was actually wrong

The deck shipped earlier the same day (`2026-08-04-card-deck-one-at-a-time`) was a scroll
hijack, and every part of it worked against the reader:

- `wheel`, `touchstart` and `touchmove` were all intercepted on `window`.
- Advancing needed ~80px of wheel travel accumulated *past* the active card's edge,
  gated behind `atEdge()`, a 560ms cooldown, a gesture-reset window, and a momentum lock
  that could hold for up to 1500ms.
- Non-neighbour cards were `display: none`, so the document height changed on every flip
  and the scroll position had nothing stable to sit against.
- Neighbours collapsed to a 50px title strip, so there was never real content visible
  above or below the card being read.
- Each flip then fired a smooth `scrollIntoView` while the reader's own gesture was still
  in flight, so the page moved twice for one input.

Apple's carousels do none of this. They are ordinary scrolling with CSS scroll-snap: the
browser owns the motion, and script only decorates.

## Design

**Motion is entirely native.** `html` gets `scroll-snap-type: y proximity`; each card is a
`scroll-snap-align: start` target with `scroll-margin-top: calc(var(--topbar-h) + 22px)`.
Wheel, trackpad, scrollbar drag, Page Down, keyboard and find-in-page all work because
none of them are touched.

**`proximity`, not `mandatory`.** Projects and Personal have cards over 3300px tall
against a ~720px viewport. Mandatory snap would drag the reader back to the card's top
every time the scroll came to rest mid-card.

**deck.js only observes.** A rAF-coalesced `scroll` listener measures which card contains
the *focus line* (34% down the usable viewport) and marks it `.deck-active`; the cards on
either side get `.deck-near`. A tall card holds focus for its whole length, because the
distance metric is zero while the line is inside the card.

**Three recede tiers, compositor-only.** active 1.0 / near 0.62 / far 0.38 opacity, with
scale 1 / 0.975 / 0.955. Only `opacity` and `transform` — neither affects layout, so the
recede cannot feed back into the snap positions it is reacting to. The active card also
takes a lift shadow and an accent-tinted border.

**Nothing is hidden.** Every card stays in the document at its natural height, with
`min-height: 54vh` so short cards still read as panels.

## Decisions

- Height: natural + `min-height`, not fixed viewport panels with inner scroll. Inner
  scrollbars on the long project cards would be worse than the problem being fixed.
- Neighbours: full receded cards, not title strips. Seeing real content above and below
  is what makes a column read as a carousel.
- Kept: `.deck-tail` runway, `focusCard()` for the TOC, the `DECK_CHANGE` event.
- Removed: all wheel/touch handling, the travel threshold, the cooldown and momentum
  locks, `deck-away`/`deck-peek`, the slide-in animations and the end-of-deck bounce.

## Risks

- Proximity snap could fight mid-card reading on very tall cards. Measured, and it does
  not: see log.md.
- A hidden tab suspends rAF, so the active card can go stale while nobody is looking. It
  resyncs on the first scroll after the tab is shown.
