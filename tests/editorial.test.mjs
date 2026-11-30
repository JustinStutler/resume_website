import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { EDITORIAL_PAGES } from '../client/js/wiki/editorial.js';
import { background } from '../client/js/wiki/home-data.js';

const index = JSON.parse(await readFile(new URL('../client/vault/wiki-index.json', import.meta.url)));
const pages = Object.values(index.pages);
const bodyOf = async page => (await readFile(new URL('../client/' + page.path, import.meta.url), 'utf8'))
    .replace(/^---[\s\S]*?---/, '').replace(/^\s*# .*$/m, '').trim();

test('every editorial page has sections, and every section has visible content', async () => {
    for (const id of EDITORIAL_PAGES) {
        const children = pages.filter(p => p.parent === id);
        assert.ok(children.length > 0, id + ' has no sections');
        for (const child of children) assert.ok((await bodyOf(child)).length > 0, child.id + ' would render an empty section');
    }
});

test('career roles show the same years as the home timeline', () => {
    for (const child of pages.filter(p => p.parent === 'career' && p.id !== 'career-direction')) {
        const entry = background.find(e => e.id === child.id);
        assert.ok(entry && /^\d{4}( - \d{4})?$/.test(entry.years), child.id + ' needs a dated home timeline entry');
    }
});
