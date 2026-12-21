// The boxes and lines of the moving diagram. Boxes are ordinary HTML laid out by CSS (two rows on
// desktop, two columns on phones); the lines are drawn to fit wherever the boxes land.
import { nodes, edges } from './walkthrough-data.js';
import { node } from './project-parts.js';

const SVG = 'http://www.w3.org/2000/svg';
const ARROW = 9;
const DASH = 7;
const DOT = 3.5;
const TRACE_RADIUS = 4.5;
const TIP_GAP = 10;
const ICONS = {
    question: '<path d="M4 5h16v11H9l-5 4z"/><path d="M8 9h8M8 12h5"/>',
    scope: '<path d="M4 5h16l-6.5 8v6l-3-1.8V13z"/>',
    prepared: '<rect x="5" y="3.5" width="14" height="17" rx="2"/><path d="M9 3.5v2h6v-2M8.5 12.5l2.3 2.2 4.7-4.7"/>',
    search: '<circle cx="10.5" cy="10.5" r="6"/><path d="m15 15 5 5"/>',
    write: '<path d="M4 20l4-1 11-11-3-3L5 16z"/><path d="m14 7 3 3"/>',
    ready: '<path d="M13 3 5.5 13.5H12L11 21l7.5-10.5H12z"/>',
    reply: '<circle cx="12" cy="12" r="8.5"/><path d="m8 12.3 2.8 2.7L16 9.5"/>',
    offline: '<path d="M12 3.5v8"/><path d="M7 6.8a7.5 7.5 0 1 0 10 0"/>',
    refuse: '<circle cx="12" cy="12" r="8.5"/><path d="m6 6 12 12"/>',
    wiki: '<path d="M12 6.5C10 5 7.5 4.5 4 4.5v13c3.5 0 6 .5 8 2 2-1.5 4.5-2 8-2v-13c-3.5 0-6 .5-8 2z"/><path d="M12 6.5v13"/>',
    unsure: '<circle cx="12" cy="12" r="8.5"/><path d="M9.6 9.5a2.5 2.5 0 1 1 3.6 2.3c-.8.4-1.2.9-1.2 1.7M12 16.5v.01"/>',
    server: '<rect x="4" y="4.5" width="16" height="6" rx="1.5"/><rect x="4" y="13.5" width="16" height="6" rx="1.5"/><path d="M7.5 7.5h.01M7.5 16.5h.01"/>'
};
export const walkIcon = id => '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + ICONS[id] + '</svg>';

export const colorOf = id => 'var(--' + nodes.find(n => n.id === id).color + ')';
/** A situation's one color. */
export const pathColor = scenario => 'var(--' + scenario.color + ')';

const svgNode = (tag, attributes = {}) => {
    const element = document.createElementNS(SVG, tag);
    for (const [name, value] of Object.entries(attributes)) element.setAttribute(name, value);
    return element;
};

/** Points of the line between two boxes: straight when they face each other, else down, across and down. */
export function edgePoints(a, b) {
    const overlapX = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x);
    const overlapY = Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y);
    if (overlapX > 20) {
        const x = Math.max(a.x, b.x) + overlapX / 2;
        return b.y > a.y ? [[x, a.y + a.h], [x, b.y]] : [[x, a.y], [x, b.y + b.h]];
    }
    if (overlapY > 20) {
        const y = Math.max(a.y, b.y) + overlapY / 2;
        return b.x > a.x ? [[a.x + a.w, y], [b.x, y]] : [[a.x, y], [b.x + b.w, y]];
    }
    const out = a.x + a.w * .88, into = b.x + b.w / 2, middle = (a.y + a.h + b.y) / 2;
    return [[out, a.y + a.h], [out, middle], [into, middle], [into, b.y]];
}

// Each straight run gets whole marks, with room at both ends for a bend or arrow.
export function edgeTrack(points, kind) {
    const segments = [], marks = [];
    let length = 0;
    for (let i = 1; i < points.length; i++) {
        const [x, y] = points[i - 1], [u, v] = points[i];
        const size = Math.hypot(u - x, v - y);
        if (!size) continue;
        const dx = (u - x) / size, dy = (v - y) / size;
        const at = d => [x + dx * d, y + dy * d];
        segments.push({ start: length, end: length + size, at, vertical: dx === 0 });
        if (kind !== 'main') {
            const dot = kind === 'read';
            const width = dot ? DOT : DASH;
            const count = Math.min(Math.round(size / (dot ? 11 : 13)), Math.floor((size - 3) / (width + 3)));
            // Shared corners get half a gap on either side. The round cap itself draws each dot.
            const pitch = size / Math.max(1, count);
            for (let n = 0; n < count; n++) {
                const center = (n + .5) * pitch, half = dot ? 0 : width / 2;
                const d = 'M' + at(center - half).join(' ') + 'L' + at(center + half).join(' ');
                marks.push({ middle: length + center, d });
            }
        }
        length += size;
    }
    return { segments, marks, length };
}

// Keep both ends of the ellipse clear of the arrow bases, including on the return trip.
export function tracePosition(track, share) {
    const inset = Math.min(TRACE_RADIUS + 1.5, track.length / 2);
    const distance = inset + (track.length - 2 * inset) * share;
    const segment = track.segments.find(s => distance <= s.end) || track.segments.at(-1);
    if (!segment) return null;
    const [x, y] = segment.at(distance - segment.start);
    return { x, y, vertical: segment.vertical };
}

export function markedPath(track, share) {
    return track.marks.filter(mark => mark.middle <= track.length * share).map(mark => mark.d).join('');
}

// An arrowhead with its tip at `tip`, pointing away from `from`; returns where its base is.
function arrowHead([x, y], [px, py], path) {
    const dx = Math.sign(x - px), dy = Math.sign(y - py);
    const bx = x - dx * ARROW, by = y - dy * ARROW, half = ARROW * .6;
    path.setAttribute('d', `M${x} ${y}L${bx + dy * half} ${by + dx * half}L${bx - dy * half} ${by - dx * half}Z`);
    return [bx, by];
}

// Ends the line short of the box and puts an arrowhead in the space; a two-way line gets one at
// each end.
function drawEdge(points, parts) {
    const { line, lit, arrow, arrowBack, edge } = parts;
    const end = arrowHead(points.at(-1), points.at(-2), arrow);
    const start = arrowBack ? arrowHead(points[0], points[1], arrowBack) : points[0];
    const route = [start, ...points.slice(1, -1), end];
    parts.track = edgeTrack(route, edge.kind);
    const solid = edge.kind === 'main';
    const d = solid ? 'M' + route.map(p => p.join(' ')).join('L') : markedPath(parts.track, 1);
    line.setAttribute('d', d);
    lit.setAttribute('d', solid ? d : '');
}

// A box's pop-up opens on a click, next to the box, and closes on a click anywhere else or Escape.
// It used to open on hover, which flashed pop-ups across the diagram as the pointer moved over it.
function addTips(diagram, boxes) {
    const tip = node('div', 'walk-tip');
    tip.id = 'walk-tip';
    tip.setAttribute('role', 'tooltip');
    tip.hidden = true;
    diagram.append(tip);
    const hide = () => {
        tip.hidden = true;
        document.removeEventListener('keydown', onKey);
        document.removeEventListener('click', onOutside, true);
    };
    const onKey = event => { if (event.key === 'Escape') hide(); };
    const onOutside = event => { if (!tip.contains(event.target) && ![...boxes.values()].some(b => b.contains(event.target))) hide(); };
    tip.addEventListener('click', hide);
    for (const { id, what, why } of nodes) {
        const box = boxes.get(id);
        box.setAttribute('aria-describedby', tip.id);
        box.addEventListener('click', () => {
            tip.replaceChildren(node('p', '', what), node('p', '', why));
            tip.style.setProperty('--node', colorOf(id));
            tip.hidden = false;
            const left = box.offsetLeft + (box.offsetWidth - tip.offsetWidth) / 2;
            tip.style.left = Math.max(0, Math.min(left, diagram.clientWidth - tip.offsetWidth)) + 'px';
            // The top row opens upward, so it never covers the boxes below.
            const top = Math.min(...[...boxes.values()].map(other => other.offsetTop));
            tip.style.top = (box.offsetTop === top ? top - tip.offsetHeight - TIP_GAP : box.offsetTop + box.offsetHeight + TIP_GAP) + 'px';
            document.addEventListener('keydown', onKey);
            document.addEventListener('click', onOutside, true);
        });
    }
}

function buildBoxes() {
    return new Map(nodes.map(({ id, title, note }) => {
        const box = node('button', 'walk-node walk-node-' + id);
        box.type = 'button';
        box.style.setProperty('--node', colorOf(id));
        box.innerHTML = walkIcon(id);
        box.append(node('strong', '', title), node('span', '', note));
        return [id, box];
    }));
}

function buildLines() {
    return new Map(edges.map(edge => {
        // Lines are plain until a situation travels them; then they take its color (--path).
        const style = '--node: var(--border-strong)';
        return [edge.id, {
            edge,
            line: svgNode('path', { class: 'walk-edge walk-edge-' + edge.kind, style }),
            lit: svgNode('path', { class: 'walk-lit walk-lit-' + edge.kind, style }),
            arrow: svgNode('path', { class: 'walk-arrow', style }),
            arrowBack: edge.both ? svgNode('path', { class: 'walk-arrow', style }) : null,
            label: edge.label ? node('span', 'walk-edge-label', edge.label) : null
        }];
    }));
}

export function buildDiagram() {
    const diagram = node('div', 'walk-diagram');
    const home = node('div', 'walk-home');
    home.append(node('span', '', 'Runs on a locally hosted server'));
    const svg = svgNode('svg', { class: 'walk-lines', 'aria-hidden': 'true' });
    const boxes = buildBoxes();
    const lines = buildLines();
    const all = [...lines.values()];
    const token = svgNode('ellipse', { class: 'walk-token' });
    const fetchDot = svgNode('ellipse', { class: 'walk-token is-inside' });
    const move = (marker, id, share) => {
        const point = tracePosition(lines.get(id).track, share);
        if (!point) return;
        marker.setAttribute('cx', point.x);
        marker.setAttribute('cy', point.y);
        marker.setAttribute('rx', point.vertical ? 2.5 : TRACE_RADIUS);
        marker.setAttribute('ry', point.vertical ? TRACE_RADIUS : 2.5);
    };
    svg.append(...all.flatMap(({ line, lit, arrow, arrowBack }) => [line, lit, arrow, ...(arrowBack ? [arrowBack] : [])]), fetchDot, token);
    diagram.append(home, svg, ...boxes.values(), ...all.flatMap(({ label }) => label || []));
    addTips(diagram, boxes);

    const rect = id => {
        const box = boxes.get(id);
        return { x: box.offsetLeft, y: box.offsetTop, w: box.offsetWidth, h: box.offsetHeight };
    };
    const layout = () => {
        svg.setAttribute('viewBox', `0 0 ${diagram.clientWidth} ${diagram.clientHeight}`);
        for (const parts of all) {
            const points = edgePoints(rect(parts.edge.from), rect(parts.edge.to));
            drawEdge(points, parts);
            if (!parts.label) continue;
            const [[x1, y1], [x2, y2]] = points;
            parts.label.style.left = (x1 + x2) / 2 + 'px';
            parts.label.style.top = (y1 + y2) / 2 + 'px';
            parts.label.dataset.line = x1 === x2 ? 'down' : 'across';
        }
    };
    const light = (id, share) => {
        const { lit, arrow, arrowBack, edge, track } = lines.get(id);
        if (edge.kind === 'main') {
            lit.setAttribute('stroke-dasharray', [track.length * share, track.length + 1].join(' '));
        } else {
            lit.setAttribute('d', markedPath(track, share));
        }
        lit.classList.toggle('is-off', share <= 0);
        arrow.classList.toggle('is-done', share === 1);
        arrowBack?.classList.toggle('is-done', share === 1);
    };
    return { diagram, boxes, lines, token, fetchDot, layout, light, move };
}
