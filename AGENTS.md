# Project conventions

Before changing this portfolio's design or copy, read
`docs/project-conventions.md` and `docs/approved-version.md`.

- Use the approved version as the baseline; preserve its design and editorial
  choices unless the user requests a change.
- Keep changes modular and versioned. Maintain the update-selection interface
  and tracked release defaults in `client/updates.json`.
- Keep public academic content in `client/vault/wiki/academics/` and regenerate
  `client/vault/wiki-index.json` after changing public wiki metadata or content.
- Treat user-confirmed corrections recorded in the conventions as newer than
  conflicting historical source documents. Do not silently restore old dates or
  intentionally omitted information.
- Write text files as UTF-8; avoid platform-default encodings. Check diffs for
  accidental encoding changes and whitespace errors.
- Record substantial changes and validation in `implementations/`. Keep existing
  implementation logs as history; put current guidance in the conventions file.

The approved baseline is saved locally. Saving a new version does not itself
mean it has been pushed or deployed.
