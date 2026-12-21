// Stable IDs and per-module versions keep future updates independently selectable.
export const updates = [
    { id: 'home-overview', version: '2.0.1', title: 'Portrait home page', description: 'Portrait header with role, location and color-coded links, an Ask Chat card whose Try it out button opens the chat, three featured projects, and the background timeline drawn with joined dots.', requires: [] },
    { id: 'editorial-pages', version: '1.5.1', title: 'Editorial section pages', description: 'Career, Skills and About beside a contents column drawn as a timeline. Career opens with the role I am looking for, with Resume and LinkedIn links, then each job on its own card.', requires: [] },
    { id: 'projects-overview', version: '2.1.0', title: 'Organized projects overview', description: 'Project rows with pictures from the projects themselves, each headline result set large, skill chips that open the Skills page, and detail, code, PDF and video actions. Project pages open the same way, beside a contents column.', requires: [] },
    { id: 'academics-timeline', version: '1.3.0', title: 'Vertical academics timeline', description: 'Five stops, most recent first, with a left contents column drawn as a timeline of joined dots.', requires: [] },
    { id: 'school-photos', version: '2.0.0', title: 'School logos', description: 'Each school logo sits to the right of the school name, matching the home timeline, with source and license credits at every stop.', requires: ['academics-timeline'] },
    { id: 'academic-facts', version: '1.2.1', title: 'Organized academic details', description: 'Complete academic details, verified GPA labels, coursework and projects inside each card.', requires: ['academics-timeline'] },
    { id: 'skills-explorer', version: '1.1.0', title: 'Skills search', description: 'Search the skills, pick a project from its picture tile to see what went into it, or pick a skill to see where it was used.', requires: ['editorial-pages'] },
    { id: 'question-walkthrough', version: '3.0.0', title: 'Animated question walkthrough', description: 'How This Website Works is one diagram of the hybrid vector search pipeline. Each situation plays as a smooth run that holds on its end and retraces back to the start; clicking a situation or a box plays it, and clicking one of its numbered steps below stops the diagram on that step.', requires: ['editorial-pages'] }
];
export const STORAGE_KEY = 'portfolio-update-selection-v1';
export function normalizeSelection(input = {}) {
    return Object.fromEntries(updates.map(u => [u.id, input[u.id] === true]));
}
export function effectiveSelection(input) {
    const selected = normalizeSelection(input);
    return Object.fromEntries(updates.map(u => [u.id, selected[u.id] && u.requires.every(id => selected[id])]));
}
export function releaseConfig(selected) {
    return { schemaVersion: 1, release: 'pages-1.7.0', versions: Object.fromEntries(updates.map(u => [u.id, u.version])), selected: normalizeSelection(selected) };
}
