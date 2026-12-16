// The top of a project's own page: picture, headline result, the course facts, and buttons.
// The write-up below it stays the project's markdown.
import { projects } from './projects-data.js';
import { buildContents } from './contents.js';
import { skillsUsedIn } from './skills-data.js';
import { node, buildActions, buildFigure, buildResult, buildSkillChips } from './project-parts.js';

const FACT = /^([A-Z][A-Za-z ]{1,24}):\s+(.+)$/;

/**
 * Write-ups open with one `Label: value` per line. Markdown joins those lines into a single
 * run-on paragraph, so read them back as facts. Null when any line is something else.
 * @param {string} text
 * @returns {{ label: string, value: string }[] | null}
 */
export function parseFacts(text) {
    const lines = text.split('\n').map(line => line.trim()).filter(Boolean);
    const facts = lines.map(line => FACT.exec(line));
    if (!facts.length || !facts.every(Boolean)) return null;
    return facts.map(([, label, value]) => ({ label, value }));
}

function takeFacts(article) {
    const first = article.querySelector(':scope > h1 + p');
    const facts = first && parseFacts(first.textContent);
    if (!facts) return [];
    first.remove();
    return facts;
}

/**
 * Adds the opening to a rendered project page.
 * @param {HTMLElement} article page whose first child is its h1
 * @param {string} id
 * @returns {boolean} whether the page is a project
 */
export function openProjectPage(article, id) {
    const project = projects.find(p => p.id === id);
    if (!project) return false;
    // one card in labeled sections: the project's name and question, the picture beside its
    // result, the course details, then the skills and links side by side
    const head = node('div', 'project-card-head');
    head.append(node('p', 'project-card-title', project.title), node('p', 'project-context', project.context));
    if (project.question) head.append(node('p', 'project-question', project.question));
    const glance = node('div', 'project-glance');
    glance.append(buildFigure(project, { eager: true }));
    const result = buildResult(project);
    if (result) glance.append(result);
    const opening = node('section', 'project-opening');
    opening.setAttribute('aria-label', 'At a glance');
    opening.append(head, glance);
    const facts = node('dl', 'project-facts');
    for (const { label, value } of takeFacts(article)) {
        const fact = node('div');
        fact.append(node('dt', '', label), node('dd', '', value));
        facts.append(fact);
    }
    if (facts.children.length) opening.append(box('Details', facts, 'details'));
    const row = node('div', 'project-box-row');
    row.append(box('Skills', buildSkillChips(skillsUsedIn(id)), 'skills'));
    const links = buildActions(project, { onOwnPage: true });
    if (links.children.length) row.append(box('Links', links, 'links'));
    opening.append(row);
    article.querySelector('h1').after(opening);
    return true;
}

function box(label, content, kind) {
    const group = node('div', 'project-box project-box-' + kind);
    group.append(node('p', 'project-box-label', label), content);
    return group;
}

let cleanup = () => {};
export function unmountProjectPage() { cleanup(); cleanup = () => {}; }

/**
 * Moves a page's write-up beside the same Contents column the section pages use, so the contents
 * list starts at the top. Project pages bring their summary card along; plain pages start after
 * the title.
 * @param {HTMLElement} article
 * @param {{ min?: number }} [options] fewest sections worth a contents list
 * @returns {boolean} whether the page got one
 */
export function addContents(article, { min = 2 } = {}) {
    unmountProjectPage();
    const headings = [...article.querySelectorAll(':scope > h2, :scope > .project-presentation')];
    const first = article.querySelector(':scope > .project-opening') || article.querySelector(':scope > h1')?.nextSibling;
    if (headings.length < min || !first) return false;
    const body = node('div', 'ed-list project-writeup');
    const parts = [];
    for (let part = first; part; part = part.nextSibling) parts.push(part);
    body.append(...parts);
    const entries = headings.map((target, i) => {
        target.id = 'part-' + i;
        return { note: 'Part ' + (i + 1), label: target.querySelector('h2')?.textContent || target.textContent, target };
    });
    const contents = buildContents({ entries });
    cleanup = contents.stop;
    const layout = node('div', 'ed-layout');
    layout.append(contents.nav, body);
    article.append(layout);
    return true;
}

/** Wide tables scroll inside their own box instead of stretching the page on a phone. */
export function boxTables(root) {
    for (const table of root.querySelectorAll('table')) {
        const box = node('div', 'table-scroll');
        box.tabIndex = 0;
        box.setAttribute('role', 'region');
        box.setAttribute('aria-label', 'Table');
        table.replaceWith(box);
        box.append(table);
    }
}
