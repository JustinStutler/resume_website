// The steps of the situation playing above, numbered, under the diagram. One card per situation,
// but only the playing one is shown, and it follows the dot box by box.
import { scenarios } from './walkthrough-data.js';
import { pathColor, walkIcon } from './walk-diagram.js';
import { node } from './project-parts.js';

function buildShows({ quote, pages }) {
    if (quote) return node('p', 'walk-step-quote', quote);
    const list = node('ul', 'walk-pages');
    for (const page of pages) {
        const item = node('li', page.picked ? 'is-picked' : '', page.name);
        if (page.picked) item.append(node('span', '', 'best match'));
        list.append(item);
    }
    return list;
}

// Each part of a step is a direct child of its item, so every row of the list can share the same
// columns (number, title and text, example) through a subgrid and they line up down the list.
function buildStep(step, i, onClick) {
    const item = node('li', 'walk-step');
    item.tabIndex = 0;
    item.setAttribute('role', 'button');
    item.setAttribute('aria-label', 'Show step ' + (i + 1) + ': ' + step.title);
    item.append(node('span', 'walk-step-num', String(i + 1)), node('strong', 'walk-step-title', step.title),
        node('p', 'walk-step-text', step.text), buildShows(step.shows));
    item.addEventListener('click', onClick);
    item.addEventListener('keydown', event => {
        if (event.key !== 'Enter' && event.key !== ' ') return;
        event.preventDefault();
        onClick();
    });
    return item;
}

function buildCard(scenario, index, onStep) {
    const card = node('article', 'walk-steps-card');
    card.style.setProperty('--node', pathColor(scenario));
    card.dataset.scenario = String(index);
    card.hidden = index !== 0;
    const head = node('div', 'walk-steps-head');
    const name = node('h3', 'walk-steps-name');
    name.innerHTML = walkIcon(scenario.steps.at(-1).at);
    name.append(scenario.label);
    head.append(name);
    const list = node('ol', 'walk-steps-list');
    const items = scenario.steps.map((step, i) => buildStep(step, i, () => onStep(index, i)));
    list.append(...items);
    card.append(head, list);
    return { card, items };
}

/** @param {(scenario: number, step: number) => void} onStep called when a step is clicked, or pressed with Enter or Space */
export function buildSteps(onStep) {
    const root = node('div', 'walk-steps');
    const cards = scenarios.map((scenario, i) => buildCard(scenario, i, onStep));
    root.append(...cards.map(({ card }) => card));
    /**
     * Mirrors the diagram: only the playing situation's card is shown; in it, the step whose box
     * is lit (`here`, -1 while the dot is between boxes) is highlighted, and the rail between two
     * numbers is lit exactly when the diagram's line between those boxes is (`litTo`: the lines
     * into steps 1..litTo are lit). `frozen` says the diagram is stopped on `here`.
     */
    const mark = (scenario, here, litTo, frozen = false) => {
        cards.forEach(({ card, items }, i) => {
            const playing = i === scenario;
            card.classList.toggle('is-playing', playing);
            card.classList.toggle('is-frozen', playing && frozen);
            card.hidden = !playing;
            items.forEach((item, j) => {
                item.classList.toggle('is-here', playing && j === here);
                item.classList.toggle('is-past', playing && j <= litTo && j !== here);
                item.classList.toggle('is-trail', playing && j + 1 <= litTo);
                item.setAttribute('aria-pressed', String(playing && frozen && j === here));
            });
        });
    };
    return { root, mark };
}
