// The moving diagram on How This Website Works. Each situation plays as one unbroken run: the
// dot leaves your question, passes through every box on its route at a steady speed, holds on the
// box it ends at for a second, then retraces its route back to your question (timing in
// walk-route.js). In the search box a second dot goes down the two-way dotted line to the vector
// index with the question and comes back up with the sections. A box lights only on its turn.
// The runs loop through every situation on their own. Clicking a situation or a box plays that
// situation from its start and keeps replaying it; clicking the situation's own chip again lets
// the loop carry on. Clicking a step in the list under the diagram stops the diagram on that step;
// clicking that step again plays on. Hovering does nothing, on purpose: passing the
// pointer over the diagram used to restart the run under it.
import { scenarios } from './walkthrough-data.js';
import { buildDiagram, pathColor, walkIcon } from './walk-diagram.js';
import { buildRoute, indexLit, linePosition, phaseAt, pulseAt, readShare, scenarioIndexOf } from './walk-route.js';
import { buildSteps } from './walk-steps.js';
import { node } from './project-parts.js';

const FROZEN_AT = 0.8;     // how far into a box's rest a stopped step is shown, past the search's trip to the index
const MAX_FRAME_MS = 250;  // a long frame (a busy page) still moves the dot on, but a sleeping tab does not jump ahead

function buildLegend(onFocus) {
    const list = node('div', 'walk-legend');
    list.setAttribute('role', 'group');
    let picked = null;
    const items = [];
    const add = (kind, mark, words) => {
        // clicking a kind of line picks those lines out in the diagram; clicking it again lets go
        const item = node('button', 'walk-legend-item');
        item.type = 'button';
        item.setAttribute('aria-pressed', 'false');
        item.append(mark, words);
        item.addEventListener('click', () => {
            picked = picked === kind ? null : kind;
            items.forEach(({ kind: k, item: other }) => other.setAttribute('aria-pressed', String(k === picked)));
            onFocus(picked);
        });
        items.push({ kind, item });
        list.append(item);
    };
    add('main', node('span', 'walk-dash'), 'Normal route');
    add('stop', node('span', 'walk-dash walk-dash-stop'), 'Ends another way');
    add('read', node('span', 'walk-dash walk-dash-read'), 'Retrieval');
    return list;
}

const box = (label, content, kind) => {
    const group = node('div', 'walk-box walk-box-' + kind);
    group.append(node('p', 'walk-box-label', label), content);
    return group;
};

let cleanup = () => {};
export function unmountWalkthrough() { cleanup(); cleanup = () => {}; }

/** @returns {HTMLElement} */
export function buildWalkthrough() {
    unmountWalkthrough();
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const root = node('div', 'walk');
    root.setAttribute('role', 'group');
    root.setAttribute('aria-label', 'How a question is answered');

    const { diagram, boxes, lines, token, fetchDot, layout, light, move } = buildDiagram();
    const steps = buildSteps((i, j) => stopAt(i, j));

    let current = 0, phases = [], elapsed = 0, last = 0, frame = 0, shown = -1;
    let pinned = null, visible = false, frozen = false, frozenStep = -1;

    const tabs = node('div', 'walk-tabs');
    tabs.setAttribute('role', 'group');
    tabs.setAttribute('aria-label', 'Situations');
    const tabButtons = scenarios.map((scenario, i) => {
        // the tab doubles as the color key: it carries the icon of the box its situation ends in
        const button = node('button', 'walk-tab');
        button.type = 'button';
        button.innerHTML = walkIcon(scenario.steps.at(-1).at);
        button.append(scenario.label);
        button.style.setProperty('--node', pathColor(scenario));
        // the chip of the situation already held lets go of it; any other click plays and holds
        button.addEventListener('click', () => (pinned === i ? release() : play(i)));
        tabs.append(button);
        return button;
    });
    for (const [id, element] of boxes) element.addEventListener('click', () => play(scenarioIndexOf(id)));

    const lengthOf = id => lines.get(id).track.length;
    const scenario = () => scenarios[current];

    // the step whose box pulls sections from the index, and the dotted lines it pulls along
    const readStepOf = route => route.findIndex(step => step.uses);

    // Colors the boxes, lines and step cards for the phase the run is in. Runs once per phase.
    // A rest at step s has the lines into steps 1..s lit; a travel into step s (either way) has
    // the lines into 1..s-1 lit and its own line drawn by paint().
    function paintPhase(index) {
        const phase = phases[index];
        const route = scenario().steps;
        const resting = phase.kind === 'rest';
        const litTo = resting ? phase.step : phase.step - 1;
        const lit = new Set(route.slice(1, litTo + 1).map(step => step.via));
        const passed = new Set(route.slice(0, phase.step).map(step => step.at));
        const reads = new Set(route.flatMap(step => step.uses || []));
        for (const [id, element] of boxes) {
            element.classList.toggle('is-here', resting && route[phase.step].at === id);
            element.classList.toggle('is-done', passed.has(id));
        }
        for (const id of lines.keys()) if (id !== phase.via && !reads.has(id)) light(id, lit.has(id) ? 1 : 0);
        token.classList.toggle('is-inside', resting);
        steps.mark(current, resting ? phase.step : -1, litTo, frozen);
        shown = index;
    }

    // The search: a dot goes down the two-way line to the index and back up (its first trip draws
    // the line); the index box is lit only while that happens.
    function paintRead(phase, t) {
        const route = scenario().steps;
        const readStep = readStepOf(route);
        const share = readStep < 0 ? 0 : readShare(phase, t, readStep);
        const pulse = readStep < 0 ? null : pulseAt(phase, t, readStep);
        for (const id of route[readStep]?.uses || []) {
            light(id, share);
            lines.get(id).line.classList.toggle('is-read', share > 0);
            if (pulse === null) continue;
            move(fetchDot, id, pulse);
        }
        fetchDot.classList.toggle('is-inside', pulse === null);
        boxes.get('wiki').classList.toggle('is-read', readStep >= 0 && indexLit(phase, readStep));
    }

    function paint() {
        const { index, phase, t } = phaseAt(phases, elapsed);
        if (index !== shown) paintPhase(index);
        if (phase.kind === 'travel') {
            const share = linePosition(phase, t);
            light(phase.via, share);
            move(token, phase.via, share);
        }
        paintRead(phase, t);
    }

    function fitOutline() {
        const card = steps.root.children[current];
        const unused = steps.root.offsetHeight - card.offsetHeight;
        root.closest('.ed-section')?.style.setProperty('--walk-unused', Math.max(0, unused) + 'px');
    }

    function start(i) {
        current = i;
        elapsed = 0;
        shown = -1;
        diagram.style.setProperty('--path', pathColor(scenarios[i]));
        paintTabs();
        fitOutline();
        layout();
        phases = buildRoute(scenarios[i], lengthOf);
        // with reduced motion the route is shown at once, finished, and never goes back
        if (still) elapsed = phases.filter(p => !p.back).reduce((sum, p) => sum + p.ms, 0) - 1;
        paint();
        run();
    }

    function tick(now) {
        elapsed += Math.max(0, Math.min(now - last, MAX_FRAME_MS));
        last = now;
        if (phaseAt(phases, elapsed).done) { start(pinned ?? (current + 1) % scenarios.length); return; }
        paint();
        frame = requestAnimationFrame(tick);
    }

    function run() {
        cancelAnimationFrame(frame);
        if (still || frozen || !visible || document.hidden) return;
        last = performance.now();
        frame = requestAnimationFrame(tick);
    }

    function paintTabs() {
        tabButtons.forEach((button, j) => {
            button.classList.toggle('is-playing', j === current);
            button.setAttribute('aria-pressed', String(j === pinned));
        });
    }

    // Plays a situation from its start, always, and holds it so it replays until released.
    function play(i) {
        if (i < 0) return;
        pinned = i;
        frozen = false;
        start(i);
    }

    // Stops the diagram on a step, exactly as the run shows it when the dot rests in that step's
    // box (for the search, after the dot has been down to the index and back). Clicking the step
    // it is stopped on plays on from there.
    function stopAt(i, j) {
        if (frozen && i === current && j === frozenStep) {
            frozen = false;
            shown = -1;
            paint();
            run();
            return;
        }
        pinned = i;
        frozen = false;
        if (i !== current) start(i);
        frozen = true;
        frozenStep = j;
        cancelAnimationFrame(frame);
        const rest = phases.findIndex(p => p.kind === 'rest' && !p.back && p.step === j);
        elapsed = phases.slice(0, rest).reduce((sum, p) => sum + p.ms, 0) + phases[rest].ms * FROZEN_AT;
        shown = -1;
        paint();
        paintTabs();
    }

    // Lets the held situation finish its run, then the loop moves on to the next one.
    function release() {
        pinned = null;
        if (frozen) { frozen = false; shown = -1; paint(); run(); }
        paintTabs();
    }

    const legend = box('Key', buildLegend(kind => {
        if (kind) diagram.dataset.focus = kind; else delete diagram.dataset.focus;
    }), 'key');
    const bar = node('div', 'walk-bar');
    bar.append(box('Scenarios', tabs, 'scenarios'));
    root.append(legend, diagram, bar, steps.root);

    const resized = new ResizeObserver(() => {
        // the section title sits just left of the key, so it needs the key's width
        root.closest('.ed-section')?.style.setProperty('--walk-key-w', legend.offsetWidth + 'px');
        layout();
        phases = buildRoute(scenario(), lengthOf);
        shown = -1;
        paint();
    });
    resized.observe(diagram);
    resized.observe(legend);
    // Font and width changes can reflow a short card without resizing the tallest one.
    const outline = new ResizeObserver(fitOutline);
    outline.observe(steps.root);
    for (const card of steps.root.children) outline.observe(card);
    const seen = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; run(); }, { threshold: 0.2 });
    seen.observe(diagram);
    document.addEventListener('visibilitychange', run);
    cleanup = () => {
        visible = false;
        resized.disconnect();
        outline.disconnect();
        seen.disconnect();
        document.removeEventListener('visibilitychange', run);
        cancelAnimationFrame(frame);
    };
    requestAnimationFrame(() => start(0));
    return root;
}
