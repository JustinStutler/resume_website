# Log: show project preview images in full

## 2026-08-05

- Measured the six `.project-media img` on `#/wiki/projects` at 1280x900. Native sizes
  1700x2200 (x2) and 2550x3300 (x4); all six rendered **460x180**. Computed styles confirmed
  `object-fit: cover`, `max-height: 20vh`, `opacity: .86`.
- Traced the crop to `client/css/wiki.css`, block following the shared card-image rule. Its
  comment cited the `--panel-h` one-viewport panel, which no longer exists (removed with
  `preview.js` in the click-to-fold change).
- Confirmed size and dim treatment with the user: keep the 460px cap, keep the dim.
- Edited `client/css/wiki.css`:
  - added `width: 100%` to `.wiki-card .project-media img, .wiki-card .card-body img`
  - deleted the `max-height: 20vh` / `object-fit: cover` / `object-position: top` block and
    replaced its comment with why the crop is gone and why `width: 100%` is load-bearing
- **Test (pass).** Reloaded `#/wiki/projects` at 1280x900: all six images render **460x595**,
  and each one's rendered aspect ratio matches its natural aspect ratio to within 0.01 —
  i.e. nothing is cropped. `object-fit` is back to `fill`, `max-height` to `none`.
- **Test (pass).** At 375px wide: images render 262x338, and none overflows its card
  (`right` edge inside the card's on all sampled cards). The document does have a horizontal
  scroll at that width, but the overflowing elements are a wide `<table>` in the page content
  (right edge 489px), not any image — pre-existing and out of scope.
- **Test (pass).** No console errors.
- Updated `CLAUDE.md` with the uncropped-preview rule, the reason the crop is gone, the
  load-bearing `width: 100%`, and the fact that the dim is deliberate.

### Not done

Gemini-led ideation/planning/review phases of the `/multi-frontend` workflow were skipped: the
`ccg-workflow` runtime is not installed on this machine (`~/.claude/bin/codeagent-wrapper` and
`~/.claude/.ccg/prompts/gemini/` are both absent). Analysis, planning and review were done
single-model.
