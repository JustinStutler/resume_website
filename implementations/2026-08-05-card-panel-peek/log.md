# Log — card panel peek

Append-only.

## 2026-08-05

- Measured the starting state on `#/wiki/projects` at 1280x720: cards 446-459px, doc
  4216px, peek strip 25px, next card's title fully behind the chat bar.
- Found `--title-h` reading 222px on a cold load (66px once settled). It feeds the snap
  offset, and now the panel height too, so it had to be fixed first.
- Added `--snap-gap`, `--card-gap`, `--peek-h`, `--panel-h` to `:root`; pointed
  `.deck-card`'s `scroll-margin-top` / `margin-bottom` / `min-height` at them.
- Dropped `--clamp-h: 27vh`; added `.card-panel` (fixed height) and the flex-fill clamp.
- `preview.js` stamps `card-panel` / `card-open`; `deck.js` `FOCUS_BAND` 0.34 → 0.44;
  recede transition 0.32s → 0.18s; `view.js::scheduleTitleSync` re-measures on the next
  frame and on `document.fonts.ready`.

### Test 1 — FAIL

Every card unclamped, 3082-3963px, no `card-panel` anywhere.

Cause: removing `--clamp-h` removed the only ceiling the body had, so
`scrollHeight - clientHeight` was always 0 and `preview.js` concluded nothing overflowed.
Fixed by applying `card-panel` + `clamped` *before* measuring and undoing them after.

### Test 2 — FAIL

Cards still unclamped; the body's computed `flex` was right but `clientHeight` was 2865
inside a 392px card.

Cause: `.card-body` is a grandchild of the card (`.wiki-card > .card-content > .card-body`).
The rule was on the wrong element, and the intermediate `.card-content` was not shrinkable.
Fixed by putting `flex: 1 1 auto; min-height: 0` on both.

### Test 3 — PASS with outliers

Projects all 392px, no spill, doc 19203 → 3702. But `academics` still showed 457/398/461
and `about-this-website` 404: those cards' bodies did not overflow by the old 90px slack,
so they kept their natural height and ate up to 69px of the next card's header.

Fixed by making the panel unconditional (`HIDDEN_SLACK = 4` now only decides whether a
`Read more` control is worth showing) and moving the fade to `.faded`.

### Test 4 — mobile 375x812 FAIL

Content spilled its fixed box by up to 50px, the prose was squeezed to 0 and the
`Read more` control was crushed from 32px to 17px.

Cause: head 118 + hook 105 + facts 207 + control 32 already exceeds a 491px panel there.
Fixed with `.card-expand { flex: 0 0 auto }` and a ≤760px opt-out from the fixed height.

### Test 5 — tablet 768x1024 PARTIAL

Uniform 703px, no spill, but the next card's title sat 13px behind the chat bar: long
project names wrap to two lines once the article narrows. Fixed with `--peek-h: 116px`
below 1080px.

### Test 6 — PASS (final)

Cold load, then every section walked card by card, snapping each one and measuring the
next card's title against the chat bar.

| Viewport | Card heights | Max content spill | Title-to-chat-bar gap |
|----------|--------------|-------------------|-----------------------|
| 1280x720 | 392px, every card of all 6 sections | 0px | **+2px on every card** |
| 768x1024 | 679px, uniform | 0px | +11px on every card |
| 375x812  | 459-880px (panel dropped by design) | 0px | n/a |

Projects document height 19203px → **3702px** (26.7 viewports → 5.1 for 8 cards).
Expand/collapse verified on a panelled card: 392 → 3241 → 392, `aria-expanded` and the
`Read more`/`Show less` label both tracking, zero spill while open.

### Not verified here

`deck.js`'s active-card handover. The browser pane in this session reports
`document.visibilityState: "hidden"`, so `requestAnimationFrame` never fires and scroll
events are not delivered — the deck's rAF-coalesced listener cannot run, and screenshots
time out. The geometry above uses synchronous `getBoundingClientRect`, which is unaffected.
`FOCUS_BAND` 0.44 and the 0.18s transition are reasoned parameter changes that still want a
human pass on a real scroll.
