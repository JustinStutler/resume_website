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

## Also in this commit — step-number badges

- `editorial.css` `.ed-steps li::before`: the numbered-step badges now have a
  transparent fill (no surface or tint), a 2px ring, and larger, heavier numbers
  (800, .95rem) with a soft glow in the section color, so they stand out more.
- Checked in the in-app browser on the About "How the Pages Load" page.

## 2026-12-01 — deployed

- At the user's request, `codex/academics-timeline` and `main` were pushed at
  aa5169b; Netlify redeployed automatically. Live `updates.json` reports
  `pages-1.3.1` and the live `editorial.css` has the new badge rules.
