import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { updates, effectiveSelection, normalizeSelection, releaseConfig } from '../client/js/updates/catalog.js';
import { schools } from '../client/js/wiki/academics-data.js';

test('all selections preserve choices and enforce timeline dependencies', () => {
    for (let mask = 0; mask < 2 ** updates.length; mask++) {
        const selected = Object.fromEntries(updates.map((u, i) => [u.id, !!(mask & (1 << i))]));
        const effective = effectiveSelection(selected);
        assert.equal(effective['academics-timeline'], selected['academics-timeline']);
        assert.equal(effective['school-photos'], selected['academics-timeline'] && selected['school-photos']);
        assert.equal(effective['academic-facts'], selected['academics-timeline'] && selected['academic-facts']);
        assert.equal(effective['projects-overview'], selected['projects-overview']);
        assert.equal(effective['home-overview'], selected['home-overview']);
        assert.equal(effective['editorial-pages'], selected['editorial-pages']);
        assert.deepEqual(releaseConfig(selected).selected, selected);
    }
});

test('invalid values cannot silently enable a module', () => {
    assert.deepEqual(normalizeSelection({ 'academics-timeline': 'false', 'school-photos': 1, unknown: true }),
        Object.fromEntries(updates.map(u => [u.id, false])));
});

test('release versions match the registered modules', async () => {
    const config = JSON.parse(await readFile(new URL('../client/updates.json', import.meta.url)));
    assert.deepEqual(config, releaseConfig(config.selected));
});

test('every chronological stop has a wiki record and a local PNG logo with attribution', async () => {
    const manifest = JSON.parse(await readFile(new URL('../client/vault/wiki-index.json', import.meta.url)));
    const pages = Object.values(manifest.pages);
    assert.equal(schools.length, 5);
    assert.equal(schools[0].id, 'education-usf-graduate');
    assert.equal(schools.at(-1).id, 'education-milton-high-school');
    for (const school of schools) {
        assert.ok(pages.some(p => p.id === school.id));
        const bytes = await readFile(new URL('../client/' + school.logo.src, import.meta.url));
        assert.equal(bytes.readUInt32BE(0), 0x89504e47, school.id + ' logo is a PNG');
        assert.ok(school.logo.author && school.logo.source && school.logo.licenseUrl);
    }
});
