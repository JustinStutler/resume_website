# Card carousel, iteration 2: preview panels, and a title that tracks the deck

Follow-up to `2026-08-04-card-carousel`, which replaced a scroll-jacked deck with native
scroll-snap plus a recede. That fixed the *mechanism*. The carousel still does not read,
and this pass fixes the reason why.

## Requirements restated

1. The card viewing experience should read as a vertical carousel of panels, the way a
   product page presents products one at a time. The cards are the products. Reference
   given: the "what we do" (SERVICES) section of https://levelup-labs.ai/.
2. The page title should stay pinned while scrolling so it never disappears.

## Research

### What the reference actually does

Measured live. The SERVICES section is `.framer-1cz38ff`, 3421px tall, holding a sticky
label `.framer-1ov2e54` at `top: 60px` reading `//SERVICES / 01 / AI Training`, above a
flex column of three service panels.

The panels themselves carry **no transform, no opacity change and no scroll-snap**. The
whole carousel feeling comes from two things:

- the panels are opaque and comparable in size,
- the sticky label renames itself to the panel you are currently in.

### Why iteration 1 still does not read as a carousel

The mechanism from iteration 1 is sound. The content defeats it. Measured card heights on
`/wiki/projects` at a 720px viewport:

| card | height |
|---|---|
| Deep Learning Capstone | 3082 |
| Transformer RL Agent | 3115 |
| AI Personal Assistant | 665 |
| House Prices | 3785 |
| Facial Recognition | 2222 |
| Robot Localization | 2206 |
| Dominoes Search | 2552 |
| Senior Capstone | 371 |

Document height 19,732px: 27 viewports for 8 projects, with cards ranging over 10x in
size. Consequences:

- Two cards are never on screen at once, so the recede tiers communicate nothing. They
  only make the next card look broken as it enters.
- There is no sense of "eight products". The reader is scrolling a long document.
- Snap points sit ~3000px apart, so snapping is invisible.

iteration 1's plan.md explicitly chose natural heights over fixed panels to avoid inner
scrollbars. That call was right; the missing half is that a preview does not need an inner
scrollbar. See Design.

### Bug found alongside it

`wiki.css:1121` offsets card snapping by `calc(var(--topbar-h) + var(--title-h, 0px) + 22px)`
and the CSS comment at line 446 says view.js measures `--title-h` off the rendered h1.
**Nothing sets `--title-h`** (verified: `getPropertyValue('--title-h')` returns empty). So
every snap and every contents-nav jump lands each card's header roughly 62px behind the
sticky title.

### Requirement 2 status

Already implemented. `.wiki-article h1` is `position: sticky; top: var(--topbar-h)` with
negative inline margins and its own surface background. Verified pinned at `top: 56px` at
scroll depths 0, 600, 2000, 6000 and 12000 on `/wiki/projects`. The work remaining under
requirement 2 is the `--title-h` bug above, plus the tracker below.

## Design

### 1. Preview + expand cards (chosen by the user over stage panels and peek-stack)

Each card renders as a preview panel of roughly one viewport:

- Always visible: card head (kicker, glyph, title, PDF pill), hook line, fact grid,
  preview image. These are the parts that identify the product.
- The markdown prose (`.card-body`) is clamped to a fixed `max-height` and faded out into
  the card surface at its lower edge.
- A `Read more` control below it expands the body in place; expanded it says `Show less`.

Only cards that actually overflow the clamp get the control, so the short cards (AI
Personal Assistant, Senior Capstone) are left alone rather than carrying a pointless
button. That decision is the only thing JS measures; the clamp itself is CSS.

Why this over the alternatives:

- **Stage panels** (card locked to 100vh, body scrolls inside) is a literal Apple
  carousel but turns a 3,800px project into a nested scroller. Scroll chaining at the
  card's ends, find-in-page and the contents nav all degrade. This is also the concern
  iteration 1 raised, and it still holds.
- **Peek-stack** (natural heights, sticky card headers) is the reference's own approach
  and the safest, but leaves the document 27 viewports long, so it is not a carousel.

With every card at ~70vh the deck from iteration 1 finally works as designed: two cards
are on screen at once, the recede reads as depth, and proximity snap points land about
one viewport apart. No change to deck.js's mechanism, and per CLAUDE.md no scroll
interception is reintroduced.

The recede is softened (far 0.45, near 0.72, from 0.38 / 0.62). At the old values the
neighbour that is now genuinely visible reads as broken rather than as background.

### 2. Title tracks the current card

Following the reference's `//SERVICES / 01 / AI Training`, the sticky h1 gains a trailing
indicator: the active card's ordinal and name, updated on the `DECK_CHANGE` event deck.js
already dispatches.

- Absolutely positioned inside the h1 (which is `position: sticky`, so it is already a
  containing block). This keeps the h1's own content inline, which CLAUDE.md requires so
  the title keeps its full-width gradient underline.
- `aria-hidden`, because it is a visual position cue, not part of the page's name, and a
  live-updating accessible name would be noise for a screen reader.
- Uses the page's `short_title` when it has one, same as the contents nav.
- Hidden below 1100px, where the title itself needs the full row.

### 3. `--title-h`

Measured off the rendered h1 after each render and on resize, written to
`document.documentElement`. Fixes card snapping and contents-nav jumps landing behind the
title.

## Files

| file | change |
|---|---|
| `client/js/wiki/preview.js` | new: clamp long card bodies, add the expand control |
| `client/js/wiki/view.js` | mount preview, set `--title-h`, build + update the tracker |
| `client/css/wiki.css` | clamp + fade + expand button, tracker, recede tuning |
| `CLAUDE.md` | document the preview model and the tracker |

## Decisions

- Clamp `.card-body` only, not the whole card. The identifying parts of a card (header,
  hook, facts, media) stay visible in every state, so the preview is a real preview and
  not an arbitrary crop.
- The clamp is a CSS `max-height`, not a JS-computed height, so it survives resize, font
  loading and late image layout without a measurement loop. JS only classifies
  overflow-or-not, once, per render.
- Expanding does not collapse the other cards. An accordion would move content the reader
  did not ask to move, which is the same failure the scroll-jacked deck had.
- Collapsing scrolls the card back to its snap position when its top has gone above the
  viewport, so `Show less` never leaves the reader stranded mid-page.

## Risks

- **Find-in-page cannot reach clamped text.** Inherent to any preview model, and accepted
  when the option was chosen. Mitigated by keeping the hook, facts and headings visible,
  and by the contents nav reaching every card.
- **A clamp that is too tight makes every project look empty.** Mitigated by tuning
  against the real pages, measured, not guessed.
- **The tracker colliding with a long page title.** Mitigated by a max-width with
  ellipsis and by hiding it below 1100px.
- **`--title-h` changing snap offsets** could regress the contents nav. Verify a TOC jump
  lands the card header clear of the title after the change.
