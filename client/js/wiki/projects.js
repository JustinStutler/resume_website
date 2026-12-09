import { projects } from './projects-data.js';

const node = (tag, cls, text) => {
    const element = document.createElement(tag);
    if (cls) element.className = cls;
    if (text) element.textContent = text;
    return element;
};
const icons = {
    details: '<path d="M3 4h7a3 3 0 0 1 2 1 3 3 0 0 1 2-1h7v15h-7a3 3 0 0 0-2 1 3 3 0 0 0-2-1H3z"/><path d="M12 5v15"/>',
    video: '<circle cx="12" cy="12" r="9"/><path d="m10 8 6 4-6 4z"/>',
    pdf: '<path d="M14 2H5v20h14V7z"/><path d="M14 2v5h5M8 12h8M8 16h6"/>'
};
function action(label, href, kind, title) {
    const a = node('a', 'project-action project-action-' + kind);
    a.href = href;
    a.innerHTML = '<svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" aria-hidden="true">' + icons[kind] + '</svg>';
    a.append(node('span', '', label));
    a.setAttribute('aria-label', label + ': ' + title + ((kind === 'pdf' || kind === 'video') ? ' (opens in a new tab)' : ''));
    if ((kind === 'pdf' || kind === 'video')) { a.target = '_blank'; a.rel = 'noopener noreferrer'; }
    return a;
}
let cleanup = () => {};
export function unmountProjects() { cleanup(); cleanup = () => {}; }

export function buildProjects(h1) {
    unmountProjects();
    const root = node('div', 'projects-layout');
    const nav = node('nav', 'projects-nav');
    nav.setAttribute('aria-label', 'Project categories');
    nav.append(node('p', '', 'Contents'));
    const list = node('div', 'projects-list');
    const categories = [...new Set(projects.map(p => p.category))];
    const buttons = new Map();
    const rows = [];
    const track = node('span', 'title-track'); track.setAttribute('aria-hidden', 'true'); h1.append(track);
    categories.forEach((category, i) => {
        const button = node('button', '', category); button.type = 'button';
        button.setAttribute('aria-controls', 'project-category-' + i);
        button.addEventListener('click', () => {
            document.getElementById('project-category-' + i)?.scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' });
        });
        nav.append(button); buttons.set(category, button);
    });
    projects.forEach((project, i) => {
        const row = node('section', 'project-row'); row.dataset.projectId = project.id;
        row.setAttribute('aria-labelledby', 'project-title-' + project.id);
        if (i === 0 || projects[i - 1].category !== project.category) row.id = 'project-category-' + categories.indexOf(project.category);
        const visual = node('figure', 'project-visual');
        if (project.image) {
            const img = node('img'); img.src = 'assets/projects/' + project.image; img.alt = project.alt;
            if (project.fit === 'logo') visual.classList.add('project-visual-logo');
            img.loading = i === 0 ? 'eager' : 'lazy';
            img.addEventListener('error', () => { visual.replaceChildren(node('p', 'project-image-fallback', 'Project figure unavailable')); }, { once: true });
            visual.append(img);
        } else {
            // Explicit text panel when no verified project screenshot is available.
            visual.classList.add('project-visual-text');
            visual.append(node('span', '', project.category), node('p', '', project.skills.join(' / ')));
        }
        const content = node('div', 'project-copy');
        const header = node('header', 'project-heading');
        const title = node('h2', '', project.title); title.id = 'project-title-' + project.id;
        header.append(title, node('p', 'project-context', project.context));
        content.append(header);
        // A leading research question reads as its own lead line, not the first sentence.
        if (project.question) content.append(node('p', 'project-question', project.question));
        // Description, results and skills share the label/value fact rows used on the other pages.
        const facts = node('dl', 'project-facts');
        const skills = node('ul', 'project-skills');
        project.skills.forEach(skill => skills.append(node('li', '', skill)));
        const skillsValue = node('dd'); skillsValue.append(skills);
        facts.append(
            node('dt', '', 'Description'), node('dd', 'project-description', project.description),
            node('dt', '', 'Results'), node('dd', '', project.results),
            node('dt', '', 'Skills'), skillsValue);
        const actions = node('div', 'project-actions');
        actions.append(action('Project details', '#/wiki/' + project.id, 'details', project.title));
        if (project.pdf) actions.append(action(project.proposal ? 'PDF proposal' : 'PDF report', 'pdfs/' + project.pdf, 'pdf', project.title));
        if (project.video?.final) actions.append(action('Watch presentation', 'videos/' + project.video.final, 'video', project.title));
        content.append(facts, actions);
        row.append(visual, content); list.append(row); rows.push(row);
    });
    const controller = new AbortController(); let frame = 0;
    const sync = () => {
        frame = 0;
        if (!root.isConnected) return;
        let index = 0;
        const offset = parseFloat(getComputedStyle(rows[0]).scrollMarginTop) + 30;
        rows.forEach((row, i) => { if (row.getBoundingClientRect().top <= offset) index = i; });
        if (window.scrollY + innerHeight >= document.documentElement.scrollHeight - 3) index = rows.length - 1;
        buttons.forEach((button, category) => {
            if (category === projects[index].category) button.setAttribute('aria-current', 'location');
            else button.removeAttribute('aria-current');
        });
        track.textContent = String(index + 1).padStart(2, '0') + ' / ' + projects[index].title;
    };
    const schedule = () => { if (!frame) frame = requestAnimationFrame(sync); };
    window.addEventListener('scroll', schedule, { passive: true, signal: controller.signal });
    window.addEventListener('resize', schedule, { passive: true, signal: controller.signal });
    cleanup = () => { controller.abort(); cancelAnimationFrame(frame); };
    root.append(nav, list); schedule();
    return root;
}
