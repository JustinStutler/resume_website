import { updates, STORAGE_KEY, effectiveSelection, releaseConfig } from './catalog.js';
import { loadDefaults, loadSelection } from './selection.js';

const form = document.getElementById('update-form');
const rows = document.getElementById('update-rows');
const status = document.getElementById('update-status');
const inputs = new Map();
let selected;
function paint() {
    const effective = effectiveSelection(selected);
    for (const update of updates) {
        const { checkbox, state } = inputs.get(update.id);
        checkbox.checked = selected[update.id];
        state.textContent = !selected[update.id] ? 'Excluded' : effective[update.id] ? 'Included' : 'Requires timeline';
    }
}
try {
    selected = await loadSelection();
    for (const update of updates) {
        const row = document.createElement('tr');
        const cell = document.createElement('td');
        const checkbox = document.createElement('input'); checkbox.type = 'checkbox'; checkbox.id = update.id;
        checkbox.addEventListener('change', () => {
            selected[update.id] = checkbox.checked;
            paint(); status.textContent = 'Unsaved changes. Save to update your browser preview.';
        });
        cell.append(checkbox);
        const description = document.createElement('td');
        const label = document.createElement('label'); label.htmlFor = update.id; label.textContent = update.title;
        const detail = document.createElement('p'); detail.textContent = update.description;
        description.append(label, detail);
        const version = document.createElement('td'); version.textContent = update.version;
        const state = document.createElement('td');
        inputs.set(update.id, { checkbox, state });
        row.append(cell, description, version, state); rows.append(row);
    }
    paint(); status.textContent = 'Your current selection is loaded.';
    form.addEventListener('submit', e => {
        e.preventDefault();
        try { localStorage.setItem(STORAGE_KEY, JSON.stringify(releaseConfig(selected))); status.textContent = 'Saved. Open academics preview to see your selection.'; }
        catch { status.textContent = 'Browser storage is unavailable. Export your selection to keep it.'; }
    });
    document.getElementById('reset-updates').addEventListener('click', async () => {
        selected = { ...await loadDefaults() }; paint();
        try { localStorage.removeItem(STORAGE_KEY); status.textContent = 'Reset and saved the release defaults.'; }
        catch { status.textContent = 'Defaults restored in this table; browser storage is unavailable.'; }
    });
    document.getElementById('export-updates').addEventListener('click', () => {
        const blob = new Blob([JSON.stringify(releaseConfig(selected), null, 2) + '\n'], { type: 'application/json' });
        const url = URL.createObjectURL(blob); const a = document.createElement('a');
        a.href = url; a.download = 'updates.json'; a.click(); setTimeout(() => URL.revokeObjectURL(url), 1000);
        status.textContent = 'Exported current checkbox selections as updates.json. Browser preview is saved separately.';
    });
} catch {
    status.textContent = 'Could not load the release configuration. Reload this page to try again.';
    form.querySelectorAll('button').forEach(b => b.disabled = true);
}
