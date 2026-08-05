# Log

## 2026-08-04

- Read `deck.js`, the deck CSS block (wiki.css 1031-1178) and the `view.js` call sites.
  Confirmed the document (not a nested element) is the scroll container, so `html` can
  carry the snap type.
- Confirmed with the user: natural card height + snap, and full receded neighbours rather
  than title strips.
- Rewrote `client/js/wiki/deck.js`. Removed every event interception; the module is now a
  rAF-coalesced `scroll`/`resize` observer plus `pick()` (focus-line geometry) and
  `apply()` (class marking). Public surface unchanged: `mountDeck`, `unmountDeck`,
  `focusCard`, `activeCard`, `DECK_CHANGE`.
- Replaced the deck CSS block with the carousel block: `html { scroll-snap-type: y
  proximity }`, `.deck-card` snap targets, three recede tiers, active lift, and a
  `prefers-reduced-motion` branch that drops snap and recede entirely.
- Updated the stale comments in `view.js` (module header, TOC handler, deck mount site).

### Test — focus tracking (academics, 5 cards, 720px viewport)

Ran in the live page. Tab was hidden, which suspends rAF, so the scroll handler was
exercised by dispatching `scroll` with `requestAnimationFrame` shimmed to run
synchronously.

**First run failed.** The active card never advanced. Cause was a real defect, not the
shim: `state.frame = requestAnimationFrame(sync)` assigns the id *after* the scheduling
call returns, so a synchronously-invoked callback set `state.frame = 0` and was then
overwritten with the id, latching the `if (state.frame) return` guard off permanently.
Fixed by guarding on its own `state.pending` boolean, which is set before scheduling and
cleared inside the callback, so the order no longer matters.

Re-ran after the fix. Focus walks correctly and `deck-near` tracks alongside:

| scrollY | active card | near |
|---|---|---|
| 106 | USF Graduate | 1 |
| 646 | USF Undergraduate | 2 |
| 1071 | Kennesaw State | 2 |
| 1490 | North Georgia | 2 |
| 1909 | Milton High School | 1 |
| 2382 | Milton High School (holds at the end) | 1 |

PASS.

### Test — resolved tier styling

Read with transitions disabled (a hidden tab freezes transitions mid-flight, so the
in-flight computed values were misleading):

| tier | opacity | scale | shadow | border |
|---|---|---|---|---|
| far | 0.38 | 0.955 | none | card hairline |
| `.deck-near` | 0.62 | 0.975 | none | card hairline |
| `.deck-active` | 1 | none | lifted | accent-tinted |

PASS.

### Test — tall-card snap (projects, card 3361px tall, 720px viewport)

The risk from plan.md. Scrolled to fractions through the tallest card and measured drift
between the requested and landed scroll position:

| position in card | drift |
|---|---|
| 15% | 0px |
| 35% | 0px |
| 55% | 0px |
| 80% | -48px |
| 97% | +181px |

Zero drift while reading; snap only engages approaching the card's ends, which is the
intended assist. PASS.

### Test — every page shape

Navigated projects, career, skills, personal, about-this-website, and home. Each mounts
with `deckCards === cards`, exactly one `.deck-active`, a `.deck-tail`, and a TOC entry
per card. Home has no cards and mounts no carousel. No stale `.deck-peek`/`.deck-away`/
animation classes anywhere. No console errors on any page. PASS.

### Test — reduced motion

Forcing the reduced-motion rules resolves to `scroll-snap-type: none`, opacity 1 and no
transform on every card: a plain scrolling document. PASS.

- Updated `CLAUDE.md`'s `deck.js` bullet to describe the carousel, with an explicit note
  not to reintroduce scroll interception.
