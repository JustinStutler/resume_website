// js/wiki/view.js
// Renders a wiki page with its descendant content inline. Hubs render as collapsible
// section blocks and leaves as vertical cards; those cards form a vertical carousel
// (deck.js) where the card at the focus line comes forward and the rest recede. The
// HOME page is a curated landing: a short bio and a small index of the sections.
// Nothing here navigates away.

import { parseFrontmatter } from './frontmatter.js';
import { getPageMeta, getHomeId, allPages, sectionOf } from './wikiIndex.js';
import { rewriteLinks } from './links.js';
import { sectionIcon, pageIcon } from './icons.js';
import { mountDeck, unmountDeck, focusCard, activeCard, DECK_CHANGE } from './deck.js';
import { mountCollapse, unmountCollapse } from './collapse.js';
import { buildAcademics, unmountAcademics } from './academics.js';
import { buildProjects, unmountProjects } from './projects.js';
import { projects } from './projects-data.js';
import { buildHome } from './home.js';
import { buildEditorial, unmountEditorial, EDITORIAL_PAGES } from './editorial.js';
import { buildSkills } from './skills.js';
import { unmountWalkthrough } from './walkthrough.js';
import { buildAbout } from './about.js';
import { buildCareer } from './career.js';
import { openProjectPage, addContents, unmountProjectPage, boxTables } from './project-page.js';
import { enabledUpdates } from '../updates/selection.js';

export const SITE_NAME = 'Justin Stutler';
export const HOME_TITLE = 'Justin Stutler · AI Engineer';

const HOME_IMAGE = 'portraits/ice_cave.JPG';
// Sticky toolbar height plus breathing room; the deck treats this as the top edge.
const TOPBAR_OFFSET = 72;
const SECTION_IDS = ['academics', 'career', 'projects', 'skills', 'about-this-website'];

// Short labels for the home "Explore the wiki" index, kept identical to the top
// section-nav (index.html) so the two navigations read the same.
const SECTION_NAV_LABEL = {
    academics: 'Academics', career: 'Career', projects: 'Projects',
    skills: 'Skills', 'about-this-website': 'About'
};

// Section → accent color name. A page's dominant color is its section color; each card
// gets an ANALOGOUS variation of it (see below) so the parts of a page are distinct but
// still flow together. The full multi-color spread lives only at the top level (section
// nav + home index). `pageColorName` here also drives the colored page-title underline.
const SECTION_COLOR = {
    academics: 'red', career: 'orange', projects: 'yellow',
    skills: 'green', 'about-this-website': 'purple'
};

// Per-card offset around the page's dominant color, cycled by card position. The CSS
// derives each card's --sc from --section-color: the RED theme applies --dl (lightness,
// so cards stay monochromatic red); the RAINBOW theme applies --dh (hue, so cards fan
// into analogous neighbours). Both are stamped on every card so a live theme switch
// re-derives. Kept inside an analogous +/-30deg band so the page still coheres.
const CARD_HUE_OFFSETS = ['0', '24', '-18', '14', '-30', '30'];
const CARD_LIGHT_OFFSETS = ['0', '9', '-8', '16', '-12', '5'];
let _cardIdx = 0;

// Preview image + PDF per project leaf.
const MEDIA_MAP = {
    'deep-learning-capstone': { img: 'Song-Genre-Project.png', pdf: 'Song-Genre-Project.pdf' },
    'transformer-rl-agent': { img: 'Connect-4-Proposal.png', pdf: 'Connect-4-Proposal.pdf' },
    'house-prices': { img: 'House-Prices---Advanced-Regression-Techniques.png', pdf: 'House-Prices---Advanced-Regression-Techniques.pdf' },
    'facial-recognition': { img: 'Facial-Recognition.png', pdf: 'Facial-Recognition.pdf' },
    'robot-localization': { img: 'Robot-Localization-with-Particle-Filtering.png', pdf: 'Robot-Localization-with-Particle-Filtering.pdf' },
    'uninformed-informed-search': { img: 'Uninformed-and-Informed-Search.png', pdf: 'Uninformed-and-Informed-Search.pdf' }
};

const bodyCache = new Map(); // path -> raw body markdown

let articleEl = null;
let renderToken = 0;

export function initView(el) {
    articleEl = el;
}

function el(tag, className, html) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (html != null) node.innerHTML = html;
    return node;
}

function escapeHtml(s) {
    return String(s).replace(/[&<>"]/g, c => (
        { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]
    ));
}

function mdToHtml(body) {
    return (typeof marked !== 'undefined' && marked.parse)
        ? marked.parse(body)
        : body.replace(/\n/g, '<br>');
}

function stripLeadingH1(html) {
    return html.replace(/^\s*<h1[^>]*>[\s\S]*?<\/h1>/i, '');
}

async function fetchBody(meta) {
    if (bodyCache.has(meta.path)) return bodyCache.get(meta.path);
    const res = await fetch(meta.path + '?v=' + Date.now());
    if (!res.ok) throw new Error('HTTP ' + res.status);
    const { body } = parseFrontmatter(await res.text());
    bodyCache.set(meta.path, body);
    return body;
}

// Children of `id`, ordered by the parent's curated `related` list.
function orderedChildren(id) {
    const meta = getPageMeta(id);
    const kids = allPages().filter(p => p.parent === id);
    const order = (meta && meta.related) || [];
    return kids
        .map((k, i) => ({ k, i }))
        .sort((a, b) => {
            const ra = order.indexOf(a.k.id), rb = order.indexOf(b.k.id);
            return (ra < 0 ? 1e6 + a.i : ra) - (rb < 0 ? 1e6 + b.i : rb);
        })
        .map(x => x.k);
}

function collectDescendants(id, out) {
    for (const child of orderedChildren(id)) {
        out.push(child);
        collectDescendants(child.id, out);
    }
    return out;
}

function sectionColorOf(id) {
    return sectionOf(id, SECTION_IDS);
}

// Red is a scarce accent, so only the page's main title carries a colored underline
// (its own section color, matching the article's left stripe). Every other header
// underline and real <hr> stays neutral via its faint CSS fallback. The title is also
// rendered VERY thick. Color is written as `var(--<name>)` (not a literal hex) via an
// inline --rule-c property, so it wins the cascade without !important and re-resolves
// live on a theme switch. Home has no single section color, so its title keeps the
// neutral white rule the home selectors give it.
function colorizeRules(root, pageColorName) {
    const h1 = root.querySelector('.article-body > h1') || root.querySelector('h1');
    if (!h1) return;
    h1.dataset.ruleWeight = 'thick';
    if (pageColorName) h1.style.setProperty('--rule-c', `var(--${pageColorName})`);
}

// The title pins under the toolbar, so anything scrolled to has to clear BOTH. The card
// snap offset and the contents nav are written against --title-h; nothing was setting it,
// so every jump landed a card's header behind the title. Measured off the rendered h1
// rather than hardcoded, because the title wraps to two lines on a narrow viewport.
let titleEl = null;

function syncTitleHeight() {
    if (!titleEl || !titleEl.isConnected) return;
    const h = Math.round(titleEl.getBoundingClientRect().height);
    document.documentElement.style.setProperty('--title-h', h + 'px');
}

// Measuring once, synchronously after the render, is not enough on a cold load: the title
// is read before its webfont has swapped in, and on the first page of a session it came
// back 222px against a settled 66px. That value sets the card snap offset AND the panel
// height every card is sized to, so a bad first reading distorts the whole carousel until
// something resizes the window. Re-measure once the layout has actually settled.
function scheduleTitleSync() {
    syncTitleHeight();
    requestAnimationFrame(syncTitleHeight);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(syncTitleHeight);
}

window.addEventListener('resize', syncTitleHeight, { passive: true });

// The sticky title also names the card the carousel is on, the way the reference site's
// pinned label reads `//SERVICES / 01 / AI Training`. It is the single strongest cue that
// the column is a sequence and not a document.
//
// Hidden from the accessibility tree on purpose: it is a visual position, not part of the
// page's name, and a title that renamed itself on every scroll would be noise to read.
function mountTitleTracker(h1, cards) {
    const track = el('span', 'title-track');
    track.setAttribute('aria-hidden', 'true');
    h1.appendChild(track);

    const paint = card => {
        const i = cards.indexOf(card);
        if (i < 0) { track.textContent = ''; return; }
        const meta = card.dataset.pageId ? getPageMeta(card.dataset.pageId) : null;
        const name = meta ? (meta.short_title || meta.title) : '';
        track.textContent = String(i + 1).padStart(2, '0') + (name ? ' / ' + name : '');
    };

    // Rebuilt per page, so the listener retires itself once its own title is off the
    // document instead of accumulating one dead handler per navigation.
    const onDeck = e => {
        if (!track.isConnected) {
            document.removeEventListener(DECK_CHANGE, onDeck);
            return;
        }
        paint(e.detail.card);
    };
    document.addEventListener(DECK_CHANGE, onDeck);
    paint(activeCard());
}

function slugify(s) {
    return String(s).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
}

// Build a sticky contents nav from a page's top-level section headers (the page's own
// ## headings, each embedded hub's title, and any direct leaf card). Stamps a unique
// id on each header and returns the <nav>, or null when there are too few to bother.
// Links scroll in-page only (preventDefault keeps them off the hash router).
function buildToc(bodyRoot) {
    const sel = ':scope > h2, :scope > .embedded-content > .wiki-embed > .embed-title, '
        + ':scope > .embedded-content > .wiki-card > .card-head > .card-title';
    const heads = Array.from(bodyRoot.querySelectorAll(sel));
    if (heads.length < 2) return null;

    const nav = el('nav', 'wiki-toc');
    nav.setAttribute('aria-label', 'Contents');
    nav.appendChild(el('div', 'toc-title', 'Contents'));
    const ul = el('ul');
    const seen = new Set();
    const entries = [];

    for (const h of heads) {
        // The label span, when there is one: a card title also holds a glyph and a
        // pipe divider, neither of which belongs in the contents entry.
        const labelEl = h.querySelector('.chip-label');
        const full = (labelEl || h).textContent.trim();
        if (!full) continue;
        // Contents entries are chips in a narrow gutter, so a page may declare a terse
        // `short_title` for them; the full title still heads the card itself.
        const owner = h.closest('[data-page-id]');
        const pid = owner && owner.dataset.pageId;
        const ownMeta = pid ? getPageMeta(pid) : null;
        const isPageTitle = labelEl && ownMeta && ownMeta.title.trim() === full;
        const text = (isPageTitle && ownMeta.short_title) ? ownMeta.short_title : full;
        let hid = 'sec-' + (slugify(text) || 'section');
        for (let n = 2; seen.has(hid); n++) hid = 'sec-' + (slugify(text) || 'section') + '-' + n;
        seen.add(hid);
        h.id = hid;

        // Entries that correspond to a wiki page carry that page's own glyph and
        // section color, so the contents list reads in the same language as the page.
        const li = el('li');
        if (h.classList.contains('card-title')) li.className = 'toc-sub';
        const icon = pid ? pageIcon(pid, sectionColorOf(pid), 15) : '';
        const a = el('a', null, icon + '<span class="chip-label">' + escapeHtml(text) + '</span>');
        if (pid) a.dataset.sectionColor = sectionColorOf(pid) || '';
        a.href = '#';
        a.addEventListener('click', e => {
            e.preventDefault();
            const target = document.getElementById(hid);
            if (!target) return;
            // Route through the carousel so the card it lands on is also the focused one.
            const card = target.closest('.wiki-card');
            if (card && focusCard(card)) return;
            target.scrollIntoView({ behavior: 'smooth', block: 'start' });
        });
        li.appendChild(a);
        ul.appendChild(li);
        const card = h.closest('.wiki-card');
        if (card) entries.push({ a, card });
    }
    nav.appendChild(ul);
    markActive(nav, entries, activeCard());

    // The nav is rebuilt per page, so the listener retires itself once its own nav is
    // off the document rather than accumulating one dead handler per navigation.
    const onDeck = e => {
        if (!nav.isConnected) {
            document.removeEventListener(DECK_CHANGE, onDeck);
            return;
        }
        markActive(nav, entries, e.detail.card);
    };
    document.addEventListener(DECK_CHANGE, onDeck);
    return nav;
}

// Underline the contents entry whose card the carousel is currently focused on.
function markActive(nav, entries, card) {
    for (const entry of entries) entry.a.classList.toggle('toc-active', entry.card === card);
}

// Make `titleEl` a click-to-collapse control for `bodyEl`.
function makeCollapsible(titleEl, bodyEl) {
    titleEl.classList.add('collapse-toggle');
    bodyEl.classList.add('collapsible-body');
    titleEl.addEventListener('click', () => {
        titleEl.classList.toggle('collapsed');
        bodyEl.classList.toggle('collapsed');
    });
}

// Turn each top-level <h2> inside `container` into a collapsible sub-section.
function makeBodyHeadersCollapsible(container) {
    if (!container) return;
    for (const h of Array.from(container.querySelectorAll(':scope > h2'))) {
        const wrap = el('div', 'collapsible-body');
        let next = h.nextSibling;
        while (next && !(next.nodeType === 1 && /^H[12]$/.test(next.tagName))) {
            const cur = next;
            next = next.nextSibling;
            wrap.appendChild(cur);
        }
        h.parentNode.insertBefore(wrap, h.nextSibling);
        h.classList.add('collapse-toggle');
        h.addEventListener('click', () => {
            h.classList.toggle('collapsed');
            wrap.classList.toggle('collapsed');
        });
    }
}


function buildInfobox(meta) {
    const box = el('aside', 'wiki-infobox');
    const img = el('img');
    img.src = HOME_IMAGE;
    img.alt = meta.title;
    img.loading = 'lazy';
    box.appendChild(img);
    return box;
}

function pdfButton(meta) {
    const media = MEDIA_MAP[meta.id];
    if (!media || !media.pdf) return null;
    // 16px / 1.7 stroke: the chip glyph spec, so the pill reads as one of the nav chips.
    const paperIcon = '<svg class="btn-pdf-icon" viewBox="0 0 24 24" width="16" height="16" ' +
        'fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" ' +
        'stroke-linejoin="round" aria-hidden="true">' +
        '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path>' +
        '<polyline points="14 2 14 8 20 8"></polyline>' +
        '<line x1="8" y1="13" x2="16" y2="13"></line>' +
        '<line x1="8" y1="17" x2="16" y2="17"></line></svg>';
    const a = el('a', 'btn-pdf', paperIcon + '<span>View PDF</span>');
    a.setAttribute('href', 'pdfs/' + media.pdf);
    a.target = '_blank';
    a.rel = 'noopener noreferrer';
    return a;
}

export function buildPresentation(id) {
    const video = projects.find(project => project.id === id)?.video;
    if (!video?.final) return null;
    const section = el('section', 'project-presentation');
    section.setAttribute('aria-label', 'Presentation');
    const heading = el('h2'); heading.textContent = 'Presentation';
    const figure = el('figure');
    const player = el('video');
    player.setAttribute('controls', '');
    player.setAttribute('preload', 'none');
    player.setAttribute('playsinline', '');
    player.setAttribute('poster', 'videos/' + video.poster);
    player.setAttribute('src', 'videos/' + video.final);
    const caption = el('figcaption'); caption.textContent = 'Final presentation · ' + video.length;
    figure.append(player, caption);
    section.append(heading, figure);
    if (video.proposal) {
        const link = el('a');
        link.textContent = 'Watch the project proposal (' + video.proposalLength + ')';
        link.href = 'videos/' + video.proposal;
        link.target = '_blank'; link.rel = 'noopener noreferrer';
        link.setAttribute('aria-label', link.textContent + ' (opens in a new tab)');
        section.appendChild(link);
    }
    return section;
}

function projectImage(meta) {
    const media = MEDIA_MAP[meta.id];
    if (!media || !media.img) return null;
    const wrap = el('div', 'project-media');
    wrap.innerHTML = `<img src="pngs/${media.img}" alt="${escapeHtml(meta.title)} preview" loading="lazy" />`;
    return wrap;
}

// Pages open with a run of short `### Label` + value pairs (Program/GPA/Dates, Role).
// Those are labelled facts, not prose, so they are hoisted out of the flow into a
// horizontal grid that reads across in columns instead of down. Only the LEADING run
// is taken, and only short values, so narrative `###` sub-headings are left alone.
const FACT_MAX_LEN = 120;

function extractFacts(bodyEl) {
    const facts = [];
    while (bodyEl.firstElementChild) {
        const h = bodyEl.firstElementChild;
        const val = h.nextElementSibling;
        if (h.tagName !== 'H3' || !val || val.tagName !== 'P') break;
        if (val.textContent.trim().length > FACT_MAX_LEN) break;
        facts.push({ label: h.textContent.trim(), value: val.innerHTML });
        h.remove();
        val.remove();
    }
    if (facts.length === 0) return null;

    const dl = el('dl', 'card-facts');
    for (const f of facts) {
        const cell = el('div', 'fact');
        cell.appendChild(el('dt', null, escapeHtml(f.label)));
        cell.appendChild(el('dd', null, f.value));
        dl.appendChild(cell);
    }
    return dl;
}

// Long lists of short items (skill lists, coursework) read better across two columns
// than as one tall stack. Prose-length bullets are left alone: wrapping them into
// columns would hurt, not help.
const LIST_COLS_MIN_ITEMS = 6;
const LIST_ITEM_MAX_LEN = 130; // one item must not be a paragraph in disguise

function columnizeLists(bodyEl) {
    for (const ul of bodyEl.querySelectorAll('ul, ol')) {
        const items = Array.from(ul.children);
        if (items.length < LIST_COLS_MIN_ITEMS) continue;
        if (items.some(li => li.textContent.trim().length > LIST_ITEM_MAX_LEN)) continue;
        if (ul.querySelector('ul, ol, img, pre')) continue; // nested/rich items do not column well
        ul.classList.add('cols');
    }
}

// An eyebrow exists to tell one card apart from the next, so when every card on a page
// would carry the SAME kind (academics is five lots of "education", projects eight lots
// of "projects") the label distinguishes nothing and is only noise. Drop the whole set in
// that case and let the ordinal carry the sequence on its own. Pages with a genuine mix
// (skills: ai / data science / software engineering) keep theirs.
function pruneUniformEyebrows(container) {
    const eyebrows = Array.from(container.querySelectorAll('.card-eyebrow'));
    if (eyebrows.length < 2) return;
    const kinds = new Set(eyebrows.map(e => e.textContent));
    if (kinds.size > 1) return;
    for (const e of eyebrows) e.remove();
}

// `//education`. A hyphenated tag is spaced out rather than left as a slug, and the casing
// is CSS's job so the text stays readable if the styles never load. Null when the page has
// no tag, so the header never carries an empty row; the whole set can also be pruned later.
function buildEyebrow(meta) {
    const kind = (meta.tags && meta.tags[0]) || '';
    if (!kind) return null;
    const eyebrow = el('div', 'card-eyebrow', '//' + escapeHtml(kind.replace(/-/g, ' ')));
    eyebrow.setAttribute('aria-hidden', 'true');
    return eyebrow;
}

// A leaf page → vertical card. Header = kicker (kind + ordinal), glyph + title
// (collapse) + PDF button. Body = hook line, fact grid, preview image, then the markdown.
function buildCard(meta) {
    const raw = bodyCache.get(meta.path);
    const card = el('article', 'wiki-card');
    card.dataset.pageId = meta.id;
    const ord = _cardIdx++;
    const i = ord % CARD_HUE_OFFSETS.length;
    card.style.setProperty('--dh', CARD_HUE_OFFSETS[i]);
    card.style.setProperty('--dl', CARD_LIGHT_OFFSETS[i]);

    const head = el('div', 'card-head');
    // Eyebrow: the card's kind in mono on its own line above the name, from the page's
    // first tag, which is already the broad category ("education", "work"). Decorative,
    // so it is hidden from the accessibility tree: it repeats the section. It may be
    // pruned away entirely when every card on the page carries the same kind.
    const eyebrow = buildEyebrow(meta);
    if (eyebrow) head.appendChild(eyebrow);
    // Glyph, pipe, title: the divider makes the mark and the name read as two separate
    // pieces of the header rather than one run-on label.
    const title = el('h3', 'card-title',
        pageIcon(meta.id, sectionColorOf(meta.id))
        + '<span class="card-pipe" aria-hidden="true">|</span>'
        + '<span class="chip-label">' + escapeHtml(meta.title) + '</span>');
    // The whole card folds on click (collapse.js), so the title is the keyboard handle for
    // that one control rather than a second toggle of its own: the synthesized click just
    // bubbles up to the card's own handler. It is deliberately NOT `.collapse-toggle`,
    // which collapse.js treats as an interactive child to be left alone.
    title.setAttribute('role', 'button');
    title.setAttribute('tabindex', '0');
    title.addEventListener('keydown', e => {
        if (e.key !== 'Enter' && e.key !== ' ') return;
        e.preventDefault();
        title.click();
    });
    head.appendChild(title);
    const pdf = pdfButton(meta);
    if (pdf) head.appendChild(pdf);
    // The ordinal closes the title's own line, right-aligned: it is what turns a stack of
    // cards into a numbered sequence the reader can feel their position in, and sitting on
    // the name's line it stays with the name when the card is folded. Decorative for the
    // same reason as the eyebrow: a visual position, not part of the card's name.
    const num = el('span', 'card-num', String(ord + 1).padStart(2, '0'));
    num.setAttribute('aria-hidden', 'true');
    head.appendChild(num);
    card.appendChild(head);

    const body = el('div', 'card-content');
    const hook = meta.hook || meta.summary;
    if (hook) body.appendChild(el('p', 'card-summary', escapeHtml(hook)));

    if (raw != null) {
        const cb = el('div', 'card-body', stripLeadingH1(mdToHtml(raw)));
        // Facts ride above the media/prose so the card leads with its key details.
        const facts = extractFacts(cb);
        if (facts) body.appendChild(facts);
        columnizeLists(cb);
        const img = projectImage(meta);
        if (img) body.appendChild(img);
        body.appendChild(cb);
        card.appendChild(body);
        makeBodyHeadersCollapsible(cb);
    } else {
        const img = projectImage(meta);
        if (img) body.appendChild(img);
        body.appendChild(el('p', 'wiki-page-error', `Could not load "${escapeHtml(meta.title)}".`));
        card.appendChild(body);
    }
    return card;
}

// A hub page (has children) → collapsible section block: colored heading, its own
// intro, then every child rendered in full.
function buildSection(meta, depth) {
    const raw = bodyCache.get(meta.path);
    const sec = el('section', 'wiki-embed');
    sec.dataset.pageId = meta.id;
    sec.dataset.sectionColor = sectionColorOf(meta.id) || '';

    const title = el('h2', 'embed-title',
        pageIcon(meta.id, sectionColorOf(meta.id), 19) + '<span class="chip-label">' + escapeHtml(meta.title) + '</span>');
    sec.appendChild(title);

    const body = el('div', null);
    if (raw != null) {
        const intro = stripLeadingH1(mdToHtml(raw)).trim();
        if (intro) body.appendChild(el('div', 'embed-intro', intro));
    }
    const kids = el('div', 'embed-children');
    for (const child of orderedChildren(meta.id)) kids.appendChild(buildDescendant(child, depth + 1));
    body.appendChild(kids);

    sec.appendChild(body);
    makeCollapsible(title, body);
    return sec;
}

function buildDescendant(meta, depth) {
    return orderedChildren(meta.id).length > 0
        ? buildSection(meta, depth)
        : buildCard(meta);
}

// Small in-content index of the sections not shown in full on the home page.
function buildHomeIndex(restIds) {
    const box = el('section', 'home-index');
    box.appendChild(el('h2', null, 'Explore the wiki'));
    const ul = el('ul');
    for (const sid of restIds) {
        const m = getPageMeta(sid);
        if (!m) continue;
        const li = el('li');
        li.dataset.sectionColor = sectionColorOf(sid) || '';
        const label = escapeHtml(SECTION_NAV_LABEL[sid] || m.title);
        const a = el('a', null, sectionIcon(sid) + '<span class="chip-label">' + label + '</span>');
        a.setAttribute('href', '#/wiki/' + sid);
        li.appendChild(a);
        ul.appendChild(li);
    }
    box.appendChild(ul);
    return box;
}

// Stops whatever the page being replaced left running.
function unmountPage() {
    unmountAcademics();
    unmountProjects();
    unmountEditorial();
    unmountWalkthrough();
    unmountProjectPage();
}

function renderMessage(id, message) {
    unmountPage();
    articleEl.innerHTML = '';
    articleEl.appendChild(el('h1', null, 'Page not found'));
    articleEl.appendChild(el('p', 'wiki-page-error', message));
    const home = el('p', null, '');
    const link = el('a', null, '← Back to the main page');
    link.setAttribute('href', '#/wiki/' + getHomeId());
    home.appendChild(link);
    articleEl.appendChild(home);
    document.title = 'Not found · ' + SITE_NAME;
}

export async function renderPage(id) {
    if (!articleEl) return;
    const myToken = ++renderToken;
    const meta = getPageMeta(id);
    if (!meta) {
        renderMessage(id, `There is no wiki page with the id "${id}".`);
        return;
    }

    const isHome = id === getHomeId();
    const features = await enabledUpdates();
    if (myToken !== renderToken) return;
    const isTimeline = id === 'academics' && features['academics-timeline'];
    const isProjects = id === 'projects' && features['projects-overview'];
    const isHomeOverview = isHome && features['home-overview'];
    const isSkills = id === 'skills' && features['editorial-pages'] && features['skills-explorer'];
    const isEditorial = !isSkills && EDITORIAL_PAGES.includes(id) && features['editorial-pages'];
    // Home is just the bio + a colored section index (no expanded content). Other
    // pages embed their full descendant tree inline.
    const embedRoots = isHome ? [] : orderedChildren(id);

    // Prefetch this page + everything we will render, in parallel.
    const toLoad = [meta];
    for (const r of embedRoots) { toLoad.push(r); collectDescendants(r.id, toLoad); }
    await Promise.all(toLoad.map(m => fetchBody(m).catch(() => null)));

    if (myToken !== renderToken) return;

    if (!bodyCache.get(meta.path)) {
        renderMessage(id, `Could not load "${meta.title}". If you opened the file directly, serve the site over http instead of file://.`);
        return;
    }

    articleEl.dataset.section = sectionColorOf(id) || (isHome ? 'home' : '');

    // Dominant page color drives the title underline; cards derive analogous variations
    // of it in CSS (from --section-color), cycled by this per-render card counter.
    const pageColorName = SECTION_COLOR[sectionColorOf(id)] || null;
    _cardIdx = 0;

    const article = el('div', 'article-body', mdToHtml(bodyCache.get(meta.path)));
    unmountPage();
    let startPage = () => {};
    let isProjectPage = false;
    let deckCards = [];

    let h1 = article.querySelector('h1');
    if (!h1) {
        h1 = el('h1', null, escapeHtml(meta.title));
        article.insertBefore(h1, article.firstChild);
    }
    // The page's own glyph leads its title, matching how each card is labelled.
    const h1Icon = pageIcon(id, sectionColorOf(id), 26);
    if (h1Icon && !h1.querySelector('.chip-icon')) h1.insertAdjacentHTML('afterbegin', h1Icon);

    if (isHomeOverview) {
        // Interests stay authored in the home markdown; the rest comes from home-data.js.
        const interests = Array.from(article.querySelectorAll('li'), li => li.textContent.trim()).filter(Boolean);
        const home = buildHome({ interests });
        article.replaceChildren(home.root);
        h1 = home.title;
    } else if (isHome) {
        article.insertBefore(buildInfobox(meta), h1.nextSibling);
        // Colored index of every section, no expanded content.
        article.appendChild(buildHomeIndex(SECTION_IDS));
    } else if (isSkills) {
        const { controls, sections, start } = buildSkills();
        article.appendChild(buildEditorial({ h1, sectionId: id, introHtml: '', controls, children: sections }));
        startPage = start;
    } else if (isEditorial) {
        // The hub's own prose becomes the page intro; each child page is a section.
        const intro = el('div');
        while (h1.nextSibling) intro.appendChild(h1.nextSibling);
        const custom = id === 'career' ? buildCareer()
            : id === 'about-this-website' && features['question-walkthrough'] ? buildAbout() : null;
        // the about page's diagrams explain it on their own, so its wiki intro is left off here
        article.appendChild(buildEditorial({ h1, sectionId: sectionColorOf(id), introHtml: custom && id === 'about-this-website' ? '' : intro.innerHTML,
            children: custom || embedRoots.map(m => ({ meta: m, html: stripLeadingH1(mdToHtml(bodyCache.get(m.path) || '')) })) }));
    } else if (isProjects) {
        h1.textContent = 'Projects';
        h1.insertAdjacentHTML('afterbegin', h1Icon);
        article.appendChild(buildProjects(h1));
    } else if (isTimeline) {
        article.appendChild(buildAcademics({ features, getMeta: getPageMeta,
            getHtml: m => mdToHtml(bodyCache.get(m.path) || '') }));
    } else {
        // A project opens with its result, facts and links. Anything else reached directly
        // shows its preview media inline.
        isProjectPage = features['projects-overview'] && openProjectPage(article, id);
        const img = projectImage(meta);
        if (!isProjectPage && img && orderedChildren(id).length === 0) article.insertBefore(img, h1.nextSibling);
        const presentation = buildPresentation(id);
        if (presentation) article.insertBefore(presentation, article.querySelector(':scope > h2, :scope > h3'));
        // Make the page's own ## sections collapsible (before appending any embeds).
        if (isProjectPage) addContents(article);
        else makeBodyHeadersCollapsible(article);
        // Full descendant tree. Its cards become a vertical carousel: each one snaps
        // under the toolbar as it comes up. The document ends with the last card, so
        // there is nothing below it to scroll into.
        if (embedRoots.length > 0) {
            const container = el('div', 'embedded-content');
            for (const r of embedRoots) container.appendChild(buildDescendant(r, 1));
            article.appendChild(container);
            deckCards = Array.from(container.querySelectorAll('.wiki-card'));
            pruneUniformEyebrows(container);
        }
    }

    unmountDeck();
    unmountCollapse();
    articleEl.innerHTML = '';
    articleEl.appendChild(article);
    rewriteLinks(articleEl);
    boxTables(articleEl);
    if (!isHomeOverview) colorizeRules(articleEl, pageColorName);

    titleEl = h1;
    scheduleTitleSync();

    // Collapse first: it owns the card's click surface and its aria wiring, and the deck
    // reads card geometry, which folding changes.
    if (deckCards.length > 0) {
        mountCollapse(deckCards);
        mountDeck(deckCards, TOPBAR_OFFSET);
        mountTitleTracker(h1, deckCards);
    }
    if (!isHome && !isTimeline && !isProjects && !isEditorial && !isSkills && !isProjectPage) {
        const toc = buildToc(article);
        if (toc) articleEl.appendChild(toc);
    }

    document.title = isHome ? HOME_TITLE : meta.title + ' · ' + SITE_NAME;
    window.scrollTo({ top: 0, behavior: 'auto' });
    startPage();
}
