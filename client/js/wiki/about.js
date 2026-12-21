// How This Website Works: the moving diagram, with every step listed under it.
import { buildWalkthrough } from './walkthrough.js';

/** @returns {{ meta: { id: string, title: string }, body: HTMLElement }[]} */
export function buildAbout() {
    return [
        { meta: { id: 'follow', title: 'Interactive Visual Diagram' }, contents: { note: 'See it work' }, body: buildWalkthrough() }
    ];
}
