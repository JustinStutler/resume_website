# Log

## 2026-08-04

- Measured the current state in the browser: TOC glyph mid 132.9 vs label mid 150.9 (label wraps
  to 3 lines, glyph pinned to the top); card glyph and label mids matched at 219.9, so the card
  complaint was optical, not geometric. Card glyph ink bbox centers at y=11.2 of 24, i.e. high
  in its own box.
- `wiki.css`: `.wiki-toc a` → `align-items: center`, dropped the glyph `margin-top`, added the
  `.toc-active` rule; `.card-head::after` → full width at 1px; card glyph gets
  `translateY(1px)`.
- `deck.js`: exported `DECK_CHANGE`, dispatched it from `apply()`, added `active()` on the
  mounted deck and the `activeCard()` accessor.
- `view.js`: `buildToc` records card entries, syncs from `activeCard()` at build time, and
  listens for `DECK_CHANGE` with a self-retiring handler.
- Verified in the browser after a cache-busting reload: TOC glyph and label mids both 150.5;
  active entry border `rgb(232,137,107)` with a 20% fill; card header rule 838.3px wide, 1px,
  in the card accent; card glyph mid 219.7 vs label 218.7. Clicking the 3rd and 4th cards moved
  `.toc-active` to the matching entry both times. Console clean.
- User changed the selection treatment mid-implementation from an underline to a full border
  highlight; replaced the `::after` rule with the outlined + tinted chip and re-verified.
- Updated `CLAUDE.md` (card header rule description, TOC selection behavior).
- Follow-up: TOC entries now follow the page chips properly rather than borrowing half the
  language. `.wiki-toc a` takes the standing `--border-strong` outline, transparent fill,
  999px radius, weight 500, 8px gap and the optical `11px / 9.5px` side padding from
  `.section-nav .sec`; hover and `.toc-active` are the same 12% / 20% section-color states the
  nav chips use. Two departures stay, both forced by the 184px rail: 0.85rem type, and a
  `min-height: 32px` with vertical padding instead of the chips' fixed 32px box, since page
  titles wrap. `li` spacing 2px → 5px so outlined chips do not touch.
- Verified against the live nav chip: both report `rgb(82,80,74)` 1px border, transparent
  background, 999px radius, weight 500, 8px gap; the active TOC chip matches
  `.section-nav .sec.active` at 20% section color. Glyph and label mids both 150.9 on a
  wrapped entry. Console clean.
