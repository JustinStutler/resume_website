// Home overview 1.2.0: portrait header, dated background timeline, bio, selected
// projects and interests. Section navigation lives in the always-visible toolbar. Builds DOM nodes only (no innerHTML for
// copy), so data strings cannot inject markup.
import { profile, background, bio } from './home-data.js';
import { projects } from './projects-data.js';
import { sectionIcon } from './icons.js';

const node = (tag, cls, text) => {
    const element = document.createElement(tag);
    if (cls) element.className = cls;
    if (text) element.textContent = text;
    return element;
};

const LINK_ICONS = {
    github: '<path d="M9 19c-4.3 1.4-4.3-2.5-6-3m12 5v-3.5c0-1 .1-1.4-.5-2 2.8-.3 5.5-1.4 5.5-6a4.6 4.6 0 0 0-1.3-3.2 4.2 4.2 0 0 0-.1-3.2s-1.1-.3-3.5 1.3a12.3 12.3 0 0 0-6.2 0C6.5 2.8 5.4 3.1 5.4 3.1a4.2 4.2 0 0 0-.1 3.2A4.6 4.6 0 0 0 4 9.5c0 4.6 2.7 5.7 5.5 6-.6.6-.6 1.2-.5 2V21"/>',
    linkedin: '<rect x="3" y="3" width="18" height="18" rx="2.5"/><path d="M8 10.5V16.5M8 7.5v.01M12 16.5v-6M12 13a2.5 2.5 0 0 1 5 0v3.5"/>',
    email: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3.5 6 8.5 7 8.5-7"/>',
    resume: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6M8 13h8M8 17h6"/>'
};
const svg = paths => '<svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + paths + '</svg>';

// Supports only `[label](#/wiki/id)` and relative links, rendered as real anchors.
const LINK_PATTERN = /\[([^\]]+)\]\(([^)\s]+)\)/g;
function richText(tag, cls, text) {
    const element = node(tag, cls);
    let last = 0;
    for (const match of text.matchAll(LINK_PATTERN)) {
        element.append(text.slice(last, match.index));
        const a = node('a', null, match[1]);
        a.href = /^(#\/wiki\/|pdfs\/)/.test(match[2]) ? match[2] : '#';
        element.append(a);
        last = match.index + match[0].length;
    }
    element.append(text.slice(last));
    return element;
}

const COPIED_MS = 1800;

// Copies the address instead of opening a mail app. If the clipboard is unavailable
// (insecure context or a denied permission) the mailto link still opens as normal.
async function copyAddress(event, anchor, link) {
    if (!navigator.clipboard?.writeText) return;
    event.preventDefault();
    try {
        await navigator.clipboard.writeText(link.copy);
    } catch {
        location.href = link.href;
        return;
    }
    anchor.dataset.copied = '';
    anchor.title = 'Email copied: ' + link.copy;
    const status = anchor.closest('.home-intro')?.querySelector('.home-copy-status');
    if (status) status.textContent = 'Email address copied to clipboard';
    setTimeout(() => {
        delete anchor.dataset.copied;
        anchor.title = link.label;
        if (status) status.textContent = '';
    }, COPIED_MS);
}

function buildHeader() {
    const header = node('header', 'home-hero');
    const img = node('img', 'home-portrait');
    img.src = profile.portrait.src;
    img.alt = profile.portrait.alt;
    img.width = 180; img.height = 180;
    const intro = node('div', 'home-intro');
    const name = node('h1', 'home-name', profile.name);
    const links = node('ul', 'home-links');
    links.setAttribute('aria-label', 'Contact and links');
    for (const link of profile.links) {
        const li = node('li');
        const a = node('a');
        a.href = link.href;
        a.innerHTML = svg(LINK_ICONS[link.kind]);
        a.className = 'home-link-' + link.kind;
        a.setAttribute('aria-label', link.label);
        a.title = link.label;
        if (/^https?:|^pdfs\//.test(link.href)) { a.target = '_blank'; a.rel = 'noopener noreferrer'; }
        if (link.copy) a.addEventListener('click', event => copyAddress(event, a, link));
        li.append(a); links.append(li);
    }
    const status = node('p', 'home-copy-status');
    status.setAttribute('role', 'status');
    intro.append(name, node('p', 'home-tagline', profile.tagline), links, status);
    header.append(img, intro);
    return { header, name };
}

function buildThumb(entry) {
    const thumb = node('div', 'home-thumb');
    if (entry.photo) {
        const img = node('img');
        img.src = entry.photo.src; img.alt = ''; img.loading = 'lazy';
        if (entry.photo.fit === 'contain') thumb.classList.add('home-thumb-logo');
        img.addEventListener('error', () => { thumb.replaceChildren(); thumb.classList.add('home-thumb-empty'); }, { once: true });
        thumb.append(img);
    } else {
        thumb.classList.add('home-thumb-work');
        thumb.innerHTML = sectionIcon('career');
    }
    return thumb;
}

function buildTimeline() {
    const section = node('section', 'home-background');
    section.setAttribute('aria-label', 'Background');
    const list = node('ol', 'home-timeline');
    for (const entry of background) {
        const item = node('li', 'home-stop');
        item.dataset.kind = entry.kind;
        item.append(node('span', 'home-years', entry.years), buildThumb(entry), richText('p', 'home-stop-text', entry.text));
        list.append(item);
    }
    section.append(list);
    return section;
}

function buildBlock(titleText, content) {
    const section = node('section', 'home-block');
    section.append(node('h2', 'home-section-title', titleText), content);
    return section;
}

function buildProjectList() {
    const list = node('ul', 'home-projects');
    for (const project of projects) {
        const li = node('li');
        const a = node('a', null, project.title);
        a.href = '#/wiki/' + project.id;
        li.append(a, node('span', 'home-project-context', project.context));
        list.append(li);
    }
    const more = node('p', 'home-more');
    const all = node('a', null, 'All projects, grouped by area');
    all.href = '#/wiki/projects';
    more.append(all);
    const wrap = node('div');
    wrap.append(list, more);
    return wrap;
}

/**
 * @param {{ interests: string[] }} options
 * @returns {{ root: HTMLElement, title: HTMLElement }}
 */
export function buildHome({ interests }) {
    const root = node('div', 'home-overview');
    const { header, name } = buildHeader();
    root.append(header, buildTimeline(), buildBlock('Bio', node('p', 'home-bio', bio)), buildBlock('Selected projects', buildProjectList()));
    if (interests.length) {
        const list = node('ul', 'home-interests');
        interests.forEach(text => list.append(node('li', null, text)));
        root.append(buildBlock('Interests', list));
    }
    return { root, title: name };
}
