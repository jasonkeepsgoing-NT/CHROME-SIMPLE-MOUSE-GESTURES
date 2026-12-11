# Project instructions — Simple Gestures

- The extension lives in `simple-gestures/` (Manifest V3, plain JS, no build step, no dependencies). Keep it local-only: no analytics, no network requests, no remote code.
- Use the `chrome-extensions` skill in `.claude/skills/` for any extension change.
- Whenever you create or change the Chrome extension, create and manage `CHROMEWEBSTORE.md`. Use the chrome-extensions skill to learn its format. Update permission justifications whenever `manifest.json` permissions change, and add a Version History row for each release.
- Do not put company- or account-specific defaults (for example a NetSuite account ID) in `defaults.js` or the docs. Users set those in Settings.
- Version stamps: use the current Los Angeles time as `vYYYYMMDD-HHMM PT`. Update `version_name` in `manifest.json`, the header comment of each changed JS file, and `README.md`. Bump `version` (semver) for each release.
- Run the tests before committing: `NODE_PATH=$(npm root -g) node tests/e2e.cjs`. Tests must not contact external sites; use local search templates.
