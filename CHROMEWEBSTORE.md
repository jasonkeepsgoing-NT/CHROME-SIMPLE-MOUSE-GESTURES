# Chrome Web Store Listing — Simple Gestures

> Last Updated: 2026-12-11 (v20261211-1521 PT)
> Format follows the `chrome-extensions` agent skill template (`.claude/skills/chrome-extensions/references/webstore/chromewebstore-template.md`).
> Status: **not submitted**. Personal use runs unpacked in Developer mode.

## Store Listing

**Extension Name** [REQUIRED]
Simple Gestures

**Short Description** [REQUIRED]
Mouse gestures and drag-to-search for Chrome. Works offline, collects no data, and adds no tracking.

**Detailed Description** [REQUIRED]
Control Chrome with your mouse: hold the right button and draw a short stroke to go back, scroll, switch tabs, close or reopen tabs, reload, copy or paste.

Right-button gestures: ← back, → forward, ↑/↓ scroll one screen, ↓→ close tab, →↓→ reopen closed tab, ↑← / ↑→ previous / next tab, ↑↓ reload, →← copy selection or page address, ↓↑ paste into the field under the cursor, ↓← copy every link in the selection, ↓↑→ duplicate the tab in the background.
Drag to search: select text and drag it up, right, down or left. Each direction opens your chosen search site in a new background tab. Drag a link or image to open it in a new tab.

How to use: install, then hold the right mouse button and draw. Open Settings from the toolbar icon to change gestures, search sites, tab position, trail colour, and sites where gestures are turned off.

Privacy: Simple Gestures has no analytics, no accounts and no servers. Your settings stay in your browser. The clipboard is used only when you make the copy or paste gesture.

**Category** [REQUIRED]
Productivity

**Single Purpose** [REQUIRED]
Lets the user control the browser with right-button mouse gestures and open selected text or links by dragging them in a direction.

**Primary Language** [REQUIRED]
English

## Graphics & Assets

| Asset | Dimensions | Status | Filename |
|-------|-----------|--------|----------|
| Store Icon [REQUIRED] | 128×128 PNG | ✅ Ready | `simple-gestures/icon128.png` |
| Screenshot 1 [REQUIRED] | 1280×800 or 640×400 | ⬜ Not created | |
| Screenshot 2 [RECOMMENDED] | 1280×800 or 640×400 | ⬜ Not created | |
| Small Promo Tile [RECOMMENDED] | 440×280 | ⬜ Not created | |

### Screenshot Notes
1. A page with a gesture trail and the on-screen label (for example "↓→ Close tab").
2. The Settings page showing the gesture table and drag-search directions.

## Permissions Justification

| Permission | Type | Justification |
|------------|------|---------------|
| `<all_urls>` (+ content script on `<all_urls>`) | host_permissions | Gestures and drags must work on whatever page the user is viewing. The content script listens only to mouse and drag events and draws the gesture trail on the page. It reads only the text or link the user selects or drags. |
| `storage` | permissions | Saves the user's gesture mapping, search-site templates and options. |
| `sessions` | permissions | The "Reopen closed tab" gesture restores the most recently closed tab. |
| `offscreen` | permissions | Opens a hidden extension page used only to read and write the clipboard for the copy and paste gestures. The background script has no clipboard access. |
| `clipboardWrite` | permissions | The "Copy selection", "Copy page address" and "Copy links" gestures. |
| `clipboardRead` | permissions | The "Paste" gesture inserts clipboard text into the field under the cursor, and only when the user makes that gesture. |
| `scripting` | permissions | On install or update, adds the gesture script to tabs that are already open, so they work without a reload. |

No `tabs` permission is requested. Tab switching uses tab indexes only.

### Remote code
None. All code is packaged. There is no `eval` and no remotely loaded script.

## Privacy & Data Use

### Data Collection

**Does the extension collect user data?** No

| Data Type | Collected? | Transmitted Off-Device? | Purpose | Shared with Third Parties? |
|-----------|-----------|------------------------|---------|---------------------------|
| Personally identifiable info | No | No | — | No |
| Health info | No | No | — | No |
| Financial info | No | No | — | No |
| Authentication info | No | No | — | No |
| Personal communications | No | No | — | No |
| Location | No | No | — | No |
| Web history | No | No | — | No |
| User activity | No | No | — | No |
| Website content | No | No | — | No |

A drag opens the search URL the user configured (for example Google or Baidu). That is the user's own navigation in a new tab, not a transfer by the extension.

### Data Use Certification
- [x] Data is NOT sold to third parties
- [x] Data is NOT used for purposes unrelated to the extension's core functionality
- [x] Data is NOT used for creditworthiness or lending purposes

## Privacy Policy

**Privacy Policy URL** [REQUIRED]
Not hosted yet. Text to publish:

> Simple Gestures does not collect, store on any server, or transmit any personal or browsing data. Settings are stored in Chrome's own storage, and Chrome Sync copies them if the user has turned it on. The clipboard is accessed only when the user makes the copy or paste gesture, and its content never leaves the browser.

## Distribution

**Visibility**: Not decided (Public / Unlisted / Private). The one-time developer registration fee is US$5. Every visibility option goes through the same review, and `<all_urls>` makes that review take longer.
**Regions**: All regions

## Developer Info

**Publisher Name** [REQUIRED] — to fill in
**Contact Email** [REQUIRED] — to fill in (shown publicly)
**Support URL / Email** [RECOMMENDED] — GitHub Issues of this repository
**Homepage URL** [RECOMMENDED] — this repository

## Version History

| Version | Date | Changes | Status |
|---------|------|---------|--------|
| 1.3.0 (v20261211-1521 PT) | 2026-12-11 | New ↓↑→ gesture: duplicate the current tab (same URL) in a background tab to the right. No permission changes. | Draft |
| 1.2.1 (v20261211-1236 PT) | 2026-12-11 | ↑ text-drag search is empty by default (user sets it in Settings, NetSuite example included); only http(s)/ftp/file/data:image URLs are opened; hint shown when a direction has no search URL; Settings warns when a template has no `%s`. | Draft |
| 1.2.0 (v20261211-1221 PT) | 2026-12-11 | All drag defaults open in background tabs. | Draft |
| v20261211-1213 PT | 2026-12-11 | Mapping matched to previous CRX setup; image search removed; left/right tab position for drags; reload without cache. | Draft |
| v20261211-1122 PT | 2026-12-11 | First version. | Draft |

## Review Notes

### Known Issues / Limitations
- Extensions cannot run on `chrome://` pages, the Chrome Web Store or the built-in New Tab page.
- macOS / Linux: the context menu opens on button-down, so a single right-click is swallowed. A quick double right-click shows the native menu.
- Selected text that looks like a domain (for example `report.pdf` or `config.json`) is opened as `https://…` instead of being searched.

### Pre-submission checklist
- [ ] Screenshots (1280×800) and the store description above
- [ ] Privacy policy hosted at a public URL
- [ ] Publisher name and contact email
- [ ] ZIP contains only `simple-gestures/` contents (no `.git/`, `.claude/`, `tests/`, `CHROMEWEBSTORE.md`)
- [ ] Run `.claude/skills/chrome-extensions/references/webstore/review-checklist.md`
