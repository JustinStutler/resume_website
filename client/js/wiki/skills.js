// Skills page: search, or pick a project, to narrow the skills; pick a skill to see where it was used.
// Rendered inside the editorial layout, so it keeps the same contents column as the other pages.
import { skillGroups, places, filterSkills, findPlace, findSkill, skillsUsedIn } from './skills-data.js';
import { node } from './project-parts.js';
import { sectionIcon } from './icons.js';

const MAX_OPEN = 4;
const plural = (count, word) => count + ' ' + word + (count === 1 ? '' : 's');

// The address holds the current choice, so a skill or project view can be linked to.
function readChoice() {
    const params = new URLSearchParams(location.hash.split('?')[1] || '');
    return {
        query: '',
        skill: findSkill(params.get('skill') || '')?.name || null,
        place: findPlace(params.get('project'))?.id || null
    };
}
function saveChoice({ skill, place }) {
    const params = new URLSearchParams();
    if (skill) params.set('skill', skill);
    if (place) params.set('project', place);
    const query = params.toString();
    history.replaceState(history.state, '', '#/wiki/skills' + (query ? '?' + query : ''));
}

/** What the current choice shows, in words. */
export function describeChoice({ query, place }, groups) {
    const count = groups.reduce((sum, group) => sum + group.skills.length + group.also.length, 0);
    const search = query.trim();
    if (!search && !place) return 'Pick a skill to see where I used it, or a project to see what went into it.';
    if (!count) return 'No skills match' + (search ? ' “' + search + '”' : '') + '.';
    return plural(count, 'skill') + (place ? ' used in ' + findPlace(place).title : '') + (search ? ' matching “' + search + '”' : '') + '.';
}

/** Names of the skills whose projects are listed: the picked one, or the few a search names. */
export function openSkills({ query, skill }, groups) {
    if (skill) return [skill];
    const search = query.trim().toLowerCase();
    if (!search) return [];
    const named = groups.flatMap(group => group.skills).map(({ name }) => name).filter(name => name.toLowerCase().includes(search));
    return named.length <= MAX_OPEN ? named : [];
}

// Projects are square-cornered tiles with a picture, so they never look like a skill.
function placeTile(tag, place, note) {
    const tile = node(tag, 'place-tile');
    const picture = node('span', 'place-picture' + (place.isProject ? ' place-picture-project' : ''));
    if (place.picture) {
        const img = node('img');
        img.src = place.picture; img.alt = ''; img.loading = 'lazy';
        picture.append(img);
    } else picture.innerHTML = sectionIcon(place.icon);
    const words = node('span', 'place-words');
    words.append(node('span', 'place-title', place.title), node('span', 'place-note', note));
    tile.append(picture, words);
    return tile;
}

function usedIn(skill) {
    const box = node('div', 'skill-used');
    box.append(node('p', '', 'Where I used ' + skill.name));
    const list = node('ul');
    for (const id of skill.used) {
        const place = findPlace(id);
        const item = node('li');
        const link = placeTile('a', place, place.context);
        link.href = '#/wiki/' + id;
        item.append(link);
        list.append(item);
    }
    box.append(list);
    return box;
}

/**
 * @returns {{ controls: HTMLElement, sections: { meta: { id: string, title: string }, body: HTMLElement }[], start: () => void }}
 */
export function buildSkills() {
    let choice = readChoice();
    const controls = node('div', 'skill-controls');
    const search = node('input', 'skill-search');
    search.type = 'search';
    search.placeholder = 'Search a skill or project';
    search.setAttribute('aria-label', 'Search skills and projects');
    search.autocomplete = 'off';
    const filters = node('div', 'skill-places');
    filters.setAttribute('role', 'group');
    filters.setAttribute('aria-label', 'Show the skills used in');
    const status = node('p', 'skill-status');
    status.setAttribute('role', 'status');
    const clear = node('button', 'skill-clear', 'Show all');
    clear.type = 'button';
    const summary = node('div', 'skill-summary');
    const open = node('a', 'skill-open');
    summary.append(status, open, clear);

    const update = change => { choice = { ...choice, ...change }; saveChoice(choice); paint(); };

    const placeButtons = places.map(place => {
        const button = placeTile('button', place, plural(skillsUsedIn(place.id).length, 'skill'));
        button.type = 'button';
        button.addEventListener('click', () => update({ place: choice.place === place.id ? null : place.id, skill: null }));
        filters.append(button);
        return { button, id: place.id };
    });
    search.addEventListener('input', () => update({ query: search.value, skill: null }));
    clear.addEventListener('click', () => { search.value = ''; update({ query: '', place: null, skill: null }); search.focus(); });
    controls.append(search, node('p', 'skill-label', 'Or pick a project'), filters, summary);

    const sections = skillGroups.map(group => {
        const body = node('div', 'skill-group');
        const chips = node('ul', 'skill-chips');
        const detail = node('div', 'skill-detail');
        detail.setAttribute('aria-live', 'polite');
        const buttons = group.skills.map(skill => {
            const item = node('li');
            const button = node('button', 'skill-chip', skill.name);
            button.type = 'button';
            button.addEventListener('click', () => update({ skill: choice.skill === skill.name ? null : skill.name }));
            item.append(button); chips.append(item);
            return { item, button, skill };
        });
        const also = node('p', 'skill-also');
        body.append(chips, detail, also);
        return { meta: { id: 'skills-' + group.id, title: group.title }, contents: { note: plural(group.skills.length + group.also.length, 'skill') }, body, group, buttons, detail, also };
    });

    function paintSection({ body, group, buttons, detail, also }, shown, openNames) {
        const section = body.closest('section');
        if (section) section.hidden = !shown;
        const names = new Set(shown?.skills.map(skill => skill.name));
        for (const { item, button, skill } of buttons) {
            item.hidden = !names.has(skill.name);
            button.setAttribute('aria-pressed', String(choice.skill === skill.name));
        }
        const opened = group.skills.filter(skill => openNames.includes(skill.name) && names.has(skill.name));
        detail.replaceChildren(...opened.map(usedIn));
        also.textContent = shown?.also.length ? 'Also used in other work: ' + shown.also.join(', ') : '';
    }

    function paint() {
        const groups = filterSkills(choice);
        const openNames = openSkills(choice, groups);
        for (const section of sections) paintSection(section, groups.find(g => g.id === section.group.id), openNames);
        for (const { button, id } of placeButtons) button.setAttribute('aria-pressed', String(choice.place === id));
        status.textContent = describeChoice(choice, groups);
        clear.hidden = !choice.query.trim() && !choice.place;
        open.hidden = !choice.place;
        if (choice.place) { open.href = '#/wiki/' + choice.place; open.textContent = 'Open the page'; }
        controls.dispatchEvent(new Event('skills-change', { bubbles: true }));
    }

    const start = () => {
        paint();
        if (!choice.skill) return;
        const picked = sections.find(({ group }) => group.skills.some(skill => skill.name === choice.skill));
        picked?.body.closest('section')?.scrollIntoView({ block: 'start', behavior: 'instant' });
    };
    return { controls, sections, start };
}
