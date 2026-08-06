# Card carousel iii: derived panel height, next-card peek, lower swipe effort

**Date:** 2026-08-05

## Requirements (as given)

1. Lower the swipe effort required to move between cards.
2. Make the snap to the carousel less aggressive and act quicker.
3. Line the UI up so the chat UI at the bottom sits beneath the title and logo of the
   *next* card, so only that part of the card is seen above the chat UI.

## What was actually wrong

Measured on `#/wiki/projects` at 1280x720 before any change:

| Card | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 |
|------|---|---|---|---|---|---|---|---|
| height (px) | 459 | 459 | 446 | 459 | 459 | 459 | 459 | 446 |

- Document 4216px, and the peek strip left under a snapped card was **25px** — the next
  card's kicker line and nothing else. Its name and glyph sat behind the chat bar.
- Card heights were not uniform across the site: 392 / 404 / 457 / 461 / 575 / 773 all
  appeared. The peek is *whatever is left of the viewport after the card*, so a card 69px
  over its neighbour's height ate 69px of the next card's header. Any fix that does not
  make the height uniform cannot make the alignment uniform.
- `--title-h` (which sets the snap offset) measured **222px** on a cold load against a
  settled **66px**. Nothing re-measured it, so the first page of a session snapped every
  card ~156px too low until the window was resized.

## Design

### Derive the card height from the strip, not the other way round

The strip between a snapped card and the chat bar is what the request is about, so make it
the input:

```
--panel-h = 100dvh
          - --topbar-h      (56px, sticky toolbar)
          - --title-h       (measured off the rendered h1)
          - --snap-gap      (22px, was a literal in scroll-margin-top)
          - --card-gap      (30px, was a literal in margin-bottom)
          - --dock-bar-h    (62px, chat bar)
          - --peek-h        (92px, one card head)
```

`.card-panel` sets `height: var(--panel-h)` on **every** deck card. The clamp on the prose
then falls out of the panel instead of being a separate guess (`--clamp-h: 27vh` is
deleted): the card is a flex column, so `.card-content` and `.card-body.clamped` become the
shrinkable links and the prose takes whatever the head, hook, fact grid and preview image
leave over.

### Decisions

- **The panel is unconditional; only the `Read more` control is conditional.** Letting
  cards that "fit" keep their natural height is what produced the 392/404/457/461 spread.
- **`min-height: 0` on both links.** A flex item's automatic minimum size is its content,
  so without it the card overflows its own fixed height instead of squeezing the text.
  This was the first implementation's bug: the rule was written against `.card-body`, which
  is a grandchild (`.wiki-card > .card-content > .card-body`), and nothing shrank.
- **The fade moves to its own class.** Every body now carries `clamped`, so the
  `mask-image` would put a soft edge on the last line of a card showing all of itself.
  `faded` is stamped only where text is genuinely hidden.
- **`dvh`, not `vh`.** The panel is measured against a bar fixed to the *visible* bottom.
- **Under 760px the panel is dropped** (`height: auto` + a flat `max-height: 40vh` clamp).
  The head wraps to two lines and the fact grid falls to one column there, so the parts
  that cannot shrink already exceed a panel on a 375px screen.

### Swipe effort and responsiveness

- `FOCUS_BAND` 0.34 → **0.44**. Focus hands to the next card when *its top* crosses the
  line, so a low line means most of a card must be scrolled away first. This is the knob.
- Recede transition 0.32s → **0.18s**, so the handover finishes inside the flick.
- Snapping stays **proximity**. Shorter, uniform cards already mean one flick per card;
  making it mandatory would fight an expanded card, which is the failure the previous
  implementation was written to avoid.

### Risks

- A card whose non-shrinkable parts exceed the panel would overflow. Mitigated by the
  ≤760px opt-out and by `.card-expand { flex: 0 0 auto }`; verified as zero spill on every
  section at 1280x720, 768x1024 and 375x812.
- `--peek-h` is one card head, and a head is taller when the name wraps. Handled with a
  ≤1080px bump to 116px.
