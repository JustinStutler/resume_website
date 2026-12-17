// builds docs/how-it-works-{dark,light}.svg from the site's own diagram data, so the readme
// picture always matches the live walkthrough. run: node docs/make-diagram.mjs
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { themes, esc, font, serif } from './diagram-style.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const wiki = join(here, '..', 'client', 'js', 'wiki');

// the data file is a plain es module, but the repo has no package.json marking .js as esm
const dataSrc = readFileSync(join(wiki, 'walkthrough-data.js'), 'utf8');
const data = await import('data:text/javascript,' + encodeURIComponent(dataSrc));

const { nodes, edges } = data;

// icons are private to walk-diagram.js, so lift them out of the source text
const iconSrc = readFileSync(join(wiki, 'walk-diagram.js'), 'utf8');
const icons = Object.fromEntries([...iconSrc.matchAll(/^\s{4}(\w+): '(.+)',?$/gm)].map(m => [m[1], m[2]]));

// same 6 x 2 grid as the desktop css (grid-template-areas in interactive.css)
const areas = [
    ['question', 'prepared', 'scope', 'search', 'write', 'reply'],
    ['offline', 'ready', 'refuse', 'wiki', 'wiki', 'unsure']
];
// wide gaps leave room for the yes / no labels on the short arrows
const colW = 196, gapX = 60, boxH = 72, rowGap = 84, padX = 28, top = 70;
const colX = c => padX + c * (colW + gapX);
const rowY = r => top + r * (boxH + rowGap);

const rects = {};
areas.forEach((row, r) => row.forEach((id, c) => {
    const box = rects[id];
    if (box) box.w = colX(c) + colW - box.x;
    else rects[id] = { x: colX(c), y: rowY(r), w: colW, h: boxH };
}));

const width = colX(5) + colW + padX;
// like the site's about page: everything sits in one big frame, a serif title and a labeled key
// box above the diagram, and a labeled outcomes box below it
const frameBottom = rowY(1) + boxH + 18;
const outY = frameBottom + 24, boxPad = 14, labelH = 22, pillH = 28, labeledH = boxPad + labelH + pillH + boxPad;
const innerH = outY + labeledH;
const OP = 18, headH = labeledH + 6;
const W = width + OP * 2, H = OP + headH + innerH + OP;

// which outcome each end box belongs to; neutral boxes are the steps along the way
const outcome = { reply: 'answer', ready: 'prepared', refuse: 'refused', unsure: 'unsure', offline: 'offline' };



// port of edgePoints in walk-diagram.js
function edgePoints(a, b) {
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


const pathD = edge => 'M' + edgePoints(rects[edge.from], rects[edge.to]).map(p => p.join(' ')).join('L');

function edgeSvg(edge, t) {
    const pts = edgePoints(rects[edge.from], rects[edge.to]);
    const [x, y] = pts.at(-1), [px, py] = pts.at(-2);
    const dx = Math.sign(x - px), dy = Math.sign(y - py), size = 8, half = size * .6;
    const bx = x - dx * size, by = y - dy * size;
    const color = edge.kind === 'main' ? t.main : edge.kind === 'stop' ? t[outcome[edge.to]] : t.soft;
    const dash = edge.kind === 'stop' ? ' stroke-dasharray="6 5"' : edge.kind === 'read' ? ' stroke-dasharray="0.5 9"' : '';
    let start = pts[0], back = '';
    if (edge.both) {
        // a two-way line: shorten its start too and put an arrowhead there, pointing back
        const [sx, sy] = pts[0], [nx, ny] = pts[1];
        const ex = Math.sign(sx - nx), ey = Math.sign(sy - ny);
        const cx = sx - ex * size, cy = sy - ey * size;
        start = [cx, cy];
        back = `<path d="M${sx} ${sy}L${cx + ey * half} ${cy + ex * half}L${cx - ey * half} ${cy - ex * half}Z" fill="${color}"/>`;
    }
    const line = 'M' + [start, ...pts.slice(1, -1), [bx, by]].map(p => p.join(' ')).join('L');
    let out = `<path d="${line}" fill="none" stroke="${color}" stroke-width="2"${dash}${edge.kind === 'read' ? ' stroke-linecap="round"' : ''}/>`;
    out += `<path d="M${x} ${y}L${bx + dy * half} ${by + dx * half}L${bx - dy * half} ${by - dx * half}Z" fill="${color}"/>` + back;
    if (edge.label) {
        const [[x1, y1], [x2, y2]] = pts;
        const mx = (x1 + x2) / 2, my = (y1 + y2) / 2;
        out += x1 === x2
            ? `<text x="${mx + 8}" y="${my + 5}" fill="${t.soft}" font-size="13" ${font}>${edge.label}</text>`
            : `<text x="${mx}" y="${my - 8}" fill="${t.soft}" font-size="13" text-anchor="middle" ${font}>${edge.label}</text>`;
    }
    return out;
}

function boxSvg(n, t) {
    const r = rects[n.id], end = outcome[n.id], color = end ? t[end] : t.soft;
    const stroke = end ? color : t.line, tile = 32, ty = r.y + (r.h - tile) / 2, tx = r.x + 14, text = tx + tile + 12;
    // icon tile on the left, title and note beside it; the tile is the only filled shape on a card
    return `<rect x="${r.x}" y="${r.y}" width="${r.w}" height="${r.h}" rx="14" fill="none" stroke="${stroke}" stroke-width="1.5"/>`
        + `<rect x="${tx}" y="${ty}" width="${tile}" height="${tile}" rx="9" fill="${color}26"/>`
        + `<g transform="translate(${tx + 6} ${ty + 6}) scale(${20 / 24})" fill="none" stroke="${color}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${icons[n.id]}</g>`
        + `<text x="${text}" y="${r.y + 32}" fill="${t.ink}" font-size="15" font-weight="600" ${font}>${esc(n.title)}</text>`
        + `<text x="${text}" y="${r.y + 51}" fill="${t.soft}" font-size="12.5" ${font}>${esc(n.note)}</text>`;
}

// legend entries are outlined pills, like the status chips in eureka
function pill(x, y, label, mark, color, t) {
    const w = 42 + label.length * 7;
    return [w, `<rect x="${x}" y="${y - 14}" width="${w}" height="28" rx="14" fill="none" stroke="${color}88"/>`
        + mark(x + 17) + `<text x="${x + 32}" y="${y + 4.5}" fill="${t.soft}" font-size="12.5" ${font}>${label}</text>`];
}

// a hairline box with a small spaced-capital label on top, holding a row of pills
function labeledBox(x, y, label, pills, t) {
    let px = x + boxPad, inner = '';
    const cy = y + boxPad + labelH + pillH / 2;
    for (const [text, mark, color] of pills) {
        const [w, svg] = pill(px, cy, text, mark(cy), color, t);
        inner += svg; px += w + 8;
    }
    const w = px - 8 + boxPad - x;
    return [w, `<rect x="${x}" y="${y}" width="${w}" height="${labeledH}" rx="14" fill="none" stroke="${t.line}"/>`
        + `<text x="${x + boxPad + 2}" y="${y + boxPad + 9}" fill="${t.soft}" font-size="11" font-weight="700" letter-spacing="1.5" ${font}>${label}</text>` + inner];
}

const outcomePills = t => [['answer', 'reply', 'Answered'], ['prepared', 'ready', 'Preset answer'], ['refused', 'refuse', 'Off topic'], ['unsure', 'unsure', 'Not on my pages'], ['offline', 'offline', 'PC is off']]
    .map(([key, icon, label]) => [label, cy => cx => `<g transform="translate(${cx - 7} ${cy - 7}) scale(${14 / 24})" fill="none" stroke="${t[key]}" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">${icons[icon]}</g>`, t[key]]);

// the same three line kinds and words as the site's key
const keyPills = t => [['', 'Normal route', t.main], ['4 3', 'Ends another way', t.soft], ['2 3', 'Retrieval', t.soft]]
    .map(([dash, label, color]) => [label, cy => cx => `<path d="M${cx - 6} ${cy}h14" stroke="${color}" stroke-width="2"${dash ? ` stroke-dasharray="${dash}"` : ''}/>`, t.line.slice(0, 7)]);

function render(t) {
    // the "runs on my pc" frame wraps the middle four columns, like the site's walk-home box;
    // a solid hairline with gaps cut where lines cross, so they read as passing over it
    const hx = colX(1) - 18, hy = top - 44, hw = colX(4) + colW + 18 - hx, hh = frameBottom - hy;
    const [keyW] = labeledBox(0, 0, 'KEY', keyPills(t), t);
    const [, key] = labeledBox(W - OP - padX - keyW, OP, 'KEY', keyPills(t), t);
    const [, outcomes] = labeledBox(padX, outY, 'OUTCOMES', outcomePills(t), t);
    return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">`
        + `<rect x="1" y="1" width="${W - 2}" height="${H - 2}" rx="20" fill="none" stroke="${t.line}"/>`
        + `<text x="${OP + padX}" y="${OP + headH / 2 + 8}" fill="${t.ink}" font-size="24" ${serif}>How a question is answered</text>`
        + key
        + `<g transform="translate(${OP} ${OP + headH})">`
        + `<mask id="frame-gap" maskUnits="userSpaceOnUse"><rect width="${width}" height="${innerH}" fill="#fff"/>`
        + edges.map(e => `<path d="${pathD(e)}" fill="none" stroke="#000" stroke-width="12"/>`).join('') + '</mask>'
        + `<rect x="${hx}" y="${hy}" width="${hw}" height="${hh}" rx="20" fill="none" stroke="${t.line}" stroke-opacity=".6" mask="url(#frame-gap)"/>`
        + `<text x="${hx + 18}" y="${hy + 25}" fill="${t.soft}" font-size="11.5" font-weight="700" letter-spacing="1.6" ${font}>RUNS ON MY PC</text>`
        + edges.map(e => edgeSvg(e, t)).join('')
        + nodes.map(n => boxSvg(n, t)).join('')
        + outcomes
        + '</g></svg>\n';
}

for (const [name, theme] of Object.entries(themes)) {
    writeFileSync(join(here, `how-it-works-${name}.svg`), render(theme));
}
console.log('wrote', Object.keys(themes).map(n => `how-it-works-${n}.svg`).join(', '));
