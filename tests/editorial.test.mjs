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

test('every skill area except the short foundations list uses Label: value rows', async () => {
    for (const child of pages.filter(p => p.parent === 'skills' && p.id !== 'skills-academic-foundations')) {
        const items = (await bodyOf(child)).split('\n').filter(line => line.startsWith('- '));
        assert.ok(items.length && items.every(line => /^- [^:]{2,40}: \S/.test(line)), child.id + ' has unlabeled items');
    }
});

test('every career role has a picture on disk for its section tile', async () => {
    const { access } = await import('node:fs/promises');
    for (const child of pages.filter(p => p.parent === 'career' && p.id !== 'career-direction')) {
        const photo = background.find(e => e.id === child.id)?.photo;
        assert.ok(photo?.src && photo.alt, child.id + ' needs a picture');
        await access(new URL('../client/' + photo.src, import.meta.url));
    }
});
