# Editorial pages and home toolbar — pages-1.0.0

Applied the approved home page style to Career, Skills, Personal and About, and
made the section toolbar the home page's navigation. Academics and Projects keep
their approved layouts. No push or deployment was performed.

## Changes

- Home overview 1.1.0: the toolbar (section links, search, history) is visible from
  first load when the module is on; the bottom "Explore the wiki" index is removed.
- New selectable `editorial-pages` 1.0.0 module (`js/wiki/editorial.js`,
  `css/editorial.css`) for the four hub pages:
  - Projects-style sticky Contents column with current-section tracking and the
    title track; clay accent instead of per-section card colors; no fading cards,
    no carousel snapping, no click-to-fold.
  - Each child page is a full-opacity section: glyph tile, serif heading, content,
    like a home timeline stop. Career roles show the home timeline years.
  - Markdown is tidied into existing patterns: `Label: value` lists and short
    `### Label` + value runs become fact grids, short plain lists become
    dot-separated lines, ordered lists become numbered steps, image runs become a
    captioned photo gallery. The About hub intro shows above the layout.
  - Skills section titles drop the redundant "Skills" suffix (the saved Skills
    titles revisit).
- Filled three empty public wiki bodies from their existing summaries only
  (Current Career Direction, Academic Foundations, Autotelic Personality); the
  index was regenerated (metadata unchanged).
- Leaf pages opened directly (for example `#/wiki/piehole`) still use the previous
  single-page layout.

## Validation

- Eleven Node tests pass, including new `tests/editorial.test.mjs` (every section
  has content; career roles have dated timeline entries) and both new modules in
  the selection and saved-choice migration tests.
- In-app browser at 1366x900: home toolbar visible on first load; each page
  rendered and inspected; Contents jumps and current-section tracking on Career and
  Personal; fact grids, numbered steps, and gallery render; no console errors.
- 375x812: all five pages free of horizontal overflow; Contents above sections.
- Known, pre-existing: at phone width the toolbar's section icons scroll sideways
  inside the bar, so About and Personal start off-screen.
