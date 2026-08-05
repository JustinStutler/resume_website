# Notes

## Outstanding

**Live third-person query gate has not been run.** This is the highest risk in the change and it
is unverified. The wiki now speaks in first person while the assistant must answer in third, so
the model re-voices its context on every reply. There is no `.env` in the working tree and no
`OPENROUTER_API_KEY` in the environment, so no real model call could be made locally.

To run it:
```
cp .env.example .env      # then set OPENROUTER_API_KEY
cd server && python app.py
```
Then ask questions that land on wiki-only pages, where no third-person private source is in
context to anchor the voice:
- "What did Justin study at USF?"
- "Tell me about the house prices project"
- "What are his hobbies?"
- "What skills does he have in machine learning?"
- "Where did he work?"
- "Tell me about Justin"  (this one pulls `tell-me-about`, which is still third person, so it is
  the easiest case and proves the least)

Failure looks like the reply saying "I built" or "my GPA" about Justin. Note that "I don't have
specific information about that" is the assistant speaking as itself and is correct.

If leakage appears, the escalation documented in plan.md is a generated third-person copy emitted
by `gen_wiki_index.py` into `server/`, keeping the wiki as the single authored source.

**Visual confirmation not done.** No browser was available. Unverified by eye: the red ramp's
section-to-section distinguishability, gradient underline clearance against descenders, and the
theme toggle's alignment in the chat dock bar at the 768px breakpoint.

## Gotchas for future work

`colorizeRules` decides which nodes join the color sequence by testing whether the computed
`background-image` is not `none`. That is only correct while the gradient underline is the sole
reason an `h1`/`h2`/`h3`/`hr` inside the article carries a background image. Giving any of those
a decorative background will silently shift or double-count the rule colors.

The six accent variables are still named `--red` through `--purple`. Under the red theme they are
ramp stops of one hue, not six colors. Renaming them would touch 40+ rules across the stylesheet
plus the `SECTION_COLOR` and `CARD_PALETTE` maps in `view.js`, which is why they were left alone.

Do not darken the low end of the red ramp below roughly `#c0392b`. Stops are chosen so all six
clear 3:1 against `--bg` as borders. The first attempt used #7f1d1d and it was invisible.

Ramp stops must not be used as text color in the red theme. They are border-safe, not text-safe.

`CLAUDE.md` still contains em dashes in its `- \`file\` — description` doc idiom. Left alone
deliberately: it is a developer file, not site content and not model-visible prompt text.

The tree map that the context selector reads (`vault_loader.build_index_summary`) sorts children
alphabetically for stable output, so education appears alphabetically there while the site
renders it newest-first from the `related` list. The order in the tree map does not affect
retrieval; the reversed chain is stated explicitly in `ANSWER_SYSTEM_INSTRUCTION`.
