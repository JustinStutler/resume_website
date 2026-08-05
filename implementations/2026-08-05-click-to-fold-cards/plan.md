# Click-to-fold cards (replacing the preview panel)

## Requirement

> Instead of the Read more / Show less button, load each card as a fully expanded card, make
> each card only as long as its content, and if a user clicks anywhere on the card it should
> collapse / expand. When collapsed it should just show the logo and title and nothing else.

## What this undoes

`preview.js` + `--panel-h` (shipped 2026-08-04 and 2026-08-05, see `2026-08-04-card-preview-panels`
and `2026-08-05-card-panel-peek`) pinned every card to exactly one derived viewport and clamped its
prose behind a `mask-image` fade with a `Read more` control. Two things were bought with that:

1. Uniform panels, so the deck's recede had something to recede against.
2. A `--peek-h` strip under each snapped card, so the chat bar lined up under the next card's
   glyph and title.

Both are lost here, and that was raised with the user before building. The measured cost: Projects
goes from 5.1 viewports back to ~26 when nothing is folded. The trade accepted in exchange is that
no card's prose is ever cropped, and the reader compacts the deck themselves by folding.

## Design

- **New `js/wiki/collapse.js`**, replacing `js/wiki/preview.js` (deleted). Exports
  `mountCollapse` / `unmountCollapse`, mounted from `view.js` in the same place, before `mountDeck`.
- Cards render open. No class is stamped on load; `card-collapsed` is added on fold.
- **The card is the click surface.** A delegated listener on the card, guarded by an
  `INTERACTIVE` selector list, so a click on something the reader legitimately wants does not
  fold the card underneath them: `a, button, input, textarea, select, label, summary,
  .collapse-toggle`. The last one covers the in-body `##` headers, which are their own toggles.
- A click that ends a drag-select is ignored (`getSelection().isCollapsed`), or copying a line
  out of a card would close it.
- **Keyboard:** the card `<h3>` already carried `role="button"` + `tabindex="0"` with a keydown
  that synthesized a click, but nothing listened to it (`makeCollapsible` is only called on hub
  titles). That click now bubbles to the card's handler, so the title becomes the real keyboard
  handle. It must NOT be given `.collapse-toggle` or `INTERACTIVE` would skip it.
  `aria-expanded` / `aria-controls` go on that title.
- **Folded state = glyph + name.** `display: none` on `.card-content`, `.card-kicker`, `.btn-pdf`;
  the head's hairline and its bottom padding go too, so the card closes up to its name.
- `display: none`, not a height transition: the deck measures snap positions off card heights,
  and a card mid-animation leaves the reader between two snap points.
- Folding a card whose top has scrolled off pulls it back to its snap position first (kept from
  `preview.js::restore`), or the card shrinks out from under the reader.
- Folding one card does not fold the others.
- **Cursor:** pointer on `.card-head` always, and on the whole card only when folded. An open
  card's body is prose to be read and selected, so it should not claim to be a button.

## Risks

- Cards that are several viewports tall spend most of their length as the deck's `.deck-active`
  card, which is correct, but neighbours are rarely on screen. The carousel reads less as a
  carousel. Accepted, per above.
- Click-anywhere is not discoverable on an open card. Mitigated by the header cursor and the
  existing focus ring on the title; not otherwise signposted.
- Removing `--panel-h` / `--peek-h` also removes the chat-bar alignment guarantee.

## Files

- `client/js/wiki/collapse.js` (new), `client/js/wiki/preview.js` (deleted)
- `client/js/wiki/view.js` (import, mount, title comment)
- `client/css/wiki.css` (token block, fold rules replacing panel/clamp/expand, `.deck-card`)
- `CLAUDE.md`
