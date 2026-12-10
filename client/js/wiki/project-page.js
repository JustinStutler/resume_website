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
    const rows = [
        ...takeFacts(article).map(({ label, value }) => [label, document.createTextNode(value)]),
        ['Skills', buildSkillChips(skillsUsedIn(id))]
    ];
    const facts = node('dl', 'project-facts');
    for (const [label, value] of rows) {
        const dd = node('dd');
        dd.append(value);
        facts.append(node('dt', '', label), dd);
    }
    const copy = node('div', 'project-copy');
    if (project.question) copy.append(node('p', 'project-question', project.question));
    const result = buildResult(project);
    if (result) copy.append(result);
    copy.append(facts, buildActions(project, { onOwnPage: true }));
    const opening = node('section', 'project-opening');
    opening.setAttribute('aria-label', 'At a glance');
    opening.append(buildFigure(project, { eager: true }), copy);
    article.querySelector('h1').after(opening);
    return true;
}

let cleanup = () => {};
export function unmountProjectPage() { cleanup(); cleanup = () => {}; }

/** Moves the write-up beside the same Contents column the other pages use. */
export function addContents(article) {
    unmountProjectPage();
    const headings = [...article.querySelectorAll(':scope > h2, :scope > .project-presentation')];
    if (headings.length < 2) return;
    const body = node('div', 'ed-list project-writeup');
    const opening = article.querySelector(':scope > .project-opening');
    while (opening.nextSibling) body.append(opening.nextSibling);
    const entries = headings.map((target, i) => {
        target.id = 'part-' + i;
        return { note: 'Part ' + (i + 1), label: target.querySelector('h2')?.textContent || target.textContent, target };
    });
    const contents = buildContents({ entries });
    cleanup = contents.stop;
    const layout = node('div', 'ed-layout');
    layout.append(contents.nav, body);
    article.append(layout);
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
