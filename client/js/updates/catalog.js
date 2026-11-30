// Stable IDs and per-module versions keep future updates independently selectable.
export const updates = [
    { id: 'home-overview', version: '1.1.0', title: 'Portrait home page', description: 'Round portrait header with contact links, a dated background timeline, bio, selected projects, and interests, with the section toolbar visible from first load.', requires: [] },
    { id: 'editorial-pages', version: '1.0.0', title: 'Editorial section pages', description: 'Career, Skills, Personal and About in the home page style: contents column, glyph-tiled sections, fact grids and a photo gallery.', requires: [] },
    { id: 'projects-overview', version: '1.0.0', title: 'Organized projects overview', description: 'Illustrated project rows with consistent summaries, bottom-aligned skills, and distinct detail and PDF actions.', requires: [] },
    { id: 'academics-timeline', version: '1.2.0', title: 'Vertical academics timeline', description: 'Five stops, most recent first, with a left contents column and active-section highlighting.', requires: [] },
    { id: 'school-photos', version: '1.0.0', title: 'School photographs', description: 'Campus photography with source and license credits at every stop.', requires: ['academics-timeline'] },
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
    return { schemaVersion: 1, release: 'pages-1.0.0', versions: Object.fromEntries(updates.map(u => [u.id, u.version])), selected: normalizeSelection(selected) };
}
