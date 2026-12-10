// Pieces shared by the Projects overview and each project's own page.
import { skillHref } from './skills-data.js';

const ICONS = {
    details: '<path d="M3 4h7a3 3 0 0 1 2 1 3 3 0 0 1 2-1h7v15h-7a3 3 0 0 0-2 1 3 3 0 0 0-2-1H3z"/><path d="M12 5v15"/>',
    code: '<path d="m8 7-5 5 5 5M16 7l5 5-5 5"/>',
    video: '<circle cx="12" cy="12" r="9"/><path d="m10 8 6 4-6 4z"/>',
    pdf: '<path d="M14 2H5v20h14V7z"/><path d="M14 2v5h5M8 12h8M8 16h6"/>'
};

export const node = (tag, cls, text) => {
    const element = document.createElement(tag);
    if (cls) element.className = cls;
    if (text) element.textContent = text;
    return element;
};

function action(label, href, kind, title) {
    const opensTab = kind !== 'details';
    const a = node('a', 'project-action project-action-' + kind);
    a.href = href;
    a.innerHTML = '<svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" aria-hidden="true">' + ICONS[kind] + '</svg>';
    a.append(node('span', '', label));
    a.setAttribute('aria-label', label + ': ' + title + (opensTab ? ' (opens in a new tab)' : ''));
    if (opensTab) { a.target = '_blank'; a.rel = 'noopener noreferrer'; }
    return a;
}

/**
 * Buttons for everything a project offers. The project's own page leaves out the link to
 * itself, and the video, which it plays inline.
 * @param {object} project
 * @param {{ onOwnPage?: boolean }} [options]
 * @returns {HTMLElement}
 */
export function buildActions(project, { onOwnPage = false } = {}) {
    const actions = node('div', 'project-actions');
    if (!onOwnPage) actions.append(action('Project details', '#/wiki/' + project.id, 'details', project.title));
    if (project.code) actions.append(action('View code', project.code, 'code', project.title));
    if (project.pdf) actions.append(action(project.proposal ? 'PDF proposal' : 'PDF report', 'pdfs/' + project.pdf, 'pdf', project.title));
    if (!onOwnPage && project.video?.final) actions.append(action('Watch presentation', 'videos/' + project.video.final, 'video', project.title));
    return actions;
}

/** The headline outcome, or null for a project without a measured one. */
export function buildResult(project) {
    if (!project.result) return null;
    const result = node('p', 'project-result');
    result.append(node('strong', '', project.result.value), node('span', '', project.result.label));
    return result;
}

/** Skill chips. Each opens the Skills page on that skill. */
export function buildSkillChips(names) {
    const list = node('ul', 'skill-chips');
    for (const name of names) {
        const item = node('li');
        const chip = node('a', 'skill-chip', name);
        chip.href = skillHref(name);
        chip.setAttribute('aria-label', name + ': see where else I used it');
        item.append(chip);
        list.append(item);
    }
    return list;
}

export function buildFigure(project, { eager = false } = {}) {
    const visual = node('figure', 'project-visual');
    const img = node('img');
    img.src = 'assets/projects/' + project.image;
    img.alt = project.alt;
    img.loading = eager ? 'eager' : 'lazy';
    img.addEventListener('error', () => { visual.replaceChildren(node('p', 'project-image-fallback', 'Project figure unavailable')); }, { once: true });
    visual.append(img);
    return visual;
}
