// The timing of one situation's run, kept apart from the page so it can be tested on its own.
// A run is one unbroken animation in two halves:
//   forward - the dot rests in a box, travels the line to the next box at one steady speed,
//             rests there, and so on until the box the situation ends in, which it holds
//   back    - it then retraces the same lines to your question, a little faster, putting each
//             line and box out as it passes, so the next run starts from a clean diagram
import { scenarios } from './walkthrough-data.js';

export const DOT_SPEED = 0.36;          // px per ms along a line, forward
export const BACK_SPEED = 0.6;          // px per ms on the way back
export const REST_MS = 520;             // time in each box on the way
export const READ_MS = 2400;            // time in a box that pulls sections from the index, so the pull can be watched
export const READ_SHARE = 0.65;         // part of READ_MS spent drawing the pull along its line
export const END_MS = 1000;             // the last box stays lit this long before the dot goes back
export const BACK_REST_MS = 140;        // a short pass through each box on the way back
const MIN_TRAVEL_MS = 260;

// The situation a box shows when it is clicked: the one it is most about.
const SCENARIO_OF_BOX = {
    question: 'answered', prepared: 'prepared', ready: 'prepared', scope: 'off-topic', refuse: 'off-topic',
    search: 'answered', wiki: 'answered', write: 'answered', reply: 'answered', unsure: 'unknown', offline: 'offline'
};

export const scenarioIndexOf = boxId => scenarios.findIndex(s => s.id === SCENARIO_OF_BOX[boxId]);

const travelMs = (length, speed) => Math.max(MIN_TRAVEL_MS, length / speed);

/**
 * The phases of a run, in order. Forward: a rest at each step's box, with a travel phase before
 * every step that arrives by a line. Back: the same travels in reverse (`back: true`), each
 * followed by a short rest in the box it returns to. A travel's `step` is always the step its
 * line leads to, so a back travel along that line has the same `step` as the forward one.
 * `lengthOf(edgeId)` gives a line's drawn length in px.
 * @returns {{ kind: 'rest'|'travel', step: number, via?: string, ms: number, back?: boolean }[]}
 */
export function buildRoute(scenario, lengthOf) {
    const last = scenario.steps.length - 1;
    const forward = [], back = [];
    scenario.steps.forEach((step, i) => {
        if (step.via) forward.push({ kind: 'travel', step: i, via: step.via, ms: travelMs(lengthOf(step.via), DOT_SPEED) });
        const ms = i === last ? END_MS : step.uses ? READ_MS : REST_MS;
        forward.push({ kind: 'rest', step: i, ms });
    });
    for (let i = last; i > 0; i--) {
        const { via } = scenario.steps[i];
        back.push({ kind: 'travel', step: i, via, ms: travelMs(lengthOf(via), BACK_SPEED), back: true });
        back.push({ kind: 'rest', step: i - 1, ms: BACK_REST_MS, back: true });
    }
    return [...forward, ...back];
}

/** Where a run is `elapsed` ms in: the phase, and how far through it (0 to 1). Past the end it stays on the last. */
export function phaseAt(phases, elapsed) {
    let start = 0;
    for (let i = 0; i < phases.length; i++) {
        const { ms } = phases[i];
        if (elapsed < start + ms) return { index: i, phase: phases[i], t: Math.max(0, (elapsed - start) / ms) };
        start += ms;
    }
    return { index: phases.length - 1, phase: phases.at(-1), t: 1, done: true };
}

/** How far along its line the dot is: forward runs from the start, back from the end. */
export const linePosition = (phase, t) => (phase.back ? 1 - t : t);

export const READ_PULSES = 2;           // one trip down the search-index line with the question, one back up with the sections

// How far through the pulling a forward rest at the reading step is (0 to 1), or null outside it.
function pullProgress(phase, t, readStep) {
    if (phase.step !== readStep || phase.back || phase.kind !== 'rest') return null;
    return Math.min(t / READ_SHARE, 1);
}

/**
 * How much of the search-index line is drawn: none before the search, drawn by the dot's first
 * trip down during the forward rest there, kept as part of the trail once the dot has moved on,
 * and gone again once the dot has come back to the search box.
 */
export function readShare(phase, t, readStep) {
    if (phase.step > readStep) return 1;
    const pull = pullProgress(phase, t, readStep);
    return pull === null ? 0 : Math.min(pull * READ_PULSES, 1);
}

/**
 * Where the dot on the search-index line is, as a share of the line from the search box (0) to
 * the index (1), or null when it is not moving: down on even trips, back up on odd ones.
 */
export function pulseAt(phase, t, readStep) {
    const pull = pullProgress(phase, t, readStep);
    if (pull === null || pull >= 1) return null;
    const trip = Math.floor(pull * READ_PULSES);
    const along = (pull * READ_PULSES) % 1;
    const eased = along * along * (3 - 2 * along);
    return trip % 2 === 0 ? eased : 1 - eased;
}

/** True while the index is being searched: the only time its box is lit. */
export const indexLit = (phase, readStep) => phase.kind === 'rest' && !phase.back && phase.step === readStep;

export const routeLength = phases => phases.reduce((sum, { ms }) => sum + ms, 0);
