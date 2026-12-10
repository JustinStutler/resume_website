// How This Website Works: the moving diagram, the ideas behind it, and what it runs on.
import { ideas, parts, more } from './about-data.js';
import { buildWalkthrough } from './walkthrough.js';
import { walkIcon } from './walk-diagram.js';
import { node } from './project-parts.js';

const colored = (tag, cls, color) => {
    const element = node(tag, cls);
    element.style.setProperty('--node', 'var(--' + color + ')');
    return element;
};

function buildIdeas() {
    const grid = node('div', 'about-ideas');
    for (const idea of ideas) {
        const card = colored('article', 'about-idea', idea.color);
        const details = node('details');
        details.append(node('summary', '', 'How it works'), node('p', '', idea.how));
        card.append(node('h3', '', idea.title), node('p', '', idea.text), details);
        grid.append(card);
    }
    return grid;
}

function buildParts() {
    const root = node('div');
    const list = node('ol', 'about-parts');
    for (const part of parts) {
        const item = colored('li', '', part.color);
        item.innerHTML = walkIcon(part.icon);
        item.append(node('strong', '', part.title), node('span', '', part.text), node('span', 'about-tools', part.tools));
        list.append(item);
    }
    const notes = node('p', 'about-more', 'Want more detail? Read about ');
    more.forEach(({ id, label }, i) => {
        const link = node('a', '', label);
        link.href = '#/wiki/' + id;
        if (i > 0) notes.append(i === more.length - 1 ? ' or ' : ', ');
        notes.append(link);
    });
    notes.append('.');
    root.append(list, notes);
    return root;
}

/** @returns {{ meta: { id: string, title: string }, body: HTMLElement }[]} */
export function buildAbout() {
    return [
        { meta: { id: 'follow', title: 'Follow a Question' }, contents: { note: 'See it work' }, body: buildWalkthrough() },
        { meta: { id: 'ideas', title: 'The Ideas Behind It' }, contents: { note: 'Why' }, body: buildIdeas() },
        { meta: { id: 'parts', title: 'What It Runs On' }, contents: { note: 'Tools' }, body: buildParts() }
    ];
}
