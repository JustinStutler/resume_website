# Uniform section page width — pages-1.3.1

## Changes

- Home and Academics were capped at the shared `--maxw` (1000px) while Projects,
  Career, Skills and About were 1240px, so the page width jumped when switching
  sections on wide screens.
- `wiki.css` now defines `--page-maxw: 1240px`, and every section page uses it for
  `.wiki-main`: `home.css` (`.home-overview`), `academics.css` (`.academics-journey`),
  `projects.css` and `editorial.css`. Individual wiki records keep `--maxw`, which
  the fixed gutter table of contents is positioned from.
- Versions: release `pages-1.3.1`; home-overview 1.2.1, academics-timeline 1.2.2.

## Validation

- `node --test tests/*.mjs`: 24 pass, 0 fail.
- In-app browser at 1700x950: `.wiki-main` is 1240px on Home, Academics, Projects,
  Career, Skills and About; no horizontal overflow.
