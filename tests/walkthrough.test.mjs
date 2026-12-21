import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { nodes, edges, scenarios } from '../client/js/wiki/walkthrough-data.js';
import { buildRoute, phaseAt, routeLength, scenarioIndexOf, linePosition, readShare, pulseAt, indexLit, END_MS, READ_MS, READ_SHARE, READ_PULSES } from '../client/js/wiki/walk-route.js';
import { edgePoints, edgeTrack, markedPath, tracePosition } from '../client/js/wiki/walk-diagram.js';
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
            for (const used of step.uses || []) assert.ok([edgeOf(used).from, edgeOf(used).to].includes(step.at), used);
        });
    }
});

test('every box and every line is shown by some scenario', () => {
    const steps = scenarios.flatMap(scenario => scenario.steps);
    const shown = new Set(steps.flatMap(step => [step.via, ...(step.uses || [])]));
    for (const edge of edges) assert.ok(shown.has(edge.id), edge.id + ' is never used');
    for (const { id } of nodes) assert.ok(edges.some(edge => edge.from === id || edge.to === id), id);
});

test('a run goes out box by box at one speed, holds on its end, then retraces it to the start', () => {
    for (const scenario of scenarios) {
        const phases = buildRoute(scenario, () => 360);
        const out = phases.filter(p => !p.back), back = phases.filter(p => p.back);
        const last = scenario.steps.length - 1;
        assert.deepEqual(out.filter(p => p.kind === 'rest').map(p => p.step), scenario.steps.map((_, i) => i));
        assert.deepEqual(out.filter(p => p.kind === 'travel').map(p => p.via), scenario.steps.slice(1).map(s => s.via));
        assert.equal(new Set(out.filter(p => p.kind === 'travel').map(p => p.ms)).size, 1);
        assert.equal(out.at(-1).ms, END_MS, 'the end box holds for a second');
        // back: the same lines in reverse order, ending in the question box
        assert.deepEqual(back.filter(p => p.kind === 'travel').map(p => p.via), scenario.steps.slice(1).map(s => s.via).reverse());
        assert.deepEqual(back.filter(p => p.kind === 'rest').map(p => p.step), [...Array(last).keys()].reverse());
        assert.ok(back.every(p => p.kind !== 'travel' || p.ms < out.find(o => o.via === p.via).ms), 'going back is quicker');
        // a box that pulls from the index is held long enough to watch it
        out.filter(p => p.kind === 'rest' && scenario.steps[p.step].uses).forEach(p => assert.equal(p.ms, READ_MS));
    }
});

test('the dot runs each line forward on the way out and backward on the way back', () => {
    assert.equal(linePosition({ back: false }, 0.25), 0.25);
    assert.equal(linePosition({ back: true }, 0.25), 0.75);
});

test('the search-index line is drawn on the way down, kept as trail, and cleared on the way back; the dot goes down and up', () => {
    const read = 3, rest = { kind: 'rest', step: read };
    assert.equal(readShare({ kind: 'travel', step: read }, 0.5, read), 0);
    assert.equal(readShare(rest, 0, read), 0);
    const early = readShare(rest, READ_SHARE / READ_PULSES / 2, read);
    assert.ok(early > 0 && early < 1, 'the trip down draws the line');
    assert.equal(readShare(rest, 0.9, read), 1);
    assert.equal(readShare({ kind: 'rest', step: read + 2 }, 0, read), 1);
    assert.equal(readShare({ kind: 'travel', step: read + 1, back: true }, 0.5, read), 1);
    assert.equal(readShare({ kind: 'rest', step: read, back: true }, 0.5, read), 0);
    assert.equal(readShare({ kind: 'rest', step: 1 }, 0.5, read), 0);
    // the dot goes down to the index with the question, then back up with the sections, then stops
    const trip = READ_SHARE / READ_PULSES;
    const shortHop = buildRoute(scenarios[1], () => 53).find(p => p.kind === 'travel');
    assert.equal(READ_MS * trip, shortHop.ms);
    for (const t of [.25, .5, .75]) {
        assert.equal(pulseAt(rest, trip * t, read), linePosition(shortHop, t));
        assert.equal(readShare(rest, trip * t, read), pulseAt(rest, trip * t, read));
    }
    assert.ok(pulseAt(rest, 0.001, read) < 0.05, 'it starts at the search box');
    assert.ok(pulseAt(rest, trip * 0.96, read) > 0.95, 'it reaches the index');
    assert.ok(pulseAt(rest, trip * 1.04, read) > 0.95, 'it turns back at the index');
    assert.ok(pulseAt(rest, trip * 1.96, read) < 0.05, 'it comes back to the search box');
    assert.equal(pulseAt(rest, READ_SHARE + 0.01, read), null);
    assert.equal(pulseAt({ kind: 'rest', step: read + 1 }, 0.5, read), null);
    // the index box is lit only while it is being searched
    assert.equal(indexLit(rest, read), true);
    assert.equal(indexLit({ kind: 'rest', step: read + 1 }, read), false);
    assert.equal(indexLit({ kind: 'travel', step: read }, read), false);
    assert.equal(indexLit({ kind: 'rest', step: read, back: true }, read), false);
});

test('a run is found by time, and stays on its last box once it is over', () => {
    const phases = buildRoute(scenarios[0], () => 360);
    assert.equal(phaseAt(phases, 0).index, 0);
    assert.equal(phaseAt(phases, phases[0].ms).phase.kind, 'travel');
    assert.equal(phaseAt(phases, phases[0].ms + phases[1].ms / 2).t, 0.5);
    const over = phaseAt(phases, routeLength(phases) + 1);
    assert.ok(over.done);
    assert.equal(over.index, phases.length - 1);
});

test('every box plays a situation that passes through it', () => {
    for (const { id } of nodes) {
        const i = scenarioIndexOf(id);
        assert.ok(i >= 0, id);
        assert.ok(scenarios[i].steps.some(step => step.at === id || step.uses?.some(use => [edgeOf(use).from, edgeOf(use).to].includes(id))), id);
    }
});

test('each situation has one color of its own, shared with the box it ends at', () => {
    assert.equal(new Set(scenarios.map(s => s.color)).size, scenarios.length);
    for (const scenario of scenarios) {
        assert.match(scenario.color, /^path-/);
        assert.equal(nodes.find(n => n.id === scenario.steps.at(-1).at).color, scenario.color, scenario.id);
    }
    for (const { id, what, why } of nodes) assert.ok(what && why, id + ' explains itself');
});

test('each segment has complete, centered marks in both the base and animated paths', () => {
    for (const [kind, width] of [['stop', 7], ['read', 3.5]]) {
        for (const size of [16, 22, 25, 31, 44, 53, 112.5]) {
            const track = edgeTrack([[0, 0], [size, 0]], kind);
            const { marks } = track;
            assert.ok(marks.length > 0);
            assert.ok(marks[0].middle - width / 2 >= 1.5);
            assert.ok(size - marks.at(-1).middle - width / 2 >= 1.5);
            assert.equal(markedPath(track, 0), '');
            for (const mark of marks) {
                const [x, , end] = mark.d.slice(1).split(/[L ]/).map(Number);
                assert.ok(Math.abs(end - x - (kind === 'read' ? 0 : width)) < .001);
                assert.ok(!markedPath(track, (mark.middle - .1) / size).includes(mark.d));
                assert.ok(markedPath(track, (mark.middle + .1) / size).includes(mark.d));
            }
        }
    }
});

test('the oval follows bends and clears the arrowheads at either end', () => {
    const track = edgeTrack([[0, 0], [0, 31], [120, 31], [120, 53]], 'stop');
    assert.deepEqual(tracePosition(track, 0), { x: 0, y: 6, vertical: true });
    assert.equal(tracePosition(track, .5).vertical, false);
    assert.deepEqual(tracePosition(track, 1), { x: 120, y: 47, vertical: true });
    const mobile = edgeTrack([[9, 0], [25, 0]], 'read');
    assert.equal(tracePosition(mobile, 0).x, 15);
    assert.equal(tracePosition(mobile, 1).x, 19);
});

test('lines join facing boxes straight and others with a bend', () => {
    const box = (x, y) => ({ x, y, w: 100, h: 50 });
    assert.deepEqual(edgePoints(box(0, 0), box(150, 0)), [[100, 25], [150, 25]]);
    assert.deepEqual(edgePoints(box(0, 100), box(0, 0)), [[50, 100], [50, 50]]);
    assert.deepEqual(edgePoints(box(0, 0), box(150, 100)), [[88, 50], [88, 75], [200, 75], [200, 100]]);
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
