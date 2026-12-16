// The moving diagram on How This Website Works: a question travels through the chat's steps,
// one situation after another, in a loop.
import { nodes, scenarios } from './walkthrough-data.js';
import { buildDiagram, pathColor, walkIcon } from './walk-diagram.js';
import { node } from './project-parts.js';

const TRAVEL_MS = 420;
const READ_BASE_MS = 1500;
const READ_PER_CHAR_MS = 17;

/** How long a step stays up before moving on: longer for more text. */
export function readingTime(step) {
    const shown = step.shows.quote || step.shows.pages.map(page => page.name).join(' ');
    return READ_BASE_MS + (step.text.length + shown.length) * READ_PER_CHAR_MS;
}

/** The next position, running on into the next situation and from the last back to the first. */
export function nextPosition({ scenario, step }) {
    if (step + 1 < scenarios[scenario].steps.length) return { scenario, step: step + 1 };
    return { scenario: (scenario + 1) % scenarios.length, step: 0 };
}

export function previousPosition({ scenario, step }) {
    if (step > 0) return { scenario, step: step - 1 };
    const before = (scenario + scenarios.length - 1) % scenarios.length;
    return { scenario: before, step: scenarios[before].steps.length - 1 };
}

function buildPanel() {
    const panel = node('div', 'walk-panel');
    const count = node('p', 'walk-count');
    const title = node('p', 'walk-title');
    const text = node('p', 'walk-text');
    const shows = node('div', 'walk-shows');
    panel.append(count, title, text, shows);
    const show = ({ scenario, step }) => {
        const { label, steps } = scenarios[scenario];
        const current = steps[step];
        panel.style.setProperty('--node', pathColor(scenarios[scenario]));
        count.textContent = label + ', step ' + (step + 1) + ' of ' + steps.length;
        title.textContent = current.title;
        text.textContent = current.text;
        if (current.shows.quote) { shows.replaceChildren(node('blockquote', '', current.shows.quote)); return; }
        const list = node('ul', 'walk-pages');
        for (const page of current.shows.pages) {
            const item = node('li', page.picked ? 'is-picked' : '', page.name);
            if (page.picked) item.append(node('span', '', 'best match'));
            list.append(item);
        }
        shows.replaceChildren(list);
    };
    return { panel, show };
}

function buildLegend() {
    const list = node('ul', 'walk-legend');
    const add = (mark, words) => { const item = node('li'); item.append(mark, words); list.append(item); };
    add(node('span', 'walk-dash'), 'Normal route');
    add(node('span', 'walk-dash walk-dash-stop'), 'Ends another way');
    add(node('span', 'walk-dash walk-dash-read'), 'Reading');
    return list;
}

let cleanup = () => {};
export function unmountWalkthrough() { cleanup(); cleanup = () => {}; }

/** @returns {HTMLElement} */
export function buildWalkthrough() {
    unmountWalkthrough();
    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    const root = node('div', 'walk');
    root.setAttribute('role', 'group');
    root.setAttribute('aria-label', 'How a question is answered');

    let position = { scenario: 0, step: 0 };
    let playing = !reduced.matches;
    let visible = false;
    let held = false;
    let timer = 0;
    let frame = 0;

    const { panel, show } = buildPanel();
    const { diagram, boxes, lines, token, layout, light } = buildDiagram(value => { held = value; queue(); });

    const tabs = node('div', 'walk-tabs');
    tabs.setAttribute('role', 'group');
    tabs.setAttribute('aria-label', 'Situations');
    const tabButtons = scenarios.map((scenario, i) => {
        // the tab doubles as the color key: it carries the icon of the box its situation ends in
        const button = node('button', 'walk-tab');
        button.innerHTML = walkIcon(scenario.steps.at(-1).at);
        button.append(scenario.label);
        button.type = 'button';
        button.style.setProperty('--node', pathColor(scenario));
        button.addEventListener('click', () => go({ scenario: i, step: 0 }, true));
        tabs.append(button);
        return button;
    });
    const controls = node('div', 'walk-controls');
    const [back, play, next] = ['Back', 'Pause', 'Next'].map(label => {
        const button = node('button', 'walk-button', label);
        button.type = 'button';
        controls.append(button);
        return button;
    });

    const currentStep = () => scenarios[position.scenario].steps[position.step];

    // Puts the dot `t` of the way along the line into this step, lighting the line behind it.
    function placeToken(t = 1) {
        const step = currentStep();
        let point;
        if (step.via) point = light(step.via, t);
        else {
            const box = boxes.get(step.at);
            point = { x: box.offsetLeft + box.offsetWidth / 2, y: box.offsetTop };
        }
        token.setAttribute('cx', point.x);
        token.setAttribute('cy', point.y);
    }

    function travel(onArrive) {
        cancelAnimationFrame(frame);
        if (!currentStep().via || reduced.matches || !visible) { placeToken(); onArrive(); return; }
        const started = performance.now();
        const move = now => {
            const t = Math.max(0, Math.min((now - started) / TRAVEL_MS, 1));
            placeToken(t * t * (3 - 2 * t));
            if (t < 1) frame = requestAnimationFrame(move);
            else onArrive();
        };
        frame = requestAnimationFrame(move);
    }

    function paintDiagram(arrived) {
        const done = scenarios[position.scenario].steps.slice(0, position.step);
        const step = currentStep();
        const passed = new Set(done.map(s => s.at));
        for (const { id } of nodes) {
            boxes.get(id).classList.toggle('is-here', arrived && step.at === id);
            boxes.get(id).classList.toggle('is-done', passed.has(id));
        }
        boxes.get('wiki').classList.toggle('is-read', arrived && Boolean(step.uses));
        const travelled = new Set(done.map(s => s.via));
        for (const [id, { line, arrow }] of lines) {
            if (id !== step.via) light(id, travelled.has(id) ? 1 : 0);
            const reading = arrived && Boolean(step.uses?.includes(id));
            line.classList.toggle('is-read', reading);
            if (reading) arrow.classList.add('is-done');
        }
    }

    function arrive() { paintDiagram(true); show(position); queue(); }

    function paintControls(asked = false) {
        tabButtons.forEach((button, i) => button.setAttribute('aria-pressed', String(i === position.scenario)));
        play.textContent = playing ? 'Pause' : 'Play';
        // Announce steps the visitor asked for, not ones that play by themselves.
        panel.setAttribute('aria-live', playing && !asked ? 'off' : 'polite');
        root.classList.toggle('is-paused', !playing);
    }

    function queue() {
        clearTimeout(timer);
        if (!playing || held || !visible || document.hidden) return;
        timer = setTimeout(() => go(nextPosition(position)), readingTime(currentStep()));
    }

    function go(target, asked = false) {
        clearTimeout(timer);
        position = target;
        // the whole path, dot and lines, in this situation's one color
        diagram.style.setProperty('--path', pathColor(scenarios[position.scenario]));
        layout();
        paintControls(asked);
        paintDiagram(false);
        travel(arrive);
    }

    back.addEventListener('click', () => { playing = false; go(previousPosition(position)); });
    next.addEventListener('click', () => { playing = false; go(nextPosition(position)); });
    play.addEventListener('click', () => { playing = !playing; cancelAnimationFrame(frame); paintControls(); placeToken(); arrive(); });

    // each group of chips sits in its own small labeled box: the key above the diagram on the
    // right, the scenarios and the playback controls in the row under it
    const box = (label, content, kind) => {
        const group = node('div', 'walk-box walk-box-' + kind);
        group.append(node('p', 'walk-box-label', label), content);
        return group;
    };
    const bar = node('div', 'walk-bar');
    bar.append(box('Scenarios', tabs, 'scenarios'), box('Controls', controls, 'controls'));
    root.append(box('Key', buildLegend(), 'key'), diagram, bar, panel);

    const resized = new ResizeObserver(() => { layout(); cancelAnimationFrame(frame); placeToken(); arrive(); });
    resized.observe(diagram);
    const seen = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; queue(); }, { threshold: 0.35 });
    seen.observe(root);
    document.addEventListener('visibilitychange', queue);
    cleanup = () => { playing = false; resized.disconnect(); seen.disconnect(); document.removeEventListener('visibilitychange', queue); clearTimeout(timer); cancelAnimationFrame(frame); };
    show(position);
    paintControls();
    return root;
}
