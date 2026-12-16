// Home overview 1.2.0: portrait header, dated background timeline, bio, selected
// projects and interests. Section navigation lives in the always-visible toolbar. Builds DOM nodes only (no innerHTML for
// copy), so data strings cannot inject markup.
import { profile, background, bio, featured } from './home-data.js';
import { projects } from './projects-data.js';
import { buildFigure, buildResult } from './project-parts.js';
import { bulbIcon, sectionIcon } from './icons.js';
import { buildLinkButton } from './link-button.js';
import { askAssistant, buildQuestions, exampleQuestions, openAssistant } from '../chat/questions.js';

const node = (tag, cls, text) => {
    const element = document.createElement(tag);
    if (cls) element.className = cls;
    if (text) element.textContent = text;
    return element;
};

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
    const text = anchor.querySelector('span');
    text.textContent = 'Copied';
    anchor.title = 'Email copied: ' + link.copy;
    const status = anchor.closest('.home-intro')?.querySelector('.home-copy-status');
    if (status) status.textContent = 'Email address copied to clipboard';
    setTimeout(() => {
        delete anchor.dataset.copied;
        text.textContent = link.text;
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
        const a = buildLinkButton(link);
        if (link.copy) a.addEventListener('click', event => copyAddress(event, a, link));
        li.append(a); links.append(li);
    }
    const status = node('p', 'home-copy-status');
    status.setAttribute('role', 'status');
    const role = node('p', 'home-role', profile.role);
    role.append(node('span', null, profile.place));
    intro.append(name, role, node('p', 'home-tagline', profile.tagline), links, status);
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
    const list = node('ol', 'home-timeline');
    for (const entry of background) {
        const item = node('li', 'home-stop');
        item.dataset.kind = entry.kind;
        // a range stacks its two years, so the column stays narrow
        const years = node('span', 'home-years');
        years.append(...entry.years.split(' - ').map(year => node('span', null, year)));
        item.append(years, buildThumb(entry), richText('p', 'home-stop-text', entry.text));
        list.append(item);
    }
    return list;
}

function buildBlock(titleText, content) {
    const section = node('section', 'home-block');
    section.append(node('h2', 'home-section-title', titleText), content);
    return section;
}

// Which Ask AI section the home page shows:
//   'button' - a short card whose Try it out button opens the chat at the bottom
//   'inline' - the earlier built-in question box with example questions (kept to revert to)
const ASK_STYLE = 'button';

function buildAskTitle() {
    const title = node('h2', 'home-ask-title');
    title.id = 'home-ask-title';
    title.innerHTML = bulbIcon(24);
    title.append('Ask AI about me');
    return title;
}

// A short pitch and one button that opens the bottom chat, ready to type.
function buildAskButton() {
    const section = node('section', 'home-ask home-ask-cta');
    const title = buildAskTitle();
    section.setAttribute('aria-labelledby', title.id);
    const text = node('div', 'home-ask-cta-text');
    text.append(title, node('p', 'home-ask-pitch', 'An AI assistant that has read this site answers questions about my projects, skills and experience.'));
    const button = node('button', 'home-ask-try');
    button.type = 'button';
    button.innerHTML = bulbIcon(18);
    button.append('Try it out');
    button.addEventListener('click', openAssistant);
    section.append(text, button);
    return section;
}

// The earlier version: a question box and one-click examples. Both open the chat and ask.
function buildAskInline() {
    const section = node('section', 'home-ask');
    const title = buildAskTitle();
    section.setAttribute('aria-labelledby', title.id);
    const form = node('form', 'home-ask-form');
    const input = node('input');
    input.type = 'text';
    input.placeholder = 'Type a question…';
    input.maxLength = 1000;
    input.autocomplete = 'off';
    input.setAttribute('aria-labelledby', title.id);
    const send = node('button', null, 'Ask');
    send.type = 'submit';
    form.append(input, send);
    form.addEventListener('submit', event => {
        event.preventDefault();
        const question = input.value.trim();
        if (!question) { input.focus(); return; }
        input.value = '';
        askAssistant(question);
    });
    section.append(title, form, node('p', 'home-ask-or', 'Or pick one'), buildQuestions(exampleQuestions.slice(0, 3)));
    return section;
}

function buildFeatured() {
    const wrap = node('div');
    const list = node('ul', 'home-featured');
    for (const project of featured.map(id => projects.find(p => p.id === id))) {
        const li = node('li');
        const a = node('a');
        a.href = '#/wiki/' + project.id;
        a.append(buildFigure(project), node('h3', null, project.title), buildResult(project));
        li.append(a);
        list.append(li);
    }
    const more = node('p', 'home-more');
    const all = node('a', null, 'See all ' + projects.length + ' projects');
    all.href = '#/wiki/projects';
    more.append(all);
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
    root.append(header, ASK_STYLE === 'inline' ? buildAskInline() : buildAskButton(), buildBlock('Projects', buildFeatured()), buildBlock('Background', buildTimeline()), buildBlock('Bio', node('p', 'home-bio', bio)));
    if (interests.length) {
        const list = node('ul', 'home-interests');
        interests.forEach(text => list.append(node('li', null, text)));
        root.append(buildBlock('Interests', list));
    }
    return { root, title: name };
}
