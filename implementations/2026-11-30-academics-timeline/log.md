# Implementation log

## 2026-11-30

- Inspected the existing static wiki, five academic records, card deck, and
  implementation history. Working tree was initially clean.
- Created `codex/academics-timeline` from `6df48df`.
- Added a separate versioned update catalog, release defaults, browser override
  storage, and checkbox table with save/reset/export controls.
- Added a horizontal timeline in chronological order, preserving the original
  renderer when excluded. Facts and highlights are extracted from existing wiki
  content; individual academic pages remain available.
- Downloaded four licensed photographs for five stops, with source and license
  links in the interface and `client/assets/schools/CREDITS.md`. UNG imagery is
  identified as the Dahlonega campus, without claiming attendance at that campus.
- Browser QA confirmed all five images decode, the original five cards return
  when timeline is excluded, and photos/facts can be excluded independently.
  Saved checkbox choices survive page navigation; reset restores release defaults.
- Inspected desktop and narrow viewport layouts. Refined center-based scrolling
  after finding the last two school tabs initially shared an end position.
  Confirmed undergraduate and graduate tabs now have distinct active positions.
  Exercised keyboard Home on the focused timeline.
- Linked resources only to existing public wiki pages (academic foundations and
  graduate study/GRE), since courses/GRE IDs in related metadata lack standalone pages.
- Initial asset test assumed an array manifest; corrected it to the repository's
  keyed `pages` structure. All four tests now pass, covering all eight feature
  combinations, invalid selection values, release versions, records and assets.
- JavaScript syntax checks and `git diff --check` pass. No backend or chat changes.
- Preserved existing Netlify/Render hosting. No push or deployment performed.
