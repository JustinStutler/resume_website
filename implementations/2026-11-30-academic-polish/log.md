# Implementation log

## 2026-11-30

- MHS now lists completed Computer Science and Game Design & Animation pathways.
- UNG shows 2019 and omits GPA from its public record and summary, per user request.
- USF cards use 2022–2024 and 2025–2026. Removed expected wording from the
  graduate card, summary and timeline label; did not add graduated/completed status.
- Recommended retaining a single undergraduate capstone sentence as degree context
  while removing the duplicate graduate project list. Applied that editorial choice;
  project pages themselves remain unchanged.
- Regenerated the wiki index; release 1.3.0 and academic-facts module 1.2.0.
- Browser verified all five cards' rendered text. Four selection/asset tests pass.
- Preserved private source records and existing checkbox controls. No deployment.

## 2026-11-30 — release 1.3.1

- Added user-confirmed MHS graduation with Honors.
- Separated completed pathways with a literal pipe: Computer Science | Game Design & Animation.
- Standardized academic year ranges to spaced hyphens in cards, summaries, and timeline navigation.
- Regenerated the wiki index and passed all four selection/asset tests.

## 2026-11-30 — user approval

- User approved release academics-1.3.1 as the most up-to-date project baseline.
- Saved reusable design, grammar, formatting, content, and versioning decisions
  in `docs/project-conventions.md`; added root `AGENTS.md` to direct future work
  to those conventions and `docs/approved-version.md`.
- Confirmed all three approved modules remain enabled in tracked defaults.
- Preserved application code unchanged. Saved an approved local snapshot tag;
  no push, deployment-branch merge, or deployment performed.
