# Projects alignment, phone toolbar, Data Science skills — pages-1.1.0 and 1.2.0

No push or deployment was performed.

## Changes

- Projects overview 1.1.0 adopts the editorial page style while keeping the
  approved left figure and category Contents column: 1240px page width like the
  other section pages, rows at content height (no fixed minimum or stretched
  zones), 1.6rem serif titles, mono context line, `Summary` and `Skills` as
  label/value fact rows, actions below them, 8px rounded figures.
- Music genre from album art: the research question moved to a `question` field
  and renders as its own italic serif lead line above the description.
- Data Science & Mathematics skills regrouped under labels using only the existing
  items: Statistical Modeling, Feature Engineering, Data Quality, Probability &
  Inference, Model Validation, Visualization. Index regenerated.
- Phone toolbar: at 640px and below the bar wraps to two rows (controls and search,
  then all six section chips) and `--topbar-h` becomes 92px so sticky titles clear it.
- Academics: added the narrow-screen title margin fix the other pages already had,
  removing a pre-existing 7px horizontal overflow at phone width.

## Validation

- Thirteen Node tests pass, including new checks that no project description opens
  with a question and that every skill area except Academic Foundations uses
  labelled rows.
- In-app browser at 1366x900: Projects rows, question lead, fact rows, and actions;
  Data Science fact grid. No console errors.
- 375x812: all six section chips visible without scrolling; no horizontal overflow
  on Home, Academics, Career, Projects, Skills, Personal, or About.

## Second round — pages-1.2.0 (same uncommitted change set)

- Home overview 1.2.0: tagline, USF graduate stop and Bio rewritten as a graduate
  ("earned", "holds"). School stops show school logos on white instead of campus
  photos; PieHole shows a pie picture. Contact icons use their own colors; the
  email button copies the address (with a polite live status message) and falls
  back to mailto if the clipboard is unavailable.
- Projects overview 1.2.0: `Summary` renamed `Results` (`results` field); the
  description moved into the fact grid under a `Description` label. Every project
  now has a picture: Connect 4 board, dominoes, OpenClaw logo, PHP logo.
- Personal: Interests and Values, Hobbies and Autotelic Personality rewritten in a
  plainer first-person voice taken from the user's own source notes. Index regenerated.
- AI crawlers: `client/robots.txt`, `client/_headers` (`X-Robots-Tag: noai, noimageai`)
  and a `robots` meta tag on both HTML pages.
- Images come from Wikimedia Commons with licenses recorded in
  `assets/schools/CREDITS.md`, `assets/home/CREDITS.md` and `assets/projects/SOURCES.md`.
  No freely licensed MagMutual logo exists there, so it keeps the glyph tile.

### Validation

- Sixteen Node tests pass, adding checks for graduate wording, the copy-email
  link, logos on every school stop, a picture for every project, and the robots rules.
- In-app browser: clicking the email button copied the address and showed the
  status message; all eight project pictures load; no console errors. At 375x812
  no page overflows horizontally.

## Third round (same uncommitted change set)

- Projects: pictures now fill the frame with `object-fit: cover` (cropped); the
  OpenClaw and PHP logos stay whole on white. On phones figures use a 16:10 frame.
- Academics, school-photos 2.0.0 (module ID unchanged): the campus photo banner is
  replaced by the school logo to the right of the school name, with a logo credit
  line at the end of the card. Logo records moved to `academics-data.js` and the
  home timeline reuses them.
- Home: the "Background" heading is removed; the timeline section keeps an
  accessible name.
- Personal: Interests and Values and Hobbies use the user's own text (typo fixes
  only). The Photos page was removed (`git rm`) and unlinked from the Personal hub.
  Index regenerated (34 pages).

### Validation

- Sixteen Node tests pass; the school test now checks each stop has a credited PNG logo.
- In-app browser: Academics cards show the logo beside the name at desktop and
  375px; Home starts the timeline directly under the header; project pictures fill
  their frames; Personal shows four sections. No horizontal overflow at 375px.

## Fourth round (same uncommitted change set)

- Career: MagMutual and PieHole sections show the same pictures as the home
  timeline. MagMutual's egg mark was cut from the white logo on magmutual.com
  (no freely licensed version exists on Wikimedia Commons) and set on navy; it also
  replaces the briefcase glyph on the home timeline.
- Editorial pages 1.1.0: sections without a picture (Career Direction, all Skills,
  Personal and About sections) no longer show a glyph tile; their copy takes the
  full width.

### Validation

- Seventeen Node tests pass, adding a check that every Career role has a picture on disk.
- In-app browser: Career shows the MagMutual mark and the pie; Skills, Personal and
  About show no tiles. No horizontal overflow at 375px on any editorial page or Home.
- Career Direction reworded as a graduate ("With my graduate study in AI complete..."); index regenerated.

## Fifth round and approval — pages-1.2.0

- Personal section removed: `client/vault/wiki/personal/` deleted, toolbar chip,
  section lists, colors and icons removed, hub page link dropped. The two private
  source documents that linked to Personal pages now link to existing pages
  (frontmatter only). Old `#/wiki/personal` links show the site's Not found page.
- Home hub page (`justin-stutler.md`) now says "I hold" the M.S. instead of
  "Concurrently pursuing".
- How This Portfolio Website Works rewritten from the actual code: new How the
  Pages Load section; Query Flow now covers the scope check, page selection from
  the tree map, related-page expansion (up to six pages), the answer rules, and
  failure cases with the real rate limits, retries and cold-start note; Tech Stack
  lists what is really used (marked, Gunicorn, Flask-CORS, Flask-Limiter, the OpenAI
  SDK against OpenRouter's free router, Node and Python tests).
- Backend answer prompt no longer lists a "personal" section (takes effect on the
  next Render deploy).
- Numbered steps wrap item content so inline code stays in the text column.

### Validation

- Seventeen Node tests and the Python vault integrity check pass.
- In-app browser: five toolbar chips; About shows three sections with steps and fact
  rows; no horizontal overflow at 375px on any page; no console errors from the app.

The user approved this state as pages-1.2.0 (tag `pages-v1.2.0`). No push or deployment.
