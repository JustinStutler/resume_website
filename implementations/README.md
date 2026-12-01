# Implementations

This folder is the append-only record of non-trivial changes to this project, following the
**plan → implement → test → log** methodology documented in `CLAUDE.md`.

Each implementation gets its own dated subfolder:

```
implementations/
  YYYY-MM-DD-short-slug/
    plan.md    # the plan agreed before writing code (design, decisions, risks)
    log.md     # append-only running log of what was actually done, in order
    notes.md   # optional: findings, gotchas, follow-ups
```

Rules:
- Start a new subfolder for each distinct piece of work.
- `log.md` is append-only — add entries, never rewrite history.
- Record decisions and their rationale, not just actions.
- Note test results (pass/fail + output) before declaring work done.

## Index

| Date | Implementation | Status |
|------|----------------|--------|
| 2026-12-01 | [Section-colored highlights and About step timeline (pages-1.3.0)](./2026-12-01-section-colors-steps/) | Complete locally |
| 2026-11-30 | [Academic wording and dates 1.3.0](./2026-11-30-academic-polish/) | Complete locally |
| 2026-11-30 | [Academic content and reverse timeline 1.2.0](./2026-11-30-academic-content/) | Complete locally |
| 2026-11-30 | [Vertical academics timeline 1.1.0](./2026-11-30-vertical-academics/) | Complete locally |
| 2026-11-30 | [Modular academics timeline + update selector](./2026-11-30-academics-timeline/) | Complete locally; awaiting release selection |
| 2026-07-10 | [Vault Wikipedia-style restructure](./2026-07-10-vault-wikipedia-restructure/) | Complete |
| 2026-07-10 | [Button UI + response alignment with the wiki](./2026-07-10-button-ui-wiki-alignment/) | Complete |
| 2026-07-10 | [Wikipedia-style wiki interface + docked chat](./2026-07-10-wikipedia-interface/) | Complete |
| 2026-07-10 | [Wiki overhaul → full-content inline rendering, vertical cards, section colors](./2026-07-10-wiki-overhaul/) | Complete |
| 2026-07-10 | [Goal verification — `_.txt` requirements audit](./2026-07-10-goal-verification/) | Complete (2 follow-ups) |
| 2026-07-11 | [Render worker timeout — heavy queries 500](./2026-07-11-render-worker-timeout/) | Fix applied, awaiting redeploy |
| 2026-07-11 | [Empty answer response — free-tier `content=None` → "empty response"](./2026-07-11-empty-answer-response/) | Fix applied, awaiting redeploy |
| 2026-07-10 | [Single toolbar + rainbow theme (nav/search/chat rework)](./2026-07-10-toolbar-rainbow-ui/) | Complete |
| 2026-07-10 | [Home + color + nav polish (card rainbow, Explore header, hide nav on home)](./2026-07-10-home-color-nav-polish/) | Complete |
| 2026-08-03 | [First-person voice, de-AI formatting, red theme](./2026-08-03-first-person-red-overhaul/) | Complete (live query gate pending API key) |
| 2026-08-03 | [60-30-10 accent retreat: neutral rules, card depth, sticky TOC](./2026-08-03-6030-10-accent-retreat/) | Complete |
| 2026-08-04 | [Card deck: one card at a time, unique glyphs, quieter card chrome](./2026-08-04-card-deck-one-at-a-time/) | Complete |
| 2026-08-04 | [TOC selection highlight + full-width card header rule](./2026-08-04-toc-selection-card-header-rule/) | Complete |
| 2026-08-04 | [Concise TOC entries via short_title frontmatter](./2026-08-04-toc-short-titles/) | Complete |
| 2026-08-04 | [Card carousel: scroll-jacked deck → native scroll-snap](./2026-08-04-card-carousel/) | Complete |
| 2026-08-04 | [Card carousel ii: preview panels, expand control, deck-tracking title](./2026-08-04-card-preview-panels/) | Complete |
| 2026-08-05 | [Card carousel iii: derived panel height, next-card peek under the chat bar](./2026-08-05-card-panel-peek/) | Complete |
| 2026-08-05 | [Click-to-fold cards: natural card heights, panel + Read more removed](./2026-08-05-click-to-fold-cards/) | Complete |
| 2026-08-05 | [Card ordinal moves onto the title row, right-aligned](./2026-08-05-card-ordinal-inline/) | Complete |
| 2026-08-05 | [Project preview images shown in full (20vh crop removed)](./2026-08-05-uncrop-project-images/) | Complete |
