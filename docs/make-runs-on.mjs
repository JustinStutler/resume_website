// builds docs/runs-on-{dark,light}.svg from the about page's parts list, in the same look as the
// how-it-works diagram. run: node docs/make-runs-on.mjs
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { themes, esc, font, serif } from './diagram-style.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const wiki = join(here, '..', 'client', 'js', 'wiki');
const load = file => import('data:text/javascript,' + encodeURIComponent(readFileSync(join(wiki, file), 'utf8')));

// about-data.js imports nothing, so it loads straight from its text like walkthrough-data.js
const { parts } = await load('about-data.js');
const iconSrc = readFileSync(join(wiki, 'walk-diagram.js'), 'utf8');
const icons = Object.fromEntries([...iconSrc.matchAll(/^\s{4}(\w+): '(.+)',?$/gm)].map(m => [m[1], m[2]]));

// one diagram color per part, in reading order, so neighbours never match
const tint = ['prepared', 'answer', 'unsure', 'offline'];

const cardW = 250, gapX = 64, pad = 28, top = 20, textW = 34, chipH = 26, chipGap = 8;
const chipW = label => 34 + label.length * 6.2;   // room for the dot

function wrap(text, max) {
    const lines = [''];
    for (const word of text.split(' ')) {
        const line = lines.at(-1);
        if (line && (line + ' ' + word).length > max) lines.push(word);
        else lines[lines.length - 1] = line ? line + ' ' + word : word;
    }
    return lines;
}

// tools become chips, wrapped onto as many rows as the card needs
function chipRows(tools) {
    const rows = [[]];
    let used = 0;
    for (const label of tools.split(', ')) {
        const w = chipW(label);
        if (rows.at(-1).length && used + w > cardW - 36) { rows.push([]); used = 0; }
        rows.at(-1).push(label);
        used += w + chipGap;
    }
    return rows;
}

const layouts = parts.map(part => ({ part, lines: wrap(part.text, textW), chips: chipRows(part.tools) }));
const textTop = 72, lineH = 19;
const cardH = Math.max(...layouts.map(l => textTop + l.lines.length * lineH + 16 + l.chips.length * (chipH + chipGap) + 10));
const width = pad * 2 + parts.length * cardW + (parts.length - 1) * gapX;
const height = top * 2 + cardH;

function card({ part, lines, chips }, i, t) {
    const x = pad + i * (cardW + gapX), y = top, color = t[tint[i]];
    let out = `<rect x="${x}" y="${y}" width="${cardW}" height="${cardH}" rx="14" fill="none" stroke="${t.line}" stroke-width="1.5"/>`
        + `<rect x="${x + 18}" y="${y + 18}" width="32" height="32" rx="9" fill="${color}26"/>`
        + `<g transform="translate(${x + 24} ${y + 24}) scale(${20 / 24})" fill="none" stroke="${color}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${icons[part.icon]}</g>`
        // title sits beside the icon tile
        + `<text x="${x + 62}" y="${y + 39}" fill="${t.ink}" font-size="15" font-weight="600" ${font}>${esc(part.title)}</text>`;
    lines.forEach((line, n) => {
        out += `<text x="${x + 18}" y="${y + textTop + 8 + n * lineH}" fill="${t.soft}" font-size="13" ${font}>${esc(line)}</text>`;
    });
    // chips sit on the card's bottom edge so every card lines up
    const firstRow = y + cardH - 14 - chips.length * (chipH + chipGap) + chipGap;
    chips.forEach((row, r) => {
        let cx = x + 18;
        for (const label of row) {
            const w = chipW(label), cy = firstRow + r * (chipH + chipGap);
            // outlined pill with a dot in the card's color, like the site's skill chips
            out += `<rect x="${cx}" y="${cy}" width="${w}" height="${chipH}" rx="13" fill="none" stroke="${color}88"/>`
                + `<circle cx="${cx + 14}" cy="${cy + chipH / 2}" r="3.5" fill="${color}"/>`
                + `<text x="${cx + 24}" y="${cy + 17}" fill="${t.soft}" font-size="12" ${font}>${esc(label)}</text>`;
            cx += w + chipGap;
        }
    });
    return out;
}

function arrow(i, t) {
    const x1 = pad + (i + 1) * cardW + i * gapX + 10, x2 = x1 + gapX - 20, y = top + cardH / 2;
    return `<path d="M${x1} ${y}H${x2 - 8}" stroke="${t.main}" stroke-width="2"/>`
        + `<path d="M${x2} ${y}L${x2 - 8} ${y - 5}L${x2 - 8} ${y + 5}Z" fill="${t.main}"/>`;
}

// one big frame with a serif title, like the site's about page
const OP = 18, headH = 64, W = width + OP * 2, H = OP + headH + height + OP - top;
function render(t) {
    return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">`
        + `<rect x="1" y="1" width="${W - 2}" height="${H - 2}" rx="20" fill="none" stroke="${t.line}"/>`
        + `<text x="${OP + pad}" y="${OP + 34}" fill="${t.ink}" font-size="24" ${serif}>What it runs on</text>`
        + `<g transform="translate(${OP} ${OP + headH - top})">`
        + layouts.map((l, i) => card(l, i, t)).join('')
        + parts.slice(1).map((_, i) => arrow(i, t)).join('')
        + '</g></svg>\n';
}

for (const [name, theme] of Object.entries(themes)) writeFileSync(join(here, `runs-on-${name}.svg`), render(theme));
console.log('wrote', Object.keys(themes).map(n => `runs-on-${n}.svg`).join(', '), `${W}x${H}`);
