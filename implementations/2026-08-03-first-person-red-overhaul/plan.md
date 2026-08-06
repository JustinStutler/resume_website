# Plan: First-person voice, de-AI formatting, red theme

Date: 2026-08-03

## Requirements

1. Rewrite all public wiki pages from third person into first person. The chat assistant keeps
   answering in third person.
2. Remove em dashes and en dashes from all user-visible and model-visible text. Cut bold in
   favour of real sectioning and colored underlines.
3. Archive the rainbow palette as a selectable theme. New default is a red ramp. The switch
   lives in the chat dock.
4. Apply 60/30/10: neutral background 60, neutral surface 30, red accent 10.
5. Delete the gym and riverwalk portraits. Keep surfing, deer, ice_cave, ice_wings, nyc, pirate.
6. Archive `the-journey` and `architecture-and-story` out of the public wiki. Keep `query-flow`.
   Reformat `tech-stack`.
7. Render education newest-first.

## Design decisions

**Red ramp over a single red accent.** Every accent in wiki.css already resolves through six
variables plus `--rainbow`, and view.js encodes section identity as a color name. Mapping the
six sections onto a red ramp (#7f1d1d deep maroon through #f08a7a coral) preserves all existing
color-coding logic; a theme becomes a token swap rather than a rewrite. Variable names stay as
`--red`..`--purple` because renaming them would touch 40+ rules for no functional gain.

**Theme as a data attribute.** `:root[data-theme="rainbow"]` restores the original palette
verbatim. Red is the unqualified default. Persisted in localStorage, applied before first
render to avoid a flash.

**First person on the site, third person from the AI.** Rejected the dual-representation
approach (a parallel third-person vault for the LLM): two sources of truth for the same content
means silent drift, since nothing in the UI would reveal a stale copy. Rejected a runtime
regex transform on the frontend: regex cannot handle verb agreement or Justin-as-object, and
would mangle prose on a site whose point is that the prose reads naturally.

Chosen instead: three layers, none duplicating content.
1. Each context block in `generate_answer` is labeled at the boundary as written in Justin's
   first-person voice and required to be reported in third person. Adjacency to the offending
   text beats a distant system rule.
2. The existing third-person rule in `ANSWER_SYSTEM_INSTRUCTION` is kept and made explicit
   about the conversion.
3. The corpus stays mixed. The private sources (`tell-me-about`, `resume`, `sop`,
   `personal-background`) remain third person, and `tell-me-about` is the fallback context for
   broad queries, so the most common queries anchor on third-person text.

Re-voicing first to third is mechanical and needs no reasoning about pronoun referents, which
is why this direction was chosen over the reverse.

Escalation if verification shows leakage: a generated third-person copy emitted by
`gen_wiki_index.py` into `server/`, keeping the wiki as the single authored source. Deferred
until proven necessary.

**Leakage cannot be tested automatically.** The assistant legitimately says "I" about itself
("I don't have specific information about that"), so no regex separates that from "I built the
model." Third-person compliance is a manual gate in the verification phase.

## Phases

1. Design tokens: split `:root` into structural tokens plus per-theme palette blocks.
2. Typography: gradient underlines replacing solid borders, font weights 700 -> 600/500.
3. Theme switch in the chat dock bar, persisted, applied pre-render.
4. Content rewrite, 34 wiki pages, split across two agents over disjoint file sets against a
   shared binding style spec.
5. Archive moves, reference repair, photo pruning, tech-stack reformat.
6. Backend: context-block labeling, reversed education chain, dash sweep.
7. Verify: integrity test, index regeneration, HTTP serve, both themes, live query gate.

## Risks

| Risk | Likelihood | Mitigation |
|---|---|---|
| First-person context leaks into third-person answers | High | Boundary labeling plus system rule; manual gate in phase 7; documented escalation path |
| Moving two pages orphans `related` links | Medium | Grep both ids repo-wide; `test_vault_integrity.py` gates it |
| Red ramp compresses contrast between sections | Medium | Ramp spans #7f1d1d to #f08a7a; compare nav and card stripes directly |
| Rewriting 34 pages drifts facts | Medium | Voice and formatting only; facts frozen; per-file diff review |
| `colorizeRules` breaks when borders become gradients | Medium | Its `hasRule` helper reads computed border widths and must be reworked with the underline change, in the same phase |

## Out of scope

Private sources keep their third-person voice, per decision. Only their dashes are swept.
