# Log

Append-only.

## 2026-08-03 — Prep

- Created this implementation folder.
- `git mv client/vault/wiki/about-website/the-journey.md Portfolio_Website_Vault/sources/the-journey.md`
- `git mv client/vault/wiki/about-website/architecture-and-story.md Portfolio_Website_Vault/sources/architecture-and-story.md`
- `git rm client/portraits/gym_pic.jpg client/portraits/riverwalk.jpg`
- Portraits remaining: deer, ice_cave, ice_wings, nyc, pirate, surfing.
- Wrote the binding content style spec used by both content agents (voice, dashes, bold,
  sectioning, frozen facts).

Baseline measured before any edit:
- em dashes: 40 in `client/vault/wiki/`, 48 in `Portfolio_Website_Vault/`
- bold markers: 284 `**` occurrences in `client/vault/wiki/`
- wiki pages: 36 before the archive moves, 34 after

## 2026-08-03 — Dispatch

Four agents over disjoint file sets, run concurrently:
1. Design system: `client/css/wiki.css`, `client/js/wiki/view.js`, `client/js/chat/dock.js`,
   `client/js/app.js`, `client/index.html`
2. Content A (16 files): root page, academics, career, skills. Also owns the reverse-chronological
   `related` reorder in `academics.md`.
3. Content B (18 files): projects, personal, about-website. Also owns photo line removal,
   archived-page reference repair, and the tech-stack reformat.
4. Backend: `server/ai_service.py`, `server/scope_guard.py`, `Portfolio_Website_Vault/`.

## 2026-08-03 — Agents landed

Correction to the baseline above: the wiki held 37 pages before the archive moves, so 35
after, not 34.

**Content A** (root, academics, career, skills): 15 files rewritten. `justin-stutler.md` was
already first person with no dashes or bold and needed no edit. Academics `related` reversed to
`education-usf-graduate, education-usf-undergraduate, education-kennesaw-state-university,
education-university-of-north-georgia, education-milton-high-school, courses, gre-scores`.

Judgment call it flagged: `education-usf-graduate.md` and `education-usf-undergraduate.md` had
em dashes inside their `title:` and H1 ("University of South Florida — Graduate"). The spec said
zero dashes anywhere but also said do not rename titles. It swapped the dash for a comma,
keeping the title's identity. Accepted; this is punctuation, not a rename.

**Content B** (projects, personal, about-website): all 18 files. Photo lines for `gym_pic` and
`riverwalk` removed. Archived-page ids stripped from three `related` lists. `tech-stack.md`
converted from five bold labels to five `###` sub-sections.

**Backend**: context blocks now read
`---BEGIN CONTEXT: {title} (written by Justin in first person; report it in third person)---`
in both the loop and the `tell-me-about` fallback. A matching rule was added to
`ANSWER_SYSTEM_INSTRUCTION`. Education chain reversed and de-arrowed. `type: wiki` -> `type: source`
on the two archived pages, `parent` kept so they stay reachable in the tree map.

**Design**: palette split into structural tokens plus `:root` (red) and `:root[data-theme="rainbow"]`.
Header underlines converted from `border-bottom` to a `linear-gradient` background that fades
right. `colorizeRules` now stamps an inline `--rule-c` holding a `var(--name)` reference rather
than a `data-rule-color` attribute, which removed six `!important` declarations and makes a live
theme switch re-resolve existing rules. Theme toggle added to the chat dock bar, persisted in
`localStorage`, applied pre-paint by an inline `<head>` script.

## 2026-08-03 — Manager corrections

1. **Archived content had been reinstated.** Content B folded the full architecture and journey
   narrative back into `about-this-website.md` as a new `## The Architecture` section. That is
   the opposite of archiving it. My instruction to "fold what matters into the surviving page"
   was meant for repairing dangling link sentences, not for restoring the content. Replaced with
   a two sentence hub intro; the hub still renders `query-flow` and `tech-stack` inline beneath
   it. Summary reworded to stop advertising an architecture section that no longer exists.

2. **Dashes outside agent ownership.** Four first-party occurrences remained in
   `server/vault_loader.py`, `server/app.py`, `server/config.py`. One mattered:
   `vault_loader.py:171` builds the tree map string fed to the context selector on every query,
   so that em dash was model-visible input. Now a colon. Also swept `client/index.html`
   (`<title>`), `client/js/wiki/view.js` (two `document.title` assignments, user-visible in the
   browser tab), `client/js/chat/dock.js` (a chat greeting string), and comment-level dashes
   across css/js.

3. **First-person anaphora.** The bulk rewrite produced 20 bullets across 6 files that all began
   `- I ...`, which reads mechanically. Resume-style bullets conventionally drop the subject.
   Rewritten without the leading pronoun.

## 2026-08-03 — Verification

Static gates, all passing:
- zero em/en dashes in `client/vault/wiki/`, first-party `server/*.py`, `Portfolio_Website_Vault/`,
  and `client/{index.html,js,css}`
- zero references to the two archived page ids anywhere in the wiki or the generated index
- zero references to the two deleted portraits
- bold markers in the wiki: 0, down from 284
- no `[data-rule-color]` selectors in CSS and no `dataset.ruleColor` writes in view.js
- education order newest-first in the academics `related` list
- `test_vault_integrity.py`: 43 pages, no dangling links
- `gen_wiki_index.py`: 35 wiki pages; the only `related` ids absent from the wiki index are
  `courses`, `gre-scores`, `sop`, which are private sources and expected

Runtime:
- `python -m http.server 8099` from `client/`: index.html, wiki.css, app.js, view.js,
  wiki-index.json and three sample wiki pages all return 200
- `node --check` passes on all seven JS modules
- `INDEX_SUMMARY` regenerated from the merged vault contains zero dashes
- context-block header confirmed present in both assembly paths in `generate_answer`

Not yet run: the live third-person query gate. There is no `.env` in the working tree and no
`OPENROUTER_API_KEY` in the environment, so no real model call can be made locally. This gate is
the one that tests the highest risk in the change and remains outstanding.

Visual verification of the red theme, the gradient underlines, and the rule sequencing was not
possible without a browser.

## 2026-08-03 — Fact-drift audit

A read-only audit compared every modified wiki page against HEAD line by line, looking for
changed dates, GPAs, metrics, counts, names, URLs and file paths.

Result: **zero fact drift** across 33 modified pages. Verified byte-identical: all dates and
durations, GPAs, RMSLE 0.1031, the accuracy figures (89.68%, 90.06%, 85.58%, 0.198, 0.4445),
node-expansion counts, Optuna hyperparameters, degree and program names, institution and employer
names, team sizes, dataset sizes (79 features, 1,460/1,459 samples, 20k album covers, 400 Olivetti
images, 42 cells), report page counts, technology and library names, and every URL, email and PDF
filename.

Incidental finding: the copy of the scope-guard refusal message quoted in
`about-website/query-flow.md` had drifted from `server/scope_guard.py::HARD_REFUSAL` before this
change. The rewrite brought the wiki copy back in sync with the code.

Two of the audit's scope flags were expected and are not defects: the deleted portraits were
requested, and the audit had no way to know that.

One flag was a real defect, and it was mine rather than an agent's. While removing the `- I ...`
anaphora from `personal/interests-and-values.md` I flattened three claims instead of only
changing their voice:
- "Passionate about leveraging AI..." had become "Applying AI...", dropping the stated affect
- "Enjoys learning..." had become "Learning...", same pattern
- "Believes continuous learning is key in the tech industry" had become "Continuous learning as
  the baseline for staying useful in tech", which is a different and stronger assertion

Rewritten as a short first-person paragraph that restores all five original claims with their
original strength. This deliberately overrides the style spec's "do not convert lists to prose"
rule: a five-item values list was itself the kind of mechanical formatting this overhaul is
removing, and prose preserves the affect that the bullets kept losing.

Also restored the temporal anchor in `education-milton-high-school.md` ("during this period"),
which had been dropped rather than reworded.

Gates re-run after these edits: all passing, index regenerated at 35 pages.

## 2026-08-03 — CSS/JS review and fixes

A read-only review of the theme diff found two real bugs, both traceable to my palette choice
rather than to the implementing agent.

**1. The red ramp was too dark at its low end.** I specified #7f1d1d, #991b1b, #b91c1c for the
first three sections. Measured against `--bg` (#131314) those are 1.6:1, 2.1:1 and 2.8:1. The
review caught them being used as *text* color on nav hover/active, on `.home-index` links and on
`.btn-pdf`, where they are effectively invisible. Checking further, they were too dark even for
their intended use as borders and underlines: 1.6:1 does not render as a visible rule.

Two fixes, both applied:
- Ramp relifted so every stop clears 3:1 as a border on the dark background:
  `#c0392b` 3.41, `#d4453a` 4.17, `#e25555` 5.01, `#ea6f63` 6.15, `#f08a7a` 7.62, `#f6a99b` 9.79.
  Comment added warning not to darken the low end past roughly #c0392b.
- Ramp stops are no longer used as text color anywhere in the red theme. Nav labels, home-index
  links and PDF buttons all render in `--ink` (15.4:1) and the accent lives purely in the border
  or underline. This suits 60/30/10 better than tinted type did. The rainbow theme keeps its
  colored labels through `:root[data-theme="rainbow"]` overrides, since its hues are light
  enough to carry text and the archived look should not change.

**2. Unguarded `localStorage`.** `applyTheme()` was the first statement in the `DOMContentLoaded`
handler and called `localStorage.setItem` with no try/catch. Where storage writes throw (Safari
"Block All Cookies", sandboxed iframes) the exception would abort the entire handler, so the
wiki would never load and the chat dock would never mount: a cosmetic feature taking down page
bootstrap. Wrapped, along with the matching `getItem` in the pre-paint `<head>` script.

Also removed a dead `color` declaration left in the `.home-index a` base rule rather than
relying on source order to override it.

Confirmed sound by the same review, recorded so it is not re-litigated:
- `hasRule`'s switch from computed border widths to `backgroundImage !== 'none'` selects exactly
  the same node set as before. `.wiki-article h3`, `.wiki-card .card-title` and the card-body
  `h3`/`h4` had no border before and get no gradient now, so they stay skipped in both counters.
  No element in the `hr, h1, h2, h3` set carries a background image for an unrelated reason.
- Specificity holds: `.wiki-article [data-rule-weight="thick"]` (0,2,0) beats `.wiki-article h1`
  and `.wiki-article hr` (0,1,1), and `hr[data-rule-weight="thick"]` (0,2,1) beats both.
- The home `h1` override correctly inherits `background-size`/`position`/`repeat` from the base
  rule.
- Theme variable parity verified mechanically: no variable is defined in one palette block and
  missing from the other, so nothing leaks across a switch.
- No regressions in collapse-on-click, card color cycling, nav active state, search, or the
  768px breakpoint.

Final state: all static gates pass, CSS braces balance at 180/180, `node --check` passes on every
module, and the dev server returns 200 for all assets.

Still outstanding: the live third-person query gate (blocked on a missing API key) and visual
confirmation in a browser.
