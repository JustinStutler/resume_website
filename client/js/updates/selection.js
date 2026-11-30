import { STORAGE_KEY, normalizeSelection, effectiveSelection } from './catalog.js';
let defaults;
export async function loadDefaults() {
    if (!defaults) defaults = fetch(new URL('../../updates.json', import.meta.url))
        .then(r => { if (!r.ok) throw new Error('Update configuration unavailable'); return r.json(); })
        .then(config => normalizeSelection(config.selected));
    return defaults;
}
export async function loadSelection() {
    const base = await loadDefaults();
    try {
        const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
        if (saved?.schemaVersion === 1 && saved.selected) return normalizeSelection({ ...base, ...saved.selected });
    } catch { /* Storage may be unavailable; use the tracked release defaults. */ }
    return { ...base };
}
export async function enabledUpdates() {
    try { return effectiveSelection(await loadSelection()); }
    catch { return effectiveSelection({}); } // A config outage preserves the original wiki.
}
