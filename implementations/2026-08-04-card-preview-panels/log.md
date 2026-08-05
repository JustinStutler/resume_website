# Log

## Research

- Opened https://levelup-labs.ai/ and measured the SERVICES section. Its three panels carry
  no transform, no opacity change and no scroll-snap. The whole effect is (a) opaque
  panels of comparable size, (b) a sticky label at `top: 60px` that renames itself to the
  current panel (`//SERVICES / 01 / AI Training`).
- Measured `/wiki/projects` locally at a 720px viewport. Card heights 371, 665, 2206,
  2222, 2552, 3082, 3115, 3785px. Document 19,732px = 27 viewports for 8 projects.
  Confirms the carousel cannot read: two cards are never on screen together.
- Confirmed `.wiki-article h1` is already `position: sticky` and stays pinned at
  `top: 56px` at scroll depths 0 / 600 / 2000 / 6000 / 12000. Requirement 2 was already
  shipped by `2026-08-04-card-carousel`.
- Found `--title-h` is read by `wiki.css:1121` but never written:
  `getPropertyValue('--title-h')` returned `""`. Card `scroll-margin-top` was therefore
  78px instead of 144px, landing every card header behind the sticky title.
- Note on tooling: the Browser pane was not displayed for this session, so it never
  composited frames. Screenshots and `scroll` events were unavailable; everything below
  was verified by DOM/geometry measurement and by driving the same code paths the UI
  drives. Scroll-driven deck behaviour itself is unchanged from `2026-08-04-card-carousel`
  and was measured there.

## Ideation

Presented three models to the user: preview + expand, stage panels (100vh card with inner
scroll), peek-stack (sticky card headers). User chose **preview + expand**, and chose to
add the reference's card-tracking title readout.

## Implementation

1. Added `client/js/wiki/preview.js`: clamps each card's `.card-body`, adds a
   `Read more` / `Show less` control to the ones that overflow, restores scroll position
   on collapse. Exports `mountPreviews` / `unmountPreviews`.
2. `client/js/wiki/view.js`:
   - imported and mounted the previews **before** `mountDeck`, since the deck measures the
     heights the clamp produces;
   - added `syncTitleHeight()` writing `--title-h` off the rendered h1, on render and on
     resize;
   - added `mountTitleTracker()`, a `.title-track` span in the h1 fed by `DECK_CHANGE`,
     with the same self-retiring listener pattern as `buildToc`.
3. `client/css/wiki.css`: `.card-body.clamped` (27vh + `mask-image` fade), `.card-expand`
   chip, `.title-track`, recede softened to 0.45 / 0.72, `min-height` 54vh → 62vh.
4. Capped `.wiki-card .project-media img` at `max-height: 20vh` with
   `object-fit: cover; object-position: top`.
5. `CLAUDE.md`: documented `preview.js`, the pinned title, `--title-h` and the tracker;
   corrected the deck's recede values and `min-height`.

## Test

### Panel heights (720px viewport, lazy images force-loaded before measuring)

| page | before | after | card heights after |
|---|---|---|---|
| projects | 27.4 viewports | **7.8** | 62-83vh |
| personal | 9.2 | **4.5** | all 62vh |
| academics | 4.7 | 4.7 | 62-80vh |
| career | 3.3 | 3.3 | 62-77vh |
| skills | 4.5 | 4.5 | all 62vh |
| about-this-website | 2.7 | 2.7 | 62-65vh |

PASS. Every card is now within 62-83vh of one panel, which is what the recede and the
snap need. Projects, the worst page, went from 27 viewports to 7.8.

### Expand control

Card 1 on Projects: 601px collapsed → 3271px expanded → 601px collapsed again. Label
`Read more` → `Show less` → `Read more`. `aria-expanded` `false` → `true` → `false`.
`aria-controls="cardbody-0"` matches the body's id. `.expanded` class toggles (drives the
chevron flip). Mask resolves to
`linear-gradient(rgb(0,0,0) calc(100% - 72px), rgba(0,0,0,0))`. PASS.

Only overflowing cards get a control: 7/8 on Projects, 2/5 on Personal, 1/3 on Career,
0/5 on Academics (those bodies genuinely fit). PASS.

### `--title-h` and snap clearance

`--title-h` = `66px` at desktop, `91px` at 375px (title wraps) — confirms it has to be
measured. Card `scroll-margin-top` now computes to `144px` (was 78px). Scrolled card 4 to
its snap position: title bottom 122px, card head top 162px, **40px clear** of the title.
Before the fix the head would have sat 26px behind it. PASS.

### Title tracker

Drove `DECK_CHANGE` across cards 1, 3, 5, 8 on Projects. Readout followed:
`01 / Vision Capstone` → `03 / AI Assistant` → `05 / Facial Recognition` →
`08 / Senior Capstone`. Uses `short_title` where the page declares one. PASS.

### Photos regression (found and fixed mid-implementation)

First pass measured overflow after clamping, which is correct for prose but wrong for the
Photos gallery: its images are lazy, contributed no height at mount, so the card measured
as short, went unclamped, and then stood at **536vh** once the images arrived. Fixed by
treating any body containing an `<img>` as the tall case unconditionally. Re-measured:
Photos is 62vh with a `Read more`, and Personal dropped 9.2 → 4.5 viewports. PASS.

Rejected alternative: re-checking on each image's `load`. Those images are lazy and
off-screen, so the re-check would fire while the reader was already inside the card and
yank its content away.

### Mobile (375x812)

No horizontal overflow (`body.scrollWidth - innerWidth` = 0). `.title-track` correctly
`display: none` below 1100px. `--title-h` 91px. Cards 62-87vh. Expand button 262px inside
a 307px card. PASS.

### Console

No errors on any of the six pages.

## Not verified

Live scroll-driven focus changes and the CSS transitions, because the Browser pane was
never displayed this session and so never composited frames — programmatic scrolls
produced no `scroll` events and screenshots timed out. The deck's scroll path is unchanged
from `2026-08-04-card-carousel`, where it was measured; the tracker was verified against
the `DECK_CHANGE` event the scroll path emits. Worth a visual pass in a real browser.

---

## Follow-up: no scrolling past the last card

### Requirement

The reader should not be able to scroll down past the last card.

### What was there

`.deck-tail`, a 74vh runway appended after the deck by `view.js`, so the last card could be
scrolled up to the top of the viewport instead of sitting pinned near the bottom. Measured
on Projects at 1440x900: **839px of dead space** below the last card (666px tail + the
card's 30px margin + `.wiki-main`'s 102px dock clearance). Nearly a full viewport of empty
page after the deck ended, which reads as the site having run out rather than as headroom.

### Change

- `view.js`: stopped appending the `.deck-tail` element.
- `wiki.css`: removed the `.deck-tail` rule, replaced with a comment recording why there is
  deliberately no runway (so it does not get reintroduced as an "obvious" fix).
- `deck.js`: `pick()` now short-circuits to the last card when the document is scrolled to
  its end (`atScrollEnd`, 2px slack for sub-pixel rounding).

The last point was found by testing rather than predicted. Without a runway, a tall card
above the last one (an expanded one) can still contain the focus line at maximum scroll, so
the last card stayed receded at opacity 0.45 while being the only thing the reader could
see. The runway used to mask this by keeping the scroll going.

### Test

Six pages at 1440x900, lazy images force-loaded, scrolled to maximum:

| page | dead space before | after | last card fully visible | gap to chat bar | focus line in last card |
|---|---|---|---|---|---|
| projects | 839px | 173px | yes | 111px | yes |
| personal | 839px | 173px | yes | 111px | yes |
| academics | 839px | 172px | yes | 111px | yes |
| career | 839px | 173px | yes | 111px | yes |
| skills | 839px | 173px | yes | 111px | yes |
| about-this-website | 839px | 172px | yes | 111px | yes |

The remaining 172px is the card's own 30px margin plus the 102px of `.wiki-main` padding
that keeps the deck clear of the fixed chat bar, plus article padding. It is not scrollable
slack past the deck; it is the deck's own bottom edge. PASS.

Narrow viewport (516x1118): dead space 162px, last card fully visible, 101px clear of the
chat bar, focus line inside it. PASS.

`atScrollEnd` branch, on Projects with the second-to-last card expanded and scrolled to the
bottom: last card on screen at top 451 / bottom 955 of an 1118px viewport, focus line at
428. Old `pick` logic chose card **6** (the expanded one); the new branch chooses **7**, the
last card. PASS.

### Not verified

Live scroll-driven repainting again: `requestAnimationFrame` does not fire in this Browser
pane (measured directly — `rafFired: false`), because the pane is never displayed and so
never composites. `deck.js`'s scroll handler is rAF-coalesced, so `.deck-active` never
repaints here. The new `atScrollEnd` branch was therefore verified by evaluating the same
predicate and the same distance metric against real geometry at maximum scroll, comparing
old and new outcomes, rather than by watching the class change. Worth a visual pass in a
real browser.

### Note

The pane serves cached ES modules, and `location.reload()` did not pick up edits — the first
round of measurements after this change was stale (identical numbers across all six pages,
`tailPresent: true`). Refetching each module with `fetch(url, {cache: 'reload'})` before
navigating is what actually busts it. Worth remembering when verifying JS changes here.
