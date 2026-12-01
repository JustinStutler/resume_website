import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile, access } from 'node:fs/promises';
import { projects } from '../client/js/wiki/projects-data.js';

test('overview preserves every public project and resolves its media and detail destinations', async () => {
    const index = JSON.parse(await readFile(new URL('../client/vault/wiki-index.json', import.meta.url)));
    const ids = Object.values(index.pages).filter(p => p.parent === 'projects').map(p => p.id).sort();
    assert.deepEqual(projects.map(p => p.id).sort(), ids);
    for (const project of projects) {
        assert.ok(project.description && project.results && project.skills.length);
        await access(new URL('../client/' + index.pages[project.id].path, import.meta.url));
        assert.ok(project.image && project.alt, project.id + ' has a picture with alt text');
        await access(new URL('../client/assets/projects/' + project.image, import.meta.url));
        if (project.pdf) await access(new URL('../client/pdfs/' + project.pdf, import.meta.url));
    }
});

test('old saved selections adopt new defaults without undoing explicit choices', async () => {
    const config = JSON.parse(await readFile(new URL('../client/updates.json', import.meta.url)));
    globalThis.fetch = async () => ({ ok: true, json: async () => config });
    globalThis.localStorage = { getItem: () => JSON.stringify({ schemaVersion: 1, selected: { 'academics-timeline': false } }) };
    const { loadSelection } = await import('../client/js/updates/selection.js');
    const selection = await loadSelection();
    assert.equal(selection['academics-timeline'], false);
    assert.equal(selection['projects-overview'], true);
    assert.equal(selection['home-overview'], true);
    assert.equal(selection['editorial-pages'], true);
});

test('a leading research question is its own field, not the start of the description', () => {
    for (const project of projects) {
        assert.doesNotMatch(project.description, /^[^.!?]*\?/, project.id + ' opens its description with a question');
        if (project.question) assert.match(project.question, /\?$/);
    }
});
