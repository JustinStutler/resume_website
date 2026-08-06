# TOC short titles

## Requirement
The table of contents on the Projects page repeats each project's full title
("Deep Learning Computer Vision Capstone: Song Genre from Album Art"), which wraps
over several lines in the narrow left gutter. Make the entries concise.

## Design
Add an optional `short_title` frontmatter field, plumbed the same way as `hook`:
`vault_loader.py` -> `gen_wiki_index.py` -> `wiki-index.json` -> `view.js::buildToc`.
A TOC entry uses the page's `short_title` when the entry text is that page's own
title; the card header itself keeps the full title. Every other page is unaffected,
since the field defaults to empty and the code falls back to the full label.

## Decisions
- Explicit per-page labels rather than a truncation heuristic: the informative half of
  these titles sits on either side of the colon depending on the project, so no rule
  gets all eight right.
- Field is generic, applied only to the eight project pages for now.

## Risks
- Anchor ids are slugified from the label, so they change on these pages. They are
  generated per render and only referenced by the TOC itself, so nothing breaks.
