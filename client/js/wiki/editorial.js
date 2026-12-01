// Editorial pages 1.2.0: the home page's style for Career, Skills and About.
// Each child page becomes a full-opacity section (picture tile when one exists, serif heading, content)
// beside a sticky contents column. Markdown is tidied into the site's patterns:
// "Label: value" lists and short ### label/value runs become fact grids, short plain
// lists become dot-separated lines, image runs become a captioned gallery.
import { background } from './home-data.js';

export const EDITORIAL_PAGES = ['career', 'skills', 'about-this-website'];

const LABEL_MAX = 40;
const SHORT_ITEM_MAX = 32;
const SHORT_VALUE_MAX = 120;

const node = (tag, cls, text) => {
    const element = document.createElement(tag);
    if (cls) element.className = cls;
    if (text) element.textContent = text;
    return element;
};

// "Label: value" split on the first colon of a list item's own markup, only when the
// label is plain text (no tags) and short.
function splitLabel(li) {
    const html = li.innerHTML.trim();
    const at = html.indexOf(':');
    if (at < 1 || at > LABEL_MAX || html.slice(0, at).includes('<')) return null;
    return { label: html.slice(0, at).trim(), value: html.slice(at + 1).trim() };
}

function factGrid(pairs) {
    const dl = node('dl', 'ed-facts');
    for (const { label, value } of pairs) {
        const dt = node('dt'); dt.innerHTML = label;
        const dd = node('dd'); dd.innerHTML = value;
        dl.append(dt, dd);
    }
    return dl;
}

function tidyLists(root) {
    for (const ul of root.querySelectorAll('ul')) {
        const items = [...ul.children];
        const pairs = items.map(splitLabel);
        if (items.length && pairs.every(Boolean)) { ul.replaceWith(factGrid(pairs)); continue; }
        if (items.every(li => li.textContent.trim().length <= SHORT_ITEM_MAX)) ul.classList.add('ed-inline');
    }
    // Steps are a two-column grid (number, text): wrap each item's content so inline
    // markup such as `code` stays in the text column instead of becoming its own cell.
    root.querySelectorAll('ol').forEach(ol => {
        ol.classList.add('ed-steps');
        for (const li of ol.children) {
            const text = node('span');
            text.append(...li.childNodes);
            li.append(text);
        }
    });
}

// Consecutive `### Label` + one short paragraph pairs read as facts, not sub-headings.
function tidyLabelRuns(root) {
    const isPair = h => h?.tagName === 'H3' && h.nextElementSibling?.tagName === 'P'
        && h.nextElementSibling.textContent.trim().length <= SHORT_VALUE_MAX;
    for (const h3 of [...root.querySelectorAll('h3')]) {
        if (!root.contains(h3) || !isPair(h3) || isPair(h3.previousElementSibling?.previousElementSibling)) continue;
        const pairs = [];
        let cursor = h3;
        while (isPair(cursor)) {
            const p = cursor.nextElementSibling;
            pairs.push({ label: cursor.innerHTML, value: p.innerHTML });
            const next = p.nextElementSibling;
            cursor.remove(); p.remove();
            cursor = next;
        }
        const grid = factGrid(pairs);
        cursor ? cursor.before(grid) : root.append(grid);
    }
}

function tidyImages(root) {
    for (const p of root.querySelectorAll('p')) {
        const imgs = [...p.querySelectorAll('img')];
        if (!imgs.length || p.textContent.trim()) continue;
        const gallery = node('div', 'ed-gallery');
        for (const img of imgs) {
            const figure = node('figure');
            img.loading = 'lazy';
            figure.append(img, node('figcaption', null, img.alt));
            gallery.append(figure);
        }
        p.replaceWith(gallery);
    }
}

function tidy(html) {
    const root = node('div', 'ed-body');
    root.innerHTML = html;
    tidyLabelRuns(root);
    tidyLists(root);
    tidyImages(root);
    return root;
}

// On the Skills page the per-category "... Skills" suffix only repeats the page title.
const sectionTitle = (meta, sectionId) => sectionId === 'skills' ? meta.title.replace(/\s+Skills$/, '') : meta.title;

const entryOf = id => background.find(entry => entry.id === id);
const yearsOf = id => entryOf(id)?.years || '';

// Pictures come from the home timeline; pages without one get no tile at all.
function pictureTile(id) {
    const photo = entryOf(id)?.photo;
    if (!photo) return null;
    const tile = node('div', 'ed-tile');
    if (photo.fit === 'contain') tile.classList.add('ed-tile-logo');
    const img = node('img');
    img.src = photo.src; img.alt = photo.alt; img.loading = 'lazy';
    img.width = 64; img.height = 64;
    img.addEventListener('error', () => { tile.remove(); }, { once: true });
    tile.append(img);
    return tile;
}

function buildSection(meta, html, sectionId, index) {
    const section = node('section', 'ed-section');
    section.id = 'ed-' + meta.id;
    section.setAttribute('aria-labelledby', 'ed-title-' + meta.id);
    const tile = pictureTile(meta.id);
    if (!tile) section.classList.add('ed-section-plain');
    const copy = node('div', 'ed-copy');
    const title = node('h2', 'ed-title', sectionTitle(meta, sectionId));
    title.id = 'ed-title-' + meta.id;
    copy.append(title);
    const years = yearsOf(meta.id);
    if (years) copy.append(node('p', 'ed-meta', years));
    copy.append(tidy(html));
    section.dataset.index = String(index + 1).padStart(2, '0');
    section.append(...(tile ? [tile, copy] : [copy]));
    return section;
}

let cleanup = () => {};
export function unmountEditorial() { cleanup(); cleanup = () => {}; }

/**
 * @param {{ h1: HTMLElement, sectionId: string, introHtml: string,
 *           children: { meta: { id: string, title: string }, html: string }[] }} options
 * @returns {HTMLElement}
 */
export function buildEditorial({ h1, sectionId, introHtml, children }) {
    unmountEditorial();
    const root = node('div', 'ed-page');
    if (introHtml.trim()) {
        const intro = tidy(introHtml);
        intro.classList.add('ed-intro');
        root.append(intro);
    }
    const layout = node('div', 'ed-layout');
    const nav = node('nav', 'ed-nav');
    nav.setAttribute('aria-label', 'Contents');
    nav.append(node('p', '', 'Contents'));
    const list = node('div', 'ed-list');
    const sections = children.map(({ meta, html }, i) => buildSection(meta, html, sectionId, i));
    const buttons = sections.map((section, i) => {
        const button = node('button', '', sectionTitle(children[i].meta, sectionId));
        button.type = 'button';
        button.setAttribute('aria-controls', section.id);
        button.addEventListener('click', () => section.scrollIntoView({
            block: 'start', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth'
        }));
        nav.append(button);
        return button;
    });
    list.append(...sections);
    layout.append(nav, list);
    root.append(layout);

    const track = node('span', 'title-track');
    track.setAttribute('aria-hidden', 'true');
    h1.append(track);
    const controller = new AbortController();
    let frame = 0;
    const sync = () => {
        frame = 0;
        if (!root.isConnected || !sections.length) return;
        const offset = parseFloat(getComputedStyle(sections[0]).scrollMarginTop) + 30;
        let index = 0;
        sections.forEach((section, i) => { if (section.getBoundingClientRect().top <= offset) index = i; });
        if (window.scrollY + innerHeight >= document.documentElement.scrollHeight - 3) index = sections.length - 1;
        buttons.forEach((button, i) => i === index ? button.setAttribute('aria-current', 'location') : button.removeAttribute('aria-current'));
        track.textContent = sections[index].dataset.index + ' / ' + sectionTitle(children[index].meta, sectionId);
    };
    const schedule = () => { if (!frame) frame = requestAnimationFrame(sync); };
    window.addEventListener('scroll', schedule, { passive: true, signal: controller.signal });
    window.addEventListener('resize', schedule, { passive: true, signal: controller.signal });
    cleanup = () => { controller.abort(); cancelAnimationFrame(frame); };
    schedule();
    return root;
}
