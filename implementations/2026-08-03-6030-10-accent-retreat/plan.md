# Plan: 60-30-10 accent retreat + wiki hierarchy

## Requirement
Update the wiki UI per a design critique (Gemini chat). Apply the 60-30-10 rule
(the chat corrected the user's "90-30-10"): a dominant dark neutral, a
secondary white/gray type layer, and red kept as a scarce ~10% accent. Kill the
"gradient of red" that currently paints structural elements. Improve the
Wikipedia-style sectioned hierarchy.

## Decisions (confirmed with user 2026-08-03)
- Color identity: **monochrome red, red as scarce accent** (keep CLAUDE.md's
  single-hue-ramp identity; the rainbow theme remains the untouched alternative).
- Structure color retreat: **neutralize in-body rules only** (keep the subtle
  per-card left-border tint).
- Table of contents: **yes, sticky in-page TOC**.

## Reality check vs the critique
The critique worked from a screenshot and misattributed the red. Facts in code:
- `--rule` is already white (rgba(255,255,255,0.78)), not red (wiki.css:36).
- The actual "gradient of red" is `colorizeRules()` (view.js:141) marching the
  red ramp (--red..--purple = six stops of one hue) across every h1/h2/h3/hr
  underline in document order, plus the per-card cycling left-borders and the
  solid section left-stripe. Red lives on *structure*, which is the real issue.

## Design
### 60% dominant dark neutral (add depth)
- Add token `--surface-2` (~#26282a), one step lighter than --surface (#1e1f20).
- Cards use --surface-2 so they read as raised against the article (--surface).
  (wiki.css:410 .wiki-card, wiki.css:210 .wiki-article)

### 30% secondary type layer (hierarchy + rhythm)
- Keep serif H1/H2, muted sans H3. No color.
- Increase H2 top margin (~28px -> ~40px, wiki.css:259) so sections separate by
  negative space rather than lines.

### 10% red retreat (core change)
- Rewrite `colorizeRules()` (view.js:141): stamp --rule-c ONLY on the page's
  main H1 (its own section color). Leave all other in-body h2/h3 to their faint
  --border fallback. Stop restarting rule colors per card.
- Add `--divider` (~rgba(255,255,255,0.12)); retarget real <hr> (wiki.css:302-309)
  from the bright --rule to --divider. Keep --rule for the home page's
  deliberate white header underlines (wiki.css:365-367).
- Red then survives only on: page H1 underline, active nav underline
  (wiki.css:151), links (--link), send button (wiki.css:598), current-section
  left stripe (wiki.css:214). Per-card left-border tint kept.

### Wiki table of contents (only net-new component)
- In view.js, collect the top-level H2 / embed-title section headings, stamp
  anchor ids, and build a sticky in-page index that scroll-jumps to them.
- Desktop: right rail (position: sticky). Mobile (<=768px): hidden or collapsed.
- Must not break `colorizeRules` header sequencing or the collapsible headers.

## Risks
- `colorizeRules`' `hasRule` test keys off `backgroundImage !== 'none'`
  (CLAUDE.md warning). The TOC and any new header decoration must NOT add a
  background-image to h1/h2/h3/hr or the rule sequence miscounts.
- Dimming dividers must not touch the home page's intentional white underlines.
- TOC ids must be stable/unique across inlined descendant pages (duplicate H2
  titles possible) -> derive ids from page id + slug, not text alone.
- Rainbow theme must remain visually intact (parallel token set).

## Test
- Serve client/ over HTTP (python -m http.server), load home + each section.
- Verify: in-body header underlines + hr are neutral gray; H1 underline, active
  nav, links, send button, left stripe still red; cards look raised; TOC jumps
  and sticks; mobile hides TOC with no overflow. Check rainbow theme too.
- No wiki content changed, so no index regen needed.
