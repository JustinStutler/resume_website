import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile, access } from 'node:fs/promises';
import { profile, background, bio } from '../client/js/wiki/home-data.js';

const index = JSON.parse(await readFile(new URL('../client/vault/wiki-index.json', import.meta.url)));
const pageIds = new Set(Object.values(index.pages).map(p => p.id));
const startYear = years => Number(years.slice(0, 4));

test('home background lists every school and role, newest first, with real assets', async () => {
    const expected = Object.values(index.pages)
        .filter(p => (p.parent === 'academics' && p.id.startsWith('education-')) || ['magmutual-insurance', 'piehole'].includes(p.id))
        .map(p => p.id).sort();
    assert.deepEqual(background.map(e => e.id).sort(), expected);
    for (let i = 1; i < background.length; i++) {
        assert.ok(startYear(background[i - 1].years) >= startYear(background[i].years), background[i].id + ' is out of order');
    }
    for (const entry of background) {
        assert.match(entry.years, /^\d{4}( - \d{4})?$/, 'years use the ASCII hyphen range convention');
        if (entry.kind === 'school') assert.equal(entry.photo?.fit, 'contain', entry.id + ' shows its school logo');
        if (entry.photo) await access(new URL('../client/' + entry.photo.src, import.meta.url));
    }
});

test('home copy honours the confirmed academic corrections', () => {
    const text = background.map(e => e.text).join(' ') + ' ' + bio;
    assert.doesNotMatch(text, /GPA|expected/i, 'GPA belongs on Academics; graduate degree is never "expected"');
    assert.equal(background.find(e => e.id === 'education-milton-high-school').years, '2014 - 2018');
    assert.equal(background.find(e => e.id === 'education-kennesaw-state-university').years, '2019 - 2021');
    assert.equal(background.find(e => e.id === 'education-university-of-north-georgia').years, '2019');
});

test('every home link resolves to a wiki page, local file, or external profile', async () => {
    for (const entry of background) {
        for (const [, target] of entry.text.matchAll(/\]\(([^)]+)\)/g)) {
            assert.ok(pageIds.has(target.replace('#/wiki/', '')), target + ' is not a wiki page');
        }
    }
    await access(new URL('../client/' + profile.portrait.src, import.meta.url));
    for (const link of profile.links) {
        if (link.href.startsWith('pdfs/')) await access(new URL('../client/' + link.href, import.meta.url));
        else assert.match(link.href, /^(https:\/\/|mailto:)/);
    }
});

test('home copy is written as a graduate', () => {
    const text = [profile.tagline, bio, ...background.map(e => e.text)].join(' ');
    assert.doesNotMatch(text, /\b(pursuing|graduate student|currently|recent projects)\b/i);
    assert.match(bio, /holds an M\.S\. in Data Intelligence/);
});

test('the email button copies the address and keeps mailto as the fallback', () => {
    const email = profile.links.find(link => link.kind === 'email');
    assert.equal(email.href, 'mailto:' + email.copy);
    assert.match(email.label, /copy/i);
});

test('robots rules turn away AI training crawlers but allow search engines and AI search tools', async () => {
    const robots = await readFile(new URL('../client/robots.txt', import.meta.url), 'utf8');
    const [aiGroup, rest] = robots.split('User-agent: *');
    for (const bot of ['GPTBot', 'ClaudeBot', 'Google-Extended', 'CCBot']) assert.match(aiGroup, new RegExp('^User-agent: ' + bot + '$', 'm'));
    for (const bot of ['ChatGPT-User', 'OAI-SearchBot', 'Claude-User', 'Claude-SearchBot', 'PerplexityBot', 'Perplexity-User']) assert.ok(!aiGroup.includes(bot), bot + ' must not be blocked');
    assert.match(aiGroup, /^Disallow: \/$/m);
    assert.match(rest, /Allow: \//);
    const headers = await readFile(new URL('../client/_headers', import.meta.url), 'utf8');
    assert.match(headers, /X-Robots-Tag: noai, noimageai/);
});

test('static home title matches the approved home title', async () => {
    const html = await readFile(new URL('../client/index.html', import.meta.url), 'utf8');
    assert.equal(html.match(/<title>(.*?)<\/title>/)[1], 'Justin Stutler · AI Engineer');
});
