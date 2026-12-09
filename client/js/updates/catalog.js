// Stable IDs and per-module versions keep future updates independently selectable.
export const updates = [
    { id: 'home-overview', version: '1.2.1', title: 'Portrait home page', description: 'Round portrait header with colored contact links (the email button copies the address), a dated background timeline with school logos, bio, selected projects, and interests, with the section toolbar visible from first load.', requires: [] },
    { id: 'editorial-pages', version: '1.3.0', title: 'Editorial section pages', description: 'Career, Skills and About in the home page style: contents column, picture tiles only where a section has a picture (Career), fact grids and numbered steps drawn as a vertical timeline; highlights match each page icon color.', requires: [] },
    { id: 'projects-overview', version: '1.3.1', title: 'Organized projects overview', description: 'Illustrated project rows in the editorial page style: question lead lines, Description, Results and Skills fact rows, a picture for every project, and distinct detail, PDF and presentation video actions.', requires: [] },
    { id: 'academics-timeline', version: '1.2.2', title: 'Vertical academics timeline', description: 'Five stops, most recent first, with a left contents column and active-section highlighting.', requires: [] },
    { id: 'school-photos', version: '2.0.0', title: 'School logos', description: 'Each school logo sits to the right of the school name, matching the home timeline, with source and license credits at every stop.', requires: ['academics-timeline'] },
    { id: 'academic-facts', version: '1.2.1', title: 'Organized academic details', description: 'Complete academic details, verified GPA labels, coursework and projects inside each card.', requires: ['academics-timeline'] }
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
    return { schemaVersion: 1, release: 'pages-1.4.1', versions: Object.fromEntries(updates.map(u => [u.id, u.version])), selected: normalizeSelection(selected) };
}
