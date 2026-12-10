import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile, access } from 'node:fs/promises';
import { projects } from '../client/js/wiki/projects-data.js';

test('overview preserves every public project and resolves its media and detail destinations', async () => {
    const index = JSON.parse(await readFile(new URL('../client/vault/wiki-index.json', import.meta.url)));
    const ids = Object.values(index.pages).filter(p => p.parent === 'projects').map(p => p.id).sort();
    assert.deepEqual(projects.map(p => p.id).sort(), ids);
    for (const project of projects) {
        assert.ok(project.description && project.skills.length);
        await access(new URL('../client/' + index.pages[project.id].path, import.meta.url));
        assert.ok(project.image && project.alt, project.id + ' has a picture with alt text');
        await access(new URL('../client/assets/projects/' + project.image, import.meta.url));
        if (project.result) assert.ok(project.result.value.length <= 16 && project.result.label, project.id + ' needs a short headline result with a label');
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


test('every presentation and poster named in project data exists', async () => {
    for (const { video } of projects.filter(p => p.video)) {
        for (const field of ['final', 'poster', 'proposal']) {
            await access(new URL('../client/videos/' + video[field], import.meta.url));
        }
    }
});

// Minimal DOM surface for exercising the renderer without a browser dependency.
class Element {
    constructor(tag) { this.tagName = tag.toUpperCase(); this.children = []; this.dataset = {}; this.attributes = {}; this.classList = { add() {} }; }
    append(...children) { this.children.push(...children); }
    appendChild(child) { this.append(child); return child; }
    setAttribute(name, value) { this.attributes[name] = value; }
    addEventListener() {}
}
function descendants(element) {
    return [element, ...element.children.flatMap(descendants)];
}
function mockDocument() {
    globalThis.document = { createElement: tag => new Element(tag) };
    globalThis.window = { addEventListener() {} };
    globalThis.requestAnimationFrame = () => 1;
    globalThis.cancelAnimationFrame = () => {};
}

test('project rows render the new-tab presentation action only for a final video', async () => {
    mockDocument();
    const { buildProjects, unmountProjects } = await import('../client/js/wiki/projects.js');
    const verify = () => {
        const root = buildProjects(new Element('h1'));
        for (const row of descendants(root).filter(e => e.dataset.projectId)) {
            const project = projects.find(p => p.id === row.dataset.projectId);
            const links = descendants(row).filter(e => e.className === 'project-action project-action-video');
            assert.equal(links.length, project.video?.final ? 1 : 0, project.id);
            if (links.length) {
                assert.equal(links[0].href, 'videos/' + project.video.final);
                assert.equal(links[0].target, '_blank');
                assert.match(links[0].rel, /noopener/);
                assert.match(links[0].attributes['aria-label'], /opens in a new tab/);
            }
        }
        unmountProjects();
    };
    verify();
    const project = projects.find(p => p.video);
    const video = project.video;
    try { project.video = { proposal: video.proposal }; verify(); }
    finally { project.video = video; }
});


test('both project page players use shared posters, no preload and no autoplay', async () => {
    mockDocument();
    const { buildPresentation } = await import('../client/js/wiki/view.js');
    for (const id of ['transformer-rl-agent', 'deep-learning-capstone']) {
        const data = projects.find(p => p.id === id).video;
        const section = buildPresentation(id);
        const player = descendants(section).find(e => e.tagName === 'VIDEO');
        assert.equal(player.attributes.preload, 'none');
        assert.equal(player.attributes.autoplay, undefined);
        assert.equal(player.attributes.controls, '');
        assert.equal(player.attributes.playsinline, '');
        assert.equal(player.attributes.poster, 'videos/' + data.poster);
        assert.equal(player.attributes.src, 'videos/' + data.final);
        assert.equal(descendants(section).find(e => e.tagName === 'FIGCAPTION').textContent, 'Final presentation · ' + data.length);
        const link = descendants(section).find(e => e.tagName === 'A');
        assert.equal(link.href, 'videos/' + data.proposal);
        assert.equal(link.textContent, 'Watch the project proposal (' + data.proposalLength + ')');
    }
    assert.equal(buildPresentation('facial-recognition'), null);
});
