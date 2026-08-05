# Log — click-to-fold cards

Append-only.

## 2026-08-05

- Read `preview.js`, `deck.js`, `view.js::buildCard`, and the card/panel/deck CSS blocks.
  Noted that the multi-model wrapper (`~/.claude/bin/codeagent-wrapper`) and the Gemini role
  prompts are not installed on this machine, so the workflow's Gemini phases were run solo.
- Flagged the tradeoff to the user before building: removing `--panel-h` gives up the uniform
  panels the deck's recede is built on and the chat-bar peek alignment. Proceeded as asked.
- Wrote `client/js/wiki/collapse.js`; deleted `client/js/wiki/preview.js`.
- `view.js`: import + mount swapped to `mountCollapse`/`unmountCollapse`; comment on the card
  title updated to say it is now the keyboard handle for the card's one fold control.
  Found that `makeCollapsible` was never called on card titles, so `role="button"` + the keydown
  handler had been a dead affordance; it now drives the fold by bubbling.
- `wiki.css`: replaced the "Card previews" block (`.card-panel`, `.clamped`, `.faded`,
  `.card-expand*`, the 760px/1080px panel media queries) with a "Click-to-fold cards" block.
  Removed `--panel-h` and `--peek-h` from the token block and `min-height: var(--panel-h)` from
  `.deck-card`. Updated the now-stale recede comment on `.deck-card`.
- `CLAUDE.md`: replaced the `preview.js` bullet with a `collapse.js` bullet; fixed the `deck.js`
  bullet's reference to `min-height: var(--panel-h)`.

### Test — live, http://localhost:8099, Chrome via the Browser pane

The pane was not displayed, so screenshots and synthetic pointer clicks were unavailable.
Interaction was driven by dispatching real bubbling `MouseEvent`s / `KeyboardEvent`s on the
actual target elements, which exercises the delegation and every guard; only the browser's own
hit-testing is skipped. State was read back from the DOM after each.

| Check | Result |
|-------|--------|
| Projects: 8 cards, all open on load | PASS (`card-collapsed` count 0, all `aria-expanded=true`) |
| Cards sized to content | PASS (317, 696, 2310, 2327, 2672, 3082, 3195, 3963 px) |
| No `Read more` control / clamp anywhere | PASS (`.card-expand`, `.card-panel`, `.clamped` all 0) |
| Click on card prose folds it | PASS (696px → 62px, `aria-expanded=false`) |
| Folded card shows only glyph + name | PASS (innerText `"\| AI Personal Assistant with OpenClaw"`, glyph present, kicker + content `offsetParent` null) |
| Click again reopens | PASS (back to 696px) |
| Click a wiki link in a body does not fold | PASS (personal, github.com link) |
| Click the View PDF pill does not fold | PASS |
| Click an in-body `##` header folds only that sub-section | PASS (section `.collapsed` true, card not folded) |
| Click ending a text selection does not fold | PASS; folds normally once the selection is cleared |
| Enter / Space on the title folds + reopens | PASS (`aria-expanded` follows) |
| Console errors | None |
| Deck + TOC still track after the change | PASS (1 `.deck-active`, 1 `.toc-active`, 5 `.deck-card`) |
| Navigate away and back → fresh render, all open, no stale state | PASS (academics, 5 cards) |
| Narrow viewport (519px): no horizontal overflow, fold works | PASS (fold → 96px; taller than desktop's 62px because the name wraps to two lines) |

Measured cost, as predicted in plan.md: Projects is a 19,128px document (26.6 viewports at
720px) with nothing folded, against 5.1 viewports under the panel model.

Status: complete.
