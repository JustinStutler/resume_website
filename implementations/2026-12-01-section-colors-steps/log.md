# Section-colored highlights and About step timeline — pages-1.3.0

Committed as 176fc24 and deployed on December 1, 2026 (see below).

## Changes

- Each page's highlights now use its section (icon) color instead of the shared
  clay accent: Academics clay, Career amber, Projects wheat, Skills sage, About rose.
  `editorial.css` and `projects.css` no longer force `--section-color` to the accent,
  and every `var(--accent)` in `editorial.css`, `projects.css` and `academics.css`
  reads `var(--section-color, var(--accent))`. This covers the contents-column
  current item, the left stripe, step numbers, focus rings and the project
  details button. `view.js` colors the title underline with the section color on
  Projects and editorial pages too.
- Editorial pages 1.3.0: numbered steps (About's How the Pages Load and Query Flow)
  are a vertical timeline. Each number is a 1.7rem round badge, the same height as
  one 1.7 line of 16px text, so it is centered on the first line of its step. A
  2px rail in the section color, fading downward, joins the badges.
- Versions: release `pages-1.3.0`; editorial-pages 1.3.0, projects-overview 1.2.1,
  academics-timeline 1.2.1 (Academics looks the same: its section color is clay).

## Validation

- `node --test tests/*.mjs`: 24 pass, 0 fail.
- In-app browser: current contents item color equals the h1 icon color on all five
  sections. Step badge center is 13.6px from the item top; the first text line's
  center is 13.5px.
- 375x812 About page: timeline renders in one column, no horizontal overflow.

## 2026-12-01 — deployed

- At the user's request, `main` fast-forwarded to 176fc24 and pushed; Netlify
  redeployed automatically. Live `updates.json` reports `pages-1.3.0` and the live
  `editorial.css` contains the step-timeline rules.
