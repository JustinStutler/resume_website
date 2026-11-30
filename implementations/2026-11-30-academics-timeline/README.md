# Academics release 1.0.0

## Review the changes

Serve the frontend from the repository root:

```powershell
python -m http.server 8765 --bind 127.0.0.1 --directory client
```

Open <http://127.0.0.1:8765/updates.html> for the checkbox table, or
<http://127.0.0.1:8765/index.html#/wiki/academics> for the timeline.

Save preview selection applies to this browser and origin. Reset removes that
override. Export downloads the current checkbox values, including unsaved edits.
Replace `client/updates.json` with the exported file, commit, and use the existing
Netlify deployment workflow to apply the choice to visitors. This work is local;
it does not deploy a new site or change hosting providers.

## Modules

| ID | Version | Files | Dependency |
| --- | --- | --- | --- |
| academics-timeline | 1.0.0 | `js/wiki/academics.js`, `academics-data.js`, `css/academics.css` | None |
| school-photos | 1.0.0 | `assets/schools/`, photo metadata and rendering | academics-timeline |
| academic-facts | 1.0.0 | Fact extraction and highlights in `academics.js` | academics-timeline |

The selection infrastructure lives separately in `js/updates/`, `updates.html`,
`css/updates.css` and `updates.json`. Add future modules to `catalog.js` with stable
IDs and versions. The table builds its rows from this catalog. A checked child
module remains selected but inactive while its dependency is excluded.

The original wiki renderer remains the fallback. Missing release configuration
also falls back to that renderer. Timeline content comes from existing Markdown;
only chronology, stage labels, and photo metadata live in `academics-data.js`.
No new education credentials or dates were inferred.

Local preview choices are not authentication or an administrative backend. They
cannot change shared release defaults. Clear browser overrides when reviewing a
new release's defaults. Source records remain searchable and directly addressable.

## Validation

Run `node --test tests/update-selection.test.mjs` for dependency combinations and
release export validation. Browser validation is recorded in `log.md`.
