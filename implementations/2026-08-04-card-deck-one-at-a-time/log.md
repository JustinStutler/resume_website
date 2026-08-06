# Log

## 2026-08-04

- Ran a read-only audit of `wiki-index.json` against `icons.js` to find pages with no glyph of
  their own and glyphs that repeat or near-repeat.
- Redrew `piehole` (pizza slice), `career-direction` (signpost arrow), `deep-learning-capstone`
  (waveform), `query-flow` (request/response arrows). Added `justin-stutler` (four-point star)
  and `education-usf-graduate` (laurel). Removed the orphan `gre-scores` entry.
- Added `client/js/wiki/deck.js`: active/peek/away card states, edge-gated wheel and touch
  advance, slide-in on flip, bounce at either end, momentum lock, `focusCard()` for the TOC.
- `view.js`: dropped `buildCardRail`, `makeCardCollapsible`, `setCardCollapsed` and
  `isPassthroughClick`; card header now renders glyph + `|` + title and is keyboard-activatable;
  appended `.deck-tail`; mount/unmount the deck per render; TOC entries read `.chip-label` so the
  pipe never leaks into a contents label.
- `wiki.css`: removed `.card-rail`/`.rail-chip` and the collapsed-card rules; added the deck
  states, keyframes and runway; replaced the card's colored left stripe with `--card-border`;
  added the 38px header mini rule, the 28px in-body `h2` mini rule, and `.card-pipe`.

### Test

Served `client/` over http and drove the page from the browser console.

- Card states across all 6 section pages plus home: every page reports exactly one
  `deck-active`, one or two `deck-peek`, the rest `deck-away`; home has no deck. PASS
- Contents click on the last entry: that card becomes active, everything else goes away, and
  the runway leaves enough scroll to bring it to the top. PASS
- Wheel down at the card's bottom edge advances one card; wheel up at the top edge goes back.
  PASS
- Wheel up on the first card and wheel down on the last card leave the index unchanged and
  stamp `deck-bounce-up` / `deck-bounce-down`. PASS
- Momentum burst (10 wheel events, 40ms apart) advances exactly one card; a fresh deliberate
  gesture afterwards advances one more. PASS
- Glyph sweep over every rendered `svg.chip-icon` on all 7 pages: 35 distinct glyphs, and the
  only repeats are each section's own mark in its nav chip, home-index chip and page title.
  PASS
- Card border computes to `rgba(245, 244, 238, 0.17)` evenly on all four sides; header and
  in-body mini rules compute to 38px and 28px in the card's accent. PASS

Not verified visually: the browser pane was not compositing frames in this environment, so
screenshots and smooth-scroll animation could not be observed. All checks above are measured
from the DOM and computed styles instead.
