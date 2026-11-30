# Portfolio design and editorial conventions

These choices were approved by the user on November 30, 2026, with release
`academics-1.3.1`. Use them as the starting point for future work. New user
instructions take precedence. Apply shared styling and writing conventions to
other pages when relevant; the education timeline is specific to Academics.

## Visual design

- Preserve the existing warm charcoal surfaces, light text, and restrained clay
  accent. Reuse the CSS variables in `client/css/wiki.css`.
- Keep the presentation minimal: subtle borders, generous spacing, clear
  hierarchy, and no unnecessary controls or decorative copy.
- Use the existing serif school headings with readable body text and compact
  labels. Organize short facts into labeled definition-list grids.
- Display education as a vertical timeline, newest first, with high school last.
- Use normal document scrolling only. Do not reintroduce horizontal carousels,
  internal scrolling panes, or Next/Previous controls.
- On desktop, use a sticky left column of school/timepoint shortcuts. Highlight
  the selected/current stop with the clay accent, track it during page scrolling,
  and provide a distinct, quieter hover highlight.
- On narrow screens, move the vertical contents list above the timeline. Keep
  text readable without horizontal overflow or extra scrollbars.
- Preserve keyboard focus indicators, reduced-motion support, and jump offsets
  that clear the sticky page heading.
- Use real school photos with accessible descriptions and linked photo/license
  credits. Keep the local assets and attribution record in `client/assets/schools/`.

## Card content and writing

- Put the academic information directly in each card. Do not add a "Full academic
  record" link or require expanding a disclosure to see the core content.
- Use full institution names, including "University," in headings and contents.
- Write concise, factual copy. Prefer clear labels such as Degree, Concentration,
  Dates, Honors, and Coursework over conversational commentary.
- Omit filler such as "attended briefly," "one semester," relocation stories,
  and repeated explanations of personal interest in a subject.
- Format year ranges with an ASCII hyphen and spaces: `2014 - 2018`. Show years
  only in attendance dates; do not restore seasonal terms or months for USF/UNG.
  A specific event date such as the GRE test date may remain precise.
- Separate the MHS pathways with a pipe: `Computer Science | Game Design & Animation`.
- Show honors as a labeled fact. Keep established names such as `Cum Laude` and
  `Honor Roll`; MHS reads `Graduated with Honors`.
- Label GPA scope accurately: institutional, overall, or USF coursework. Do not
  substitute one for another or fabricate missing values. Omit empty/N/A fields.
- Keep one concise undergraduate capstone sentence: "Built a full-stack web
  application with PHP and MySQL." Keep detailed graduate project listings on
  Projects rather than repeating them in the academic card.
- Retain graduate degree/certificate, focus, and GRE information inline.

## Confirmed education content

| Stop, newest first | Dates | Approved facts and display choices |
| --- | --- | --- |
| University of South Florida, Graduate | 2025 - 2026 | M.S. in Data Intelligence; Graduate Certificate in Artificial Intelligence. Omit "expected" and do not add an unsupported past-tense graduation claim. No graduate GPA is recorded. |
| University of South Florida, Undergraduate | 2022 - 2024 | Bachelor of Information Science; Web Development concentration; overall GPA 3.67; USF coursework GPA 3.85; Cum Laude; concise capstone sentence. |
| Kennesaw State University | 2019 - 2021 | Computer Science with Artificial Intelligence focus; institutional GPA 3.75; Honor Roll. |
| University of North Georgia | 2019 | General Education. Intentionally omit GPA from public academic copy and summaries. |
| Milton High School | 2014 - 2018 | Completed Computer Science and Game Design & Animation pathways; Graduated with Honors; 23 hours of AP credit. No high-school GPA is recorded. |

The user corrected Milton, Kennesaw State, and UNG attendance dates in this chat.
Older source documents contain different dates or only selected course terms.
Do not use those older records to undo the corrections. UNG GPA was deliberately
removed at the user's request; its presence in source history is not a reason to
restore it to the public page.

GPA evidence is in `Portfolio_Website_Vault/sources/courses.md`, corroborated where
available by the resume and personal-background sources. Preserve historical
private source documents. Update public wiki records and the generated index for
presentation changes.

## Projects presentation (November 30, 2026)

- Use the existing modest serif page heading and clay rule for Projects.
- Present all projects as spacious illustrated rows with consistent heading,
  description, summary, and footer zones. Keep normal scrolling and full opacity.
- Use the sentence-case label `Summary` throughout, with neutral result text.
- Keep skills at the bottom of each row. Use distinct book/document icons for
  `Project details` (wiki write-up) and `PDF report` (original document).
  Label proposals `PDF proposal`; omit PDF actions when no document exists.
- Use `Statistics` as the category name. Preserve the left image placement on
  desktop and allow an accessible stacked layout on narrow screens.
- Use actual report figures with source records. Do not present generated mockup
  charts as project evidence. Text panels can stand in when no image is available.
- The release is `projects-1.0.0`, with a selectable `projects-overview` module.
  The user approved this Projects layout as the baseline on November 30, 2026.

## Home presentation (November 30, 2026)

- Karpathy-inspired and background-led: round portrait, serif name, one-line
  tagline and circular icon links, then a dated Background timeline, newest first.
- Timeline entries are one or two first-person sentences linking to the wiki
  record. Schools reuse the Academics photos; roles use the career glyph tile.
  Keep GPA and detailed facts on Academics.
- Below the timeline: a third-person Bio, Selected projects drawn from
  `projects-data.js`, Interests from the home markdown, and the section index.
- The section toolbar is the home page's navigation and is visible from first
  load (home-overview 1.1.0). Do not add a second section index to the page.

## Career, Skills, Personal and About (November 30, 2026)

- Same style as Home: the Projects-style sticky Contents column and clay accent,
  with each child page as a full-opacity section (glyph tile, serif heading).
  No fading cards, carousel snapping, or click-to-fold on these pages.
- Present `Label: value` facts as definition grids, short plain lists as
  dot-separated lines, ordered lists as numbered steps, and photos as a captioned
  gallery. Career roles show the same years as the home timeline.
- Skills section titles omit the redundant "Skills" suffix.
- Release `pages-1.0.0` adds the selectable `editorial-pages` module.

## Release maintenance

- Keep timeline rendering, photo metadata/assets, styling, and update-selection
  infrastructure modular. Preserve stable feature IDs so saved choices work.
- The checkbox table at `client/updates.html` controls browser-local previews.
  Exported selections become shared defaults only when applied to
  `client/updates.json` and deployed.
- Keep all three currently approved features enabled by default. Future modules
  should be individually selectable when useful, with explicit dependencies.
- Bump release/module versions appropriately, retain earlier commits/tags, and
  document changes without rewriting historical implementation logs.
- Run appropriate existing checks. For content changes regenerate the index;
  check rendered text when useful. For layout/navigation changes verify desktop,
  narrow-screen behavior, shortcuts, current/hover states, and overflow.
- The site remains a vanilla HTML/CSS/JavaScript frontend with its existing
  Netlify/Render deployment setup. Do not migrate hosting or frameworks merely
  to implement a local design update.
