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
        const visual = buildFigure(project, { eager: i === 0 });
        const content = node('div', 'project-copy');
        const header = node('header', 'project-heading');
        const title = node('h2', '', project.title); title.id = 'project-title-' + project.id;
        header.append(title, node('p', 'project-context', project.context));
        content.append(header);
        // A leading research question reads as its own lead line, not the first sentence.
        if (project.question) content.append(node('p', 'project-question', project.question));
        // The outcome leads, set large; description and skills follow as label/value rows.
        const result = buildResult(project);
        if (result) content.append(result);
        const facts = node('dl', 'project-facts');
        const skills = node('dd'); skills.append(buildSkillChips(project.skills));
        facts.append(
            node('dt', '', 'Description'), node('dd', 'project-description', project.description),
            node('dt', '', 'Skills'), skills);
        content.append(facts, buildActions(project));
        row.append(visual, content); list.append(row); rows.push(row);
    });
    const contents = buildContents({
        entries: projects.map(({ category, title }, i) => ({ note: category, label: title, target: rows[i] })),
        onCurrent: i => { if (i >= 0) track.textContent = String(i + 1).padStart(2, '0') + ' / ' + projects[i].title; }
    });
    cleanup = contents.stop;
    root.append(contents.nav, list);
    return root;
}
