# Log

- Added `short_title` passthrough in `server/vault_loader.py` and `server/gen_wiki_index.py`.
- `view.js::buildToc` now prefers a page's `short_title` for its own title entry.
- Added `short_title` to the eight `client/vault/wiki/projects/*.md` pages.
- Ran `python server/test_vault_integrity.py` -> all checks PASSED.
- Ran `python server/gen_wiki_index.py` -> rewrote the manifest (35 wiki pages).
- Verified in the browser at `#/wiki/projects`: TOC reads Vision Capstone, RL Connect 4,
  AI Assistant, House Prices, Facial Recognition, Robot Localization, Search Algorithms,
  Senior Capstone; card headers still show the full titles; no console errors.
