# Projects overview — projects-1.0.0

Implemented the user-selected mockup as a local, independently selectable module.
Preserved the Academics baseline and other pages, including the existing title-bar
design. No push or deployment was performed.

## Changes

- Eight projects grouped into Computer vision, Robotics, Statistics, Agents & search,
  and Web development, with sticky category navigation and current-project tracking.
- Shared title/metadata, description, neutral sentence-case Summary, and footer
  zones. Skills stay in the footer. No fading cards, carousel, or folded overview.
- Book icon and outlined primary action open the wiki project details; document
  icon and secondary action open original PDFs. Connect 4 explicitly says proposal.
- Four real report figures extracted using installed Poppler, with source pages
  recorded in client/assets/projects/SOURCES.md. Other projects use honest text
  panels because no embedded raster figure is available; mockup art is not shipped.
- Summary wording uses available public records. The album-art summary uses the
  approximate accuracy ranges stated on the report's first page because its prose
  and the wiki disagree on the winning custom architecture. No detailed source
  records were silently rewritten.
- Added projects-overview 1.0.0 to tracked release defaults and selector. Older
  saved selections inherit newly introduced defaults while retaining explicit choices.
- Updated public Projects hub metadata and regenerated wiki-index.json.

## Validation

- Six Node tests passed: selection combinations/dependencies, version matching,
  academic assets, every public project's destination/assets, saved-choice migration.
- JavaScript syntax checks and git diff whitespace checks.
- In-app browser: inspected desktop layout and report figures, exercised Statistics
  shortcut and observed current category/title and heading clearance, opened a project
  detail destination and returned. All four images loaded successfully.
- Narrow viewport: stacked layout and no horizontal document overflow; restored
  default viewport afterwards. Existing page heading, navigation and chat retained.

Review locally before treating this implementation as a new approved snapshot.
