# Card ordinal moves onto the title's row

## Requirement

The card ordinal (`01`) sat top-left of the card, on its own kicker line above the title,
with the kind (`//education`) trailing to its right. Move the ordinal onto the **title's own
line**, at the **right end** of that line.

## Design

`buildKicker` built one `.card-kicker` row holding both the ordinal and the eyebrow. Split it:

- `buildEyebrow(meta)` returns the `.card-eyebrow` alone, or `null` when the page has no tag,
  so the header never carries an empty row. `.card-eyebrow` claims the full row itself
  (`flex: 0 0 100%`), which is what the wrapper used to do; the `.card-kicker` element and its
  rule are gone.
- `.card-num` is appended to `.card-head` **after** the title and the PDF pill, so the reading
  order across the row is name → pill → ordinal, with the ordinal flush to the header's right
  edge. It is `align-self: center` because the pill is the taller item and sets the row height.

The ordinal now survives a fold. `.card-collapsed` hides the eyebrow and the pill but not the
ordinal, so a folded card still tells the reader where it sits in the sequence.

## Decisions

- **`.card-title` goes `flex: 1 1 auto` → `flex: 1 1 0`.** The header is a wrap container (the
  eyebrow needs its own line) and a wrap container moves an item that does not fit onto the next
  line rather than shrinking the one before it. Sized from its own text, a long project title
  filled the row and pushed the ordinal off it.
- **Below 700px the title reverts to `flex: 1 1 100%`.** The pill and ordinal together take
  ~150px of a ~260px card; sharing the row with them squeezed a project title into a ten-line
  column. The name takes the whole row there and the two controls drop beneath it. Inline with
  the title is the desktop arrangement; there is no room for it at 375px.
- **`.card-num` carries `margin-left: auto`.** On a wide card the title has already absorbed the
  slack, so it is inert; on a narrow card, where the ordinal can be the only item on its row, it
  is what keeps it right-aligned instead of falling back to the left edge.

## Risks

- The narrow-width title wraps to more lines than before at desktop widths on cards that also
  carry a PDF pill (the title is now sized from the slack, not from its text). Accepted: it is
  two lines on the longest title, and the row stays intact.
- `.card-head > .card-title` is the selector the contents nav is built on (`view.js`), so the
  title had to stay a direct child of the header. No wrapper element was introduced.
