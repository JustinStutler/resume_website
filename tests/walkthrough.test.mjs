import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { nodes, edges, scenarios } from '../client/js/wiki/walkthrough-data.js';
import { nextPosition, previousPosition, readingTime } from '../client/js/wiki/walkthrough.js';
import { edgePoints, litDashes } from '../client/js/wiki/walk-diagram.js';
import { more } from '../client/js/wiki/about-data.js';
import { parseFacts } from '../client/js/wiki/project-page.js';

const edgeOf = id => edges.find(edge => edge.id === id);
const read = path => readFile(new URL(path, import.meta.url), 'utf8');

test('every step follows a drawn line from the step before it', () => {
    for (const { id, steps } of scenarios) {
        assert.equal(steps[0].at, 'question');
        steps.slice(1).forEach((step, i) => {
            const edge = edgeOf(step.via);
            assert.ok(edge, id + ' uses an unknown line ' + step.via);
            assert.deepEqual([edge.from, edge.to], [steps[i].at, step.at]);
            for (const used of step.uses || []) assert.equal(edgeOf(used).to, step.at);
        });
    }
});

test('every box and every line is shown by some scenario', () => {
    const steps = scenarios.flatMap(scenario => scenario.steps);
    const shown = new Set(steps.flatMap(step => [step.via, ...(step.uses || [])]));
    for (const edge of edges) assert.ok(shown.has(edge.id), edge.id + ' is never used');
    for (const { id } of nodes) assert.ok(edges.some(edge => edge.from === id || edge.to === id), id);
});

test('stepping forward visits everything once and loops, and back retraces it', () => {
    const start = { scenario: 0, step: 0 };
    const total = scenarios.reduce((sum, scenario) => sum + scenario.steps.length, 0);
    const forward = [start];
    while (forward.length < total) forward.push(nextPosition(forward.at(-1)));
    assert.equal(new Set(forward.map(at => at.scenario + '/' + at.step)).size, total);
    assert.deepEqual(nextPosition(forward.at(-1)), start);
    forward.forEach((at, i) => assert.deepEqual(previousPosition(at), forward.at(i - 1)));
    for (const step of scenarios.flatMap(scenario => scenario.steps)) assert.ok(readingTime(step) > 2000);
});

test('each situation has one color of its own, shared with the box it ends at', () => {
    assert.equal(new Set(scenarios.map(s => s.color)).size, scenarios.length);
    for (const scenario of scenarios) {
        assert.match(scenario.color, /^path-/);
        assert.equal(nodes.find(n => n.id === scenario.steps.at(-1).at).color, scenario.color, scenario.id);
    }
    for (const { id, what, why } of nodes) assert.ok(what && why, id + ' explains itself');
});

test('lines light up as far as the dot has gone, and keep their dashes', () => {
    assert.deepEqual(litDashes(0, 100, true), [0, 101]);
    assert.deepEqual(litDashes(40, 100, false), [40, 101]);
    const dashes = litDashes(20, 100, true);
    assert.deepEqual(dashes, [7, 6, 7, 101]);
    assert.equal(dashes.length % 2, 0);
});

test('lines join facing boxes straight and others with a bend', () => {
    const box = (x, y) => ({ x, y, w: 100, h: 50 });
    assert.deepEqual(edgePoints(box(0, 0), box(150, 0)), [[100, 25], [150, 25]]);
    assert.deepEqual(edgePoints(box(0, 100), box(0, 0)), [[50, 100], [50, 50]]);
    assert.deepEqual(edgePoints(box(0, 0), box(150, 100)), [[88, 50], [88, 75], [200, 75], [200, 100]]);
});

test('the page still links to every full note about the site', async () => {
    const index = JSON.parse(await read('../client/vault/wiki-index.json'));
    const ids = Object.values(index.pages).filter(page => page.parent === 'about-this-website').map(page => page.id);
    assert.deepEqual(more.map(link => link.id).sort(), ids.sort());
});

test('quoted set replies match what the chat really says', async () => {
    const plain = text => text.replace(/["\n\\]|' \+/g, '').replace(/’/g, "'").replace(/\s+/g, ' ');
    const quote = id => plain(scenarios.find(s => s.id === id).steps.at(-1).shows.quote);
    assert.ok(plain(await read('../server/scope_guard.py')).includes(quote('off-topic')));
    assert.ok(plain(await read('../server/model_errors.py')).includes(quote('offline')));
});

test('the opening lines of a write-up become facts, and prose does not', () => {
    assert.deepEqual(parseFacts('Course: Data Science (Fall 2025)\nReport: 88 pages'),
        [{ label: 'Course', value: 'Data Science (Fall 2025)' }, { label: 'Report', value: '88 pages' }]);
    assert.equal(parseFacts('My BSIS Senior Capstone at USF. I built an app.'), null);
    assert.equal(parseFacts(''), null);
});
