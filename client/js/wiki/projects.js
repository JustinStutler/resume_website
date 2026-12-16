import { projects } from './projects-data.js';
import { buildContents } from './contents.js';
import { node, buildActions, buildFigure, buildResult, buildSkillChips } from './project-parts.js';

let cleanup = () => {};
export function unmountProjects() { cleanup(); cleanup = () => {}; }

export function buildProjects(h1) {
    unmountProjects();
    const root = node('div', 'projects-layout');
    const list = node('div', 'projects-list');
    const rows = [];
    const track = node('span', 'title-track'); track.setAttribute('aria-hidden', 'true'); h1.append(track);
    projects.forEach((project, i) => {
        const row = node('section', 'project-row'); row.dataset.projectId = project.id;
        row.setAttribute('aria-labelledby', 'project-title-' + project.id);
        row.id = 'project-' + project.id;
        // a centered header, then the picture beside the result and description, then a
        // footer line with the skills on the left and the buttons on the right
        const header = node('header', 'project-heading');
        const title = node('h2', '', project.title); title.id = 'project-title-' + project.id;
        header.append(title, node('p', 'project-context', project.context));
        if (project.question) header.append(node('p', 'project-question', project.question));
        const side = node('div', 'project-copy');
        const result = buildResult(project);
        if (result) side.append(result);
        side.append(node('p', 'project-description', project.description));
        const body = node('div', 'project-body');
        body.append(buildFigure(project, { eager: i === 0 }), side);
        const foot = node('div', 'project-foot');
        foot.append(buildSkillChips(project.skills), buildActions(project));
        row.append(header, body, foot); list.append(row); rows.push(row);
    });
    const contents = buildContents({
        entries: projects.map(({ category, title }, i) => ({ note: category, label: title, target: rows[i] })),
        onCurrent: i => { if (i >= 0) track.textContent = String(i + 1).padStart(2, '0') + ' / ' + projects[i].title; }
    });
    cleanup = contents.stop;
    root.append(contents.nav, list);
    return root;
}
