# Plan: show project preview images in full

## Requirement

"Make the project images fully visible." The six project scans on the Projects page were
rendering as a narrow top band of the document instead of the document.

## Findings (measured, 1280x900, `#/wiki/projects`)

The images are portrait page scans: 1700x2200 (two of them) and 2550x3300 (four), aspect ~0.77.
They rendered at **460x180**. Three rules in `client/css/wiki.css` were responsible:

| Rule | Effect |
| --- | --- |
| `max-height: 20vh` + `object-fit: cover` + `object-position: top` | cropped to a top band, ~30% of the page visible |
| `max-width: 460px` | capped the width well under the card |
| `opacity: .86` + `filter: brightness(.93) sepia(.12)` | dimmed the scan into the warm palette |

The crop's own comment gave its reason: a full portrait page "would push the card past the
one-viewport panel the clamp above buys." That panel (`preview.js`, `--panel-h`, `.card-panel`)
was removed in the 2026-08-05 click-to-fold overhaul. The crop was therefore a dead constraint,
still cutting ~70% off every scan to buy height nothing needs.

## Decisions

- **Uncrop.** Delete `max-height` / `object-fit` / `object-position`. The scan is the document.
- **Keep the 460px cap** (user's call). Full page at 460 wide is 595 tall; full card width would
  be ~905 and grow the Projects deck by ~4,500px.
- **Keep the dim** (user's call). It is a live, documented palette decision, not a leftover; the
  scans are near-white and would otherwise be the brightest thing on the site. "Fully visible"
  reads as uncropped, not undimmed.
- **Move `width: 100%` up** into the shared `.wiki-card .project-media img, .wiki-card
  .card-body img` rule. It lived in the block being deleted, and it is load-bearing:
  `max-width: 460px` out-specifies `.wiki-article img`'s `max-width: 100%`, so without an
  explicit `width` a card narrower than 460px would overflow.

## Risks

- Projects grows by ~415px per card (six cards, ~2,500px). Accepted: the click-to-fold panel is
  how a reader compacts the deck now, and per-card growth of that size is in line with what the
  fold already absorbs.
- Deck snap positions are measured off card heights, but they are measured live, so a taller card
  is not a correctness problem.

## Non-goals

Do not reintroduce a fixed card or image height to win the page length back.
