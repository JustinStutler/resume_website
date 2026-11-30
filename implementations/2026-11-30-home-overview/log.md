# Home overview — home-1.0.0

Rebuilt the home page as a Karpathy-inspired, background-led layout in the site's
existing warm charcoal palette. Implemented as the independently selectable
`home-overview` module; switching it off restores the previous home page. No push
or deployment was performed.

## Changes

- Portrait header: round headshot cropped from `portraits/nyc.jpg` into
  `client/assets/home/portrait.jpg`, serif name, one-line tagline, and circular
  icon links for GitHub, LinkedIn, email, and the resume PDF.
- Background timeline, newest first by start year: both USF stops, MagMutual,
  Kennesaw State, UNG, PieHole, Milton. Year column, rail with current-stop accent
  dot, school photo thumbnails (reused from the Academics records) or a career
  glyph tile, and one or two first-person sentences linking to the wiki page.
- Short blocks below: third-person Bio, Selected projects (all eight, linked,
  sourced from `projects-data.js`), Interests (still authored in
  `vault/wiki/justin-stutler.md`), and the existing Explore the wiki index.
- Copy follows the confirmed academic corrections: no GPA, no "expected", corrected
  year ranges. Career entries use years only.
- Registered `home-overview` 1.0.0, release `home-1.0.0`, enabled by default.

## Validation

- Nine Node tests pass, including new `tests/home.test.mjs` (timeline completeness and
  order, year format, corrected dates, no GPA, link and asset resolution) and the
  new module in the selection and saved-choice migration tests.
- In-app browser at 1366x900 and 375x812: header, rail alignment, all blocks render,
  no horizontal overflow, timeline links route to wiki pages, no console errors.
  Disabling the module via the saved selection restores the previous home page.

Review locally before treating this implementation as a new approved snapshot.
