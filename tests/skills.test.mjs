import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { projects } from '../client/js/wiki/projects-data.js';
import { skillGroups, places, filterSkills, findSkill, skillsUsedIn, skillHref } from '../client/js/wiki/skills-data.js';
import { describeChoice, openSkills } from '../client/js/wiki/skills.js';

const index = JSON.parse(await readFile(new URL('../client/vault/wiki-index.json', import.meta.url)));
const names = groups => groups.flatMap(group => group.skills.map(skill => skill.name));

test('every skill points to real pages, and no skill is listed twice', () => {
    const all = names(skillGroups);
    assert.equal(new Set(all).size, all.length);
    for (const place of places) assert.ok(index.pages[place.id], place.id + ' is not a wiki page');
    for (const skill of skillGroups.flatMap(group => group.skills)) {
        assert.ok(skill.used.length, skill.name + ' belongs in `also` if it was used nowhere here');
        for (const id of skill.used) assert.ok(places.some(place => place.id === id), skill.name + ' -> ' + id);
    }
});

test('the skills on a project row agree with the skills page', () => {
    for (const project of projects) {
        assert.ok(skillsUsedIn(project.id).length, project.id + ' has no skills');
        for (const name of project.skills) assert.ok(findSkill(name)?.used.includes(project.id), project.id + ' shows ' + name);
    }
});

test('searching finds skills by name and by where they were used', () => {
    assert.deepEqual(names(filterSkills({ query: ' PYTOR ' })), ['PyTorch']);
    assert.ok(names(filterSkills({ query: 'connect 4' })).includes('Reinforcement learning'));
    assert.deepEqual(filterSkills({ query: 'yolo' }).flatMap(group => group.also), ['YOLO']);
    assert.deepEqual(filterSkills({ query: 'zzz' }), []);
});

test('picking a project leaves exactly its skills', () => {
    for (const { id } of places) assert.deepEqual(names(filterSkills({ place: id })), skillsUsedIn(id));
    assert.deepEqual(names(filterSkills({ place: 'house-prices', query: 'boost' })), ['XGBoost', 'CatBoost']);
    assert.deepEqual(filterSkills(), skillGroups);
});

test('the status line describes the current choice', () => {
    const describe = choice => describeChoice({ query: '', place: null, ...choice }, filterSkills(choice));
    assert.match(describe({}), /^Pick a skill/);
    assert.equal(describe({ query: 'pytorch' }), '1 skill matching “pytorch”.');
    assert.equal(describe({ query: 'zzz' }), 'No skills match “zzz”.');
    assert.match(describe({ place: 'senior-capstone' }), /^\d+ skills used in Full-stack senior capstone\.$/);
});

test('a skill link survives characters such as * and /', () => {
    for (const name of ['A* search', 'HTML/CSS', 'Retrieval (RAG)']) {
        assert.equal(new URLSearchParams(skillHref(name).split('?')[1]).get('skill'), name);
    }
});

test('searching for a skill opens its projects without a click', () => {
    const open = (query, skill = null) => openSkills({ query, skill }, filterSkills({ query }));
    assert.deepEqual(open('pytorch'), ['PyTorch']);
    assert.deepEqual(open('boost'), ['XGBoost', 'CatBoost']);
    assert.deepEqual(open(''), []);
    assert.deepEqual(open('e'), [], 'a broad search stays a plain list');
    assert.deepEqual(open('connect 4'), [], 'a project search lists its skills');
    assert.deepEqual(open('boost', 'XGBoost'), ['XGBoost']);
});
