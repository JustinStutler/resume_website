# Implementation log

## 2026-11-30

- Replaced horizontal scrolling and previous/next controls with normal document
  scrolling and a vertical timeline rule.
- Added sticky desktop contents, year/school shortcut buttons, active markers,
  matching clay selection highlights and neutral hover highlights.
- Added scroll tracking, reduced-motion handling, keyboard focus styling and
  cleanup of event listeners when leaving academics.
- Updated the timeline module and release to 1.1.0; photo/fact modules retain
  their 1.0.0 versions. Existing checkbox selections retain stable IDs.
- Browser verified shortcut alignment below the sticky heading, selected school
  changes after manual PageUp scrolling, and all five loaded photos. Inspected
  active and hover styles on desktop.
- Narrow viewport: document width 382px within 390px viewport; zero internal
  scroll containers in the timeline. Desktop also has zero internal scrollers.
- JavaScript syntax checks, four configuration/asset tests and diff checks passed.
- Local changes only; no push or deployment.
