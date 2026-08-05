# Log: 60-30-10 accent retreat + wiki hierarchy

## 2026-08-03

### Reviewed critique + current code
- Confirmed the "gradient of red" is `view.js::colorizeRules` marching the red ramp
  across every h1/h2/h3/hr underline, plus per-card left-border tint. Dividers were
  already neutral white (`--rule`), contrary to the screenshot-based critique.
- User decisions: monochrome red as scarce accent; neutralize in-body rules only
  (keep per-card left-border tint); add a sticky TOC.

### CSS (client/css/wiki.css)
- Added tokens `--surface-2: #26282a` and `--divider: rgba(255,255,255,0.10)`.
- `.wiki-card` background `--surface` -> `--surface-2` (cards read as raised).
- `.wiki-article hr` fallback `--rule` (white 0.78) -> `--divider` (faint) so real
  dividers are neutral.
- `.wiki-article h2` top margin 28px -> 40px (section separation by space).
- Added `.wiki-toc` sticky nav styles in the left gutter (fixed, offset from the
  centered article, so article + chat dock alignment is untouched); hidden under
  1400px viewport. Added `scroll-margin-top: 70px` to headers so jumps clear the
  sticky topbar.

### JS (client/js/wiki/view.js)
- Rewrote `colorizeRules`: stamps `--rule-c` (section color) + thick weight ONLY on
  the page's main `h1`. Everything else keeps its neutral CSS fallback. Removed the
  page/card rainbow sequencing. Home `h1` gets no color -> keeps its white rule.
- Added `slugify` + `buildToc` (collects the page's own top-level `h2`, each embedded
  hub's `.embed-title`, and direct leaf `.card-title`; stamps unique ids; in-page
  scroll only via `preventDefault`, never touching the hash router).
- Wired `buildToc(article)` into `renderPage` for non-home pages; the nav is appended
  to `articleEl` so it is wiped/rebuilt each render.

### Test (served client/ at :8099, DOM + computed-style checks)
- Cards raised: article bg #1e1f20 vs card bg #26282a. PASS
- Card left-border tint preserved (#ea6f63). PASS
- In-body card h2 "Project Overview": no `--rule-c`, underline resolves to #2a2b2d
  faint gray. PASS
- Exactly one node carries a stamped `--rule-c` (the page H1). PASS
- Synthetic `<hr>` resolves to rgba(255,255,255,0.10). PASS
- Projects TOC present with 8 entries; Home has no TOC. PASS
- Home H1 keeps white rule (rgba 0.78 fallback, no stamped color). PASS
- Rainbow theme tokens intact; H1 `--rule-c: var(--yellow)` re-resolves
  #e25555 -> #f0c040 on theme switch (live re-resolve preserved). PASS

### Notes / follow-ups
- Live screenshot was unavailable (browser pane not displayed); verification done via
  DOM/computed styles instead. Recommend an eyeball pass in the running app.
- TOC shows only >=1400px viewport (needs left-gutter room). A narrower-screen inline
  fallback and scroll-spy active-item highlighting are possible future additions.
- No wiki content changed -> no `gen_wiki_index.py` regen needed.

## 2026-08-03 (follow-up: mono pages + smaller chat)

User feedback: keep TOC/offset, shrink the chat, and make the model "each section its
own color at the top level, mono color on the individual page."

### JS (view.js)
- Replaced the card color-cycling (`orderedCardColors` + `_cardColors`/`_cardIdx`,
  now removed) with a single `_pageCardColor`: every card on a page uses the page's
  own section color, so an individual page renders mono. renderPage sets
  `_pageCardColor = pageColorName`. This is theme-independent, so it holds under both
  the red ramp and the rainbow theme.

### CSS (wiki.css)
- Added `--chat-w: 680px`; `.chat-dock-panel` and `.chat-dock-bar` max-width switched
  from `--content-w` (956px) to `--chat-w`. The dock is now a compact centered bar.

### Test (fresh view.js re-import over the loaded index + cache-busted stylesheet)
- Projects page: all cards `data-card-color=yellow`, single border rgb(226,85,85),
  equal to the article stripe. Mono. PASS
- Chat bar width 680px, panel max-width 680px. PASS
- Rainbow theme: section nav = 6 distinct colors (top level); Projects page cards all
  #f0c040 = rainbow yellow, matching the stripe (mono). PASS

### Notes
- Verified via a cache-busted dynamic import because the plain dev server sends no
  cache headers and the pane wasn't displayed for a hard reload; a normal refresh in
  the deployed app loads the new files.
- Pre-existing (not touched): rainbow section-nav labels render as desaturated tints
  of each hue; they are still 6 distinct colors. Flag only if the vividness is wanted.

## 2026-08-03 (follow-up: rainbow gradient on the home title)

- CSS: home `h1` underline changed from the flat white `--rule` to `var(--rainbow-h)`
  at `background-size: 100% 3px`, so the full ramp runs ACROSS the title, mirroring the
  home rainbow left border (top-level = full spread). Section-page titles stay mono.
- Test: home h1 bg-image = 6-stop horizontal gradient (red ramp in red theme; the six
  distinct colors in rainbow). `career` h1 stays a single-color fade (mono). PASS

## 2026-08-03 (follow-up: per-page analogous palette)

User: give each page a dominant color but distinguish its parts with color-wheel
harmony that still flows. Chosen: analogous harmony; red theme stays monochromatic.

### CSS (wiki.css)
- Removed the now-dead `[data-card-color=*]` rules.
- Cards derive `--sc` from the page dominant `--section-color` via relative color under
  `@supports (color: hsl(from red h s l))`: red theme shifts LIGHTNESS
  (`clamp(30, l + --dl, 84)`, monochromatic); rainbow theme rotates HUE
  (`calc(h + --dh)`, analogous). Base rule keeps the flat dominant as fallback.
- IMPORTANT: relative-color channel keywords resolve to UNITLESS numbers; a first pass
  used `%`/`deg` offsets and the whole color went invalid (cards fell back to
  currentColor = --ink). Offsets and clamp bounds must be unitless.

### JS (view.js)
- Removed `pickCardColor`/`_pageCardColor`/`CARD_PALETTE`. Added `CARD_HUE_OFFSETS` and
  `CARD_LIGHT_OFFSETS` (unitless, +/-30 band) and a per-render `_cardIdx`. `buildCard`
  stamps `--dh`/`--dl` on each card by cycling those tables.

### Test (fresh CSS + view, relative color supported)
- Red theme, Projects (dominant #e25555): 6 cards all red (g==b, high r), varying
  lightness dark->light. Monochromatic. PASS
- Rainbow theme, Personal (dominant blue #8ab4f8): cards fan cyan<->blue<->violet,
  analogous neighbours of the section hue. PASS
- `CSS.supports('color','hsl(from red h s l)')` = true in the test browser.

### Notes
- PDF pill inherits each card's `--sc`, so it matches its card automatically.
- Embed (hub) titles keep the solid dominant (`[data-section-color]`), anchoring pages
  that contain sub-hubs.

## 2026-08-03 (follow-up: warm "clay" identity + section chips)

User brief: make it cuter, closer to claude.ai; likes the little logos and the chip
shapes; wants more color. Direction chosen: warm neutrals + a sunset accent spread +
icon chips as the signature element.

### Palette (wiki.css)
- Neutrals warm-shifted off cold gray-blue: --bg #131314 -> #262624, --surface -> #302F2C,
  --surface-2 -> #3A3936, --ink #e8eaed -> #F5F4EE cream, plus warm --muted/--border.
  This is the single biggest "feels like Claude" lever.
- Default theme renamed in spirit from "red" to CLAY: the six stops are no longer one
  scarlet hue but a warm sunset spread (clay #E8896B, amber #E0A458, wheat #D6C06B,
  sage #A5BC7C, warm teal #7FB3A8, dusty rose #C78CA6). This answers "more color"
  without becoming the rainbow, and needed no logic changes (values only), so mono
  pages + analogous cards keep working.
- Warmed code/pre blocks (were slate #0f172a/#30363d) and the ai-dot glow.

### Chips (signature)
- NEW `client/js/wiki/icons.js`: one stroke glyph per section (mortarboard, briefcase,
  terminal, wrench, coffee, asterisk) + `sectionIcon` / `decorateChips`. Single source
  shared by the top nav (decorated in app.js) and the home index (built in view.js).
- `.section-nav .sec` and `.home-index a` are now pill chips (999px radius, 1px border,
  colored glyph, cream label) that tint in their own color on hover/active via
  `color-mix`. Replaced the old underline-marker nav styling.

### Other
- Send button: full-ramp gradient -> solid `--accent`. The sunset ramp read muddy at
  40px (coral->sage->teal); a solid accent is cuter and puts the scarce color on the
  primary action. Added hover scale. NOTE: this replaces the earlier "horizontal row
  stripes" send button, so revert here if that look is wanted back.
- Chat dock corner radius 14px -> 20px.
- Card-body document scans capped at 460px with slight dim/sepia; they were large
  near-white blocks fighting the warm palette.

### Test (screenshots + DOM, red/clay and rainbow themes)
- Home: 6 nav chips + 6 home chips, all with glyphs, 6 distinct warm colors each. PASS
- bg rgb(38,38,36) warm, ink rgb(245,244,238) cream. PASS
- Projects page (clay): cards wheat-toned, mono; solid coral send button. PASS
- Personal page (rainbow): cards fan blue/violet/cyan analogous; chips stay distinct;
  warm neutrals still read correctly under the rainbow palette. PASS
- Mobile: no horizontal overflow, TOC hidden, section nav scrolls. PASS

## 2026-08-03 (follow-up: card anatomy + glyphs on card titles)

User: put glyphs on the card titles too; the academics cards are executed poorly (hard
to tell what content is what); use horizontal rules to separate card sections; allow
multiple columns instead of everything stacked vertically; keep BOTH the small card's
left highlight and the containing group's; apply to every section.

### Content read first
Every section's leaves share one shape: a leading run of short `### Label` + value
pairs (Program/GPA/Dates; Role), then bullets/prose, then optional `##` sub-sections.
Those leading pairs are labelled facts, not prose, so they drive the layout.

### JS (view.js, icons.js)
- icons.js: added `pageIcon(pageId, sectionId)` + a small PAGE_ICON_PATHS override map
  (gre-scores chart, photos camera, contact link, hobbies note, career-direction
  compass); anything unlisted falls back to its section glyph. No vault/frontmatter
  changes and no index regen needed.
- buildCard: title now renders `pageIcon(...)` + label; glyph inherits the card's --sc.
- NEW `extractFacts`: pulls the LEADING run of `h3 + p` (value <= 120 chars) out of the
  card body into a `.card-facts` <dl>. Stops at the first non-matching node, so
  narrative `###` headings are untouched. Facts render above media/prose.
- NEW `columnizeLists`: tags `ul/ol` with >= 6 items, none over 130 chars, no nested
  list/img/pre, with `.cols` for two-column layout.
  NOTE: first thresholds (5 items / 62 chars) matched nothing on the real content;
  measured the actual lists (11 items @ max 108, 8 @ 70) and retuned.

### CSS (wiki.css)
- `.card-facts`: auto-fit grid (minmax 150px), rules top and bottom, uppercase muted
  labels over cream values.
- card-body `h2` restyled to a small uppercase label with a `border-top` full-width
  rule (was a gradient underline) so topics are clearly fenced.
- `.embed-children` gets a left rail tinted from --sc at >=768px, so a group visibly
  holds its cards (nested with the article stripe and each card's own stripe).
- `ul.cols/ol.cols`: 2 columns, break-inside avoid, collapsing to 1 under 640px.

### Test (full reloads; nested module imports need a document reload, not a dynamic
import, since view.js imports './icons.js' by fixed URL)
- Academics: 5 cards, 5 glyphs, 5 fact grids each with Program/GPA/Dates. PASS
- Personal: per-page glyphs correct (note/link/coffee). PASS
- Skills: 2 long lists columnized, card height roughly halved; the 3- and 4-item lists
  correctly left alone. PASS

## 2026-08-03 (follow-up: unique glyph per page, glyph on page titles)

User: keep the icons, but put the page icon next to the PAGE TITLE, and give every
card its own icon rather than repeating the section glyph (which makes a page hard to
read). Academics should progress from high school through to the master's.

### icons.js
- PAGE_ICON_PATHS expanded from 5 entries to cover all 28 leaf pages, so no two cards
  in a section share a glyph. Section glyphs remain the fallback for hubs.
- Academics is an ordered progression: school building -> open book -> stacked books ->
  diploma+seal -> mortarboard. NOTE the order follows the DATES, not the render order:
  UNG is Fall 2018 and Kennesaw is 2020, so UNG holds the earlier (open book) glyph.
  A first pass had these two inverted; caught on screenshot and swapped.
- Remaining glyphs name each subject: vinyl (song-genre capstone), 4-in-a-row board
  (Connect 4), chat bubble (assistant), house (house prices), face brackets (facial
  recognition), map pin (localization), node graph (search), flag (senior capstone),
  neural net / line chart / code brackets / browser / pillars (skills), shield
  (MagMutual), pie (Piehole), heart, cycle, layers, flow graph.

### view.js / wiki.css
- renderPage prepends `pageIcon(id, section, 26)` to the page h1; buildSection prepends
  it (19px) to embedded hub titles. Both are inline (not flex children) so the h1 keeps
  its full-width gradient underline.

### Bug found and fixed (pre-existing)
- `.wiki-article img { max-width: 100% }` is declared AFTER `.project-media img
  { max-width: 460px }` at equal specificity (0,1,1), so it won the cascade and the
  460px cap never applied. That is why PDF scans rendered oversized. Fixed by scoping
  the cap to `.wiki-card .project-media img, .wiki-card .card-body img` (0,2,1).

### Test
- Programmatic: all 28 leaf pages resolve a DISTINCT icon (28 distinct, 0 shared).
- Academics: h1 glyph present; 5 cards, 5 distinct glyphs; progression descends
  correctly newest-first. PASS
- Projects: h1 terminal glyph, vinyl glyph on the song-genre card, scan now capped. PASS

## 2026-08-03 (fix: topbar wrap breaking the TOC at narrow widths)

Reported: the TOC's top is hidden/overlapped, and the search falls out of line with the
chips when the window narrows, breaking the layout.

### Root cause (one bug, two symptoms)
`.topbar-inner` had `flex-wrap: wrap`. Below roughly 1100px the search wrapped onto a
second row, so the topbar grew past `--topbar-h` (56px). `.wiki-toc` is `position: fixed`
at `top: calc(var(--topbar-h) + 34px)` = 90px with `z-index: 40` against the topbar's
`z-index: 50`, so the taller bar simply covered the TOC's "Contents" heading. Fixing the
wrap fixes both symptoms; no change to the TOC's own positioning was needed.

### Fix (wiki.css, icons.js)
- `.topbar-inner` -> `flex-wrap: nowrap` (with a comment tying it to the TOC offset, so
  it does not get "fixed" back to wrap later).
- `.section-nav` -> `nowrap` + `min-width: 0` + `overflow-x: auto` (scrollbar hidden), so
  the chip row shrinks/scrolls rather than forcing the bar wider.
- `.search-wrap` -> `flex: 0 1 auto; min-width: 0`; `#wiki-search` max-width 42vw -> 100%.
- NEW `@media (max-width: 1080px)`: chips drop to icon-only. The label is not `display:
  none` but visually hidden (clip-path), so it stays for screen readers; `decorateChips`
  now also sets `title` + `aria-label` so the glyph is identifiable on hover.
- Replaced the old <=768px block that FORCED the wrap (`.section-nav { order: 3; width:
  100% }`) with a narrower search and tighter gaps.

### Test (real viewport resizes; note that setting documentElement.style.width does NOT
trigger media queries, so an initial element-width test was invalid and was redone)
- 1500px: bar 57px one row; TOC top 90px, clears the bar, "Contents" visible. PASS
- 900px: icon-only chips, all 6 + search on one row, titles present, no overflow. PASS
- 380px: bar still one row, chip row scrolls horizontally, no page overflow. PASS

## 2026-08-03 (remove the rainbow theme; fit the search; fix chip contrast)

### Rainbow theme removed entirely
- index.html: dropped the pre-paint `<head>` theme script and the dock toggle button.
- app.js: removed THEME_KEY, currentTheme, applyTheme, initThemeToggle and their calls.
- wiki.css: removed the `:root[data-theme="rainbow"]` palette block, the two
  theme-scoped overrides (`.wiki-card` hue branch, `.btn-pdf` color) and `.theme-toggle`
  styles. `--rainbow`/`--rainbow-h` were RENAMED to `--ramp`/`--ramp-h` and kept: they
  are the six clay stops read end to end and still drive the home left stripe and the
  home title underline, which are wanted. Stale "rainbow" comments reworded.
- Card derivation is now lightness-only (the hue-rotation branch was rainbow-only).
  Comment records WHY hue is not rotated: the six stops sit close enough that rotating
  would drift a card toward the neighbouring section's identity.

### Search not fitting at full width
- Measured rather than guessed: at 1500px the bar is capped at --maxw 1000px but needed
  controls 114 + chips 637 + search 220 + gaps 28 + padding 44 = ~1043px, so the nav
  overflowed by 32px and squeezed the search to 209px.
- Fix: chip horizontal padding 14px -> 11px (saves ~36px) and search 220px -> 200px.
  Kept --maxw so the bar still aligns with the article. Comment added to the chip
  padding, since loosening it silently pushes the search out again.

### Home chips blending into the page
- They used `--surface-2` (#3A3936) while sitting on the article's `--surface` (#302F2C),
  nearly the same value. Added a `--chip` token (#4A4842), clearly lighter, and used it
  for `.home-index a` (hover mixes the section color into --chip at 20%).

### Test (1500px viewport, DOM + computed styles)
- navOverflows false; search 200px and fully inside the bar. PASS
- No `theme-toggle` in the DOM; no `data-theme` attribute; no console errors. PASS
- `--ramp-h` intact; home h1 still renders the 6-stop gradient. PASS
- Home chip bg rgb(74,72,66) vs article rgb(48,47,44): clearly distinct now. PASS
- Repo grep: no rainbow/data-theme/wikiTheme references left outside venv.

## 2026-08-03 (chip size consistency + transparent home chips)

### Chips must not resize across the 1080px breakpoint
User preferred the compact icon-only chip size and disliked chips changing size.
Asked which reading was meant (icon-only everywhere vs keep labels + tighten padding);
user chose KEEP LABELS, tighten padding.
- `.section-nav .sec`: `padding: 7px 11px` -> `height: 32px; padding: 0 7px`.
  The explicit height matters: with padding alone the labelled chip was 39px tall
  (the label's line box is taller than the 16px glyph) while the icon-only chip was
  32px, so they still resized at the breakpoint. Fixing the height makes both exactly
  32px; icon-only lands at 32x32.
- The <=1080px rule no longer repeats the padding (only `gap: 0` + hidden label), so
  the two states cannot drift apart.
- Side effect: more slack in the toolbar, so the search fits with room to spare.

### Home "Explore the wiki" chips made transparent
User asked for the top chips' treatment. Reverted the solid `--chip` fill added earlier
the same day: `.home-index a` is now `background: transparent` with the border defining
the control (hover mixes the section color at 14%). The earlier blending complaint is
solved by the BORDER rather than a fill, which is why the top chips read well.
- Removed the now-unused `--chip` token rather than leaving dead code.

### Test (real viewport resizes)
- 1500px: labels shown, all chips 32px tall, first chip 109x32, nav no overflow,
  search 200px inside the bar, no page overflow. PASS
- 900px: labels hidden, all chips 31x32, bar still one row, no page overflow. PASS
- Chip height identical (32px) on BOTH sides of the breakpoint. PASS
- Home chip background rgba(0,0,0,0) === top chip background; border #52504A. PASS
- `--chip` token no longer resolves. PASS

## 2026-08-03 (chip breathing room + home chips matched to the top chips)

User: chips are too tight around the text (want more room left of the glyph and right
of the label); home "Explore the wiki" chips sit too close to the heading rule and
should be the exact same style and size as the top chips.

### Funding the extra padding
The toolbar is capped at --maxw (1000px), so internal chip padding trades directly
against the search. Widening the chips alone would have re-broken the fit, so the space
was taken from the bar itself:
- `.section-nav .sec`: padding `0 7px` -> `0 11px`, icon/label gap 7px -> 8px.
- `.topbar-inner`: gap 14px -> 12px, side padding 22px -> 16px.
- `#wiki-search`: 200px -> 180px.
Net at 1500px: chips total 602px inside a 650px track, 48px headroom, no overflow.

### Home chips
- `.home-index a` now matches `.section-nav .sec` exactly (height 32px, padding 0 11px,
  gap 8px, font-size 0.92rem, weight 500, radius 999px, transparent). Was one size up
  (1rem / 9px 16px). Comment added on both to keep the two in sync.
- `.home-index ul` margin-top 0 -> 20px so the chips clear the heading's rule.

### Test (real viewport resizes)
- 1500px: chip padding 0 11px, first chip 118x32, all heights 32, nav no overflow,
  48px headroom, search 180px inside the bar, no page overflow. PASS
- Home vs top chip: every computed property (height, padding, gap, font-size, weight,
  radius, background, border) IDENTICAL. PASS
- Gap below the heading rule: 20px. PASS
- 900px: labels hidden, chips 39x32 (height still 32), bar one row, no overflow. PASS
  Note: icon-only chips are now 39px wide rather than the previous 32px square, a
  direct consequence of the requested extra padding; height stays constant at 32px.

## 2026-08-03 (optical balance: even end gaps on the chips)

User: the gap from the chip edge to the icon should equal the gap from the last letter
to the right edge.

### Measurement first
Padding was already geometrically equal (11px both sides), so the imbalance was optical.
Measured the real INK bounds with `SVGGraphicsElement.getBBox()` (minus half the 1.7
stroke) instead of the 16x16 element box:
  right gap: constant 11.57px
  left gap:  12.34 - 14.07px, varying per icon
Cause: the glyph artwork does not reach the edge of its 24-unit viewBox, so each icon
carries 0.8-2.5px of slack that the label's last letter does not have.

### Fix
- `.section-nav .sec` and `.home-index a`: `padding: 0 11px` -> `0 11px 0 9.5px`
  (9.5 = 11 minus the ~1.5px mean ink slack). Kept in sync across both chip rules.
- Icon-only chips (<=1080px) reset to symmetric `padding: 0 9.5px`, since with no label
  to balance against the box should simply centre the glyph. Height stays 32px.
- Two outlier glyphs re-drawn so their slack matches the rest (the chips correct for a
  UNIFORM slack, so an outlier reads misaligned): the mortarboard now starts at x=3.1
  instead of x=2, and the asterisk was widened from x=4.6..19.4 to x=3.7..20.3.

### Result (left gap vs right gap, per chip)
  before: -0.77 to -2.50 (systematically left-heavy on every chip)
  after:  Academics 0.00, Career -0.40, Projects -0.40, Skills 0.00,
          Personal +0.60, About +0.40  -> max 0.60px, mean 0.30px, centred on zero
Residual is sub-pixel per-icon variance, not a systematic bias. No nav overflow; search
still 180px.

### Gotcha
The browser served a CACHED ES module after a full document reload, so the first
re-measure returned byte-identical numbers and looked like the edit had failed. Verified
by fetching `js/wiki/icons.js` directly (server had the new paths) and comparing against
the rendered `path d` (old). Re-measured by importing the module with a cache-busting
query and re-running decorateChips. The files on disk were correct throughout.

## 2026-08-03 (toolbar buttons as chips, chip-styled TOC, card collapse + mini rail)

User: match home/back/forward to the chip scale and style; give the TOC the same chips,
icons and colors; make every card collapse by clicking ANY part of it, showing only the
glyph and title when collapsed. Open question they asked to see built: how to keep the
card being read at the top instead of below a stack of collapsed cards - TOC only, or a
miniature horizontal icon menu.

### Toolbar buttons (index.html, wiki.css)
- `.tb-btn` 34x34 / 8px radius / solid --bg -> 32px tall, `0 9.5px`, 999px radius,
  transparent, same hover tint as a chip. Kept in sync with `.section-nav .sec`.
- Back/forward were the text glyphs (◀ ▶) and the home icon was a FILLED path, so
  neither matched the 1.7-stroke glyph language. All three replaced with stroke SVGs.

### TOC (view.js::buildToc, wiki.css)
- Entries now resolve their owning page via a new `data-page-id` stamped on each card
  and embed, so each row carries that page's own glyph and section color and renders as
  a small transparent pill that tints on hover.
- A TOC jump now expands the target card first, or it would land on a collapsed strip.

### Card collapse (view.js)
- NEW `makeCardCollapsible`: the whole card is the control, not just the title.
  `isPassthroughClick` lets real interactions through: anything inside a/button/input/
  textarea/select (notably the PDF pill) and any click that ends a text selection.
- Collapsed card shows only glyph + title (`.card-content` hidden, PDF pill hidden,
  tighter padding). Title also gets role/tabindex/aria-expanded and Enter/Space support.

### Mini rail (the answer to the open question)
- NEW `buildCardRail`: a sticky pill of miniature icon chips, one per card, mounted
  above the descendant tree and pinned under the toolbar. Clicking a chip FOCUSES that
  card (expands it, collapses the others, scrolls to it) so it sits at the top; clicking
  the active chip again reopens everything. Cards get `scroll-margin-top: 112px` to
  clear the toolbar plus the rail.
- Chose this over hiding collapsed cards entirely: the glyph+title strip is only 48px
  and keeps the page browsable, while the rail provides the "bring this one to the top"
  behaviour that was actually wanted.

### Test (DOM + screenshots, 1500px)
- 3 toolbar buttons, all 32px tall, all SVG, equal to the 32px section chip. PASS
- Rail present with 5 chips (academics) / 8 (projects); TOC 5 links, 5 with glyphs. PASS
- Click card body: collapses 485px -> 48px, content hidden, glyph + title still
  visible; click again re-expands. PASS
- Rail chip: target expanded, all 7 others collapsed, chip marked active; clicking the
  active chip reopens all. PASS
- Passthrough: clicking the PDF pill does NOT collapse; clicking with text selected does
  NOT collapse. PASS

### Follow-ups noticed (not changed)
- `interests-and-values`: the `hook` and the first body paragraph say nearly the same
  thing, so the card opens with a visible near-duplicate. Content fix, not layout.
- Skills bullets are themselves `Label: value` pairs; they could become fact grids too
  rather than columned bullets. Bigger content transform, left for a decision.
