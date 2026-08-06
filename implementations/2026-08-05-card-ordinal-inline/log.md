# Log

## 2026-08-05

- Read `view.js::buildKicker`/`buildCard` and the `.card-head`/`.card-kicker`/`.card-num` rules
  in `wiki.css`. Confirmed `pruneUniformEyebrows` can strip every eyebrow on a page, which is why
  the eyebrow had to become optional rather than a guaranteed row.
- `view.js`: replaced `buildKicker(meta, ord)` with `buildEyebrow(meta)` (returns `null` when the
  page has no tag). Appended `.card-num` to the header after the title and the PDF pill.
- `wiki.css`: dropped the `.card-kicker` rule; moved `flex: 0 0 100%` + `margin-bottom: 9px` onto
  `.card-eyebrow`; gave `.card-num` `align-self: center`; swapped `.card-kicker` for
  `.card-eyebrow` in the `.card-collapsed` hide list and updated that block's comment.
- Verified on the running site (localhost:8099, 1280x720). Academics and Skills correct
  immediately. **Projects was wrong**: the ordinal wrapped to a second line
  (`card-num L216 R230 T211` — left edge, row below) on every card carrying a PDF pill. Cause:
  the header is `flex-wrap: wrap`, so the ordinal was pushed to a new line rather than the title
  shrinking.
- Fix: `.card-title` `flex: 1 1 auto` → `flex: 1 1 0`. Re-measured Projects: all 8 cards
  `card-title L216 R900 / btn-pdf L914 R1024 / card-num L1038 R1053` — one row, ordinal flush to
  the header's right edge.
- Folded state checked: card 2 folds to 63px with title left and ordinal at R1053 still visible,
  pill `display: none`.
- Checked 375x812. **Regression**: title squeezed to 108px wide and 333px tall (ten lines) on the
  card with a pill. Added `@media (max-width: 700px) { .wiki-card .card-title { flex: 1 1 100% } }`
  — title 133px tall on its own row, pill and ordinal on the row beneath.
- Second narrow-width defect: on a card with no pill the ordinal was alone on its row and
  `justify-content: space-between` left it at L59 (left edge). Added `margin-left: auto` to
  `.card-num`. Re-measured: all 8 ordinals at R319 against an article right edge of 361.
- Final sweep across all six sections (28 cards): every ordinal on the title's row and flush to
  the header's right edge, zero exceptions. No console errors.
- Updated `CLAUDE.md` (card build order, the wrap-container reason for `flex: 1 1 0`, the 700px
  fallback, and the folded-card description).

**Result: pass.** Screenshots were not captured — the Browser pane was not displayed in this
session, so the compositor returned no frames; verification is by measured element rects instead.
