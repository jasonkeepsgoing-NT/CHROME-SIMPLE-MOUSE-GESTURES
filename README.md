# CHROME-SIMPLE-MOUSE-GESTURES

**Simple Gestures** — a minimal, local-only Chrome extension for mouse gestures and drag-to-search. Manifest V3, about 600 lines of plain JavaScript, no dependencies, no analytics, and no network requests of its own.

Version: v20261211-1521 PT (manifest 1.3.0)

It was built to replace CRX Mouse Gestures, whose privacy policy (2026-11-12) allows it to collect browsing, search and shopping data and to share or sell it.

## Repository layout

| Path | Contents |
|---|---|
| `simple-gestures/` | The extension. This is the folder you load in Chrome. |
| `tests/e2e.cjs` | End-to-end tests that load the extension in Chromium through Playwright. |
| `CHROMEWEBSTORE.md` | Store listing, permission justifications, privacy answers and version history. |
| `.claude/skills/` | Chrome's official agent skills (`chrome-extensions`, `modern-web-guidance`) for Claude Code. |
| `CLAUDE.md` | Project instructions for coding agents. |

## Install (Windows, Chrome / Edge / Brave)

1. If CrxMouse is installed, remove it in `chrome://extensions`. Otherwise every gesture fires twice.
2. Copy the `simple-gestures` folder to a permanent place, for example `C:\Tools\simple-gestures\` (the folder that contains `manifest.json`).
3. Open `chrome://extensions` (Edge: `edge://extensions`) and turn on **Developer mode**.
4. Click **Load unpacked** and choose that folder.
5. Optional: pin the icon. Clicking it opens Settings.
6. **Set the ↑ text-drag search URL in Settings** (see below). It is empty by default.

Tabs that are already open get the script automatically on install. If a page does not respond, reload it.

## Default right-button gestures (hold right button, draw, release)

| Gesture | Action |
|---|---|
| ← / → | Back / Forward |
| ↑ / ↓ | Scroll up / down one screen |
| ↓→ | Close tab |
| →↓→ or →←→ | Reopen last closed tab |
| →↓ / →↑ | Scroll to bottom / top |
| ↑↓ | Reload |
| ↑↓↑ | Reload without cache (Ctrl+F5) |
| ↑← / ↑→ | Left / right tab |
| →← | Copy selection (no selection → copy page URL) |
| ↓↑ | Paste into the field under the cursor or the focused field |
| ↓← | Copy all links in the selection (one per line, includes plain-text URLs) |
| ↓↑→ | Duplicate tab: same URL in a background tab right of the current one |

Settings also offers: new tab, and open the links in the selection.

## Default left-button super drag (all open in a background tab)

| Direction | Selected text | Link / image |
|---|---|---|
| ↑ | **Not set: add your own search URL in Settings** | New tab, right of current |
| → | Baidu | New tab, right of current |
| ↓ | Wikipedia (en) | New tab, right of current |
| ← | Google | New tab, **left** of current |

- If the selected text is itself a URL or domain, it opens directly in every direction, including ↑.
- If the image is inside a link, the link opens. A plain image opens the image itself.
- Only `http(s)`, `ftp`, `file` and inline `data:image` URLs are opened. `javascript:`, `chrome://` and similar URLs are ignored.

### Custom search URL (recommended for ↑)

In **Settings → Drag selected text**, enter a URL template where `%s` stands for the selected text. Settings warns if a template has no `%s`.

NetSuite global search (replace `ACCOUNT_ID` with your account number, shown in your NetSuite address bar as `https://ACCOUNT_ID.app.netsuite.com/...`):

```
https://ACCOUNT_ID.app.netsuite.com/app/common/search/ubersearchresults.nl?quicksearch=T&searchtype=Uber&frame=be&Uber_NAMEtype=KEYWORDSTARTSWITH&Uber_NAME=%s
```

Other examples: `https://duckduckgo.com/?q=%s`, `https://zh.wikipedia.org/w/index.php?search=%s`, `https://github.com/search?q=%s`.

If you used an earlier build, your saved settings still hold the old ↑ URL. Saved settings take priority over new defaults. **Restore defaults** clears them.

## Settings page

- Edit, add and remove gestures.
- Set the search URL template, foreground/background, and left/right tab position for each drag direction.
- Trail colour and width, and minimum drag distance.
- Sites where the extension is turned off.
- Export and import settings as JSON.

## Maintenance

- **Update:** replace the files in the same folder, then click the extension's reload button in `chrome://extensions`.
- **Don't move the folder.** An unpacked extension's ID depends on its path, so moving the folder makes Chrome treat it as a new extension and the saved settings are lost.
- **Back up settings** with Export. On a new machine, use Import, then Save.
- **After a Chrome update**, if something breaks, open the extension card's **Errors** view.

## Known limits

- Chrome does not allow extensions on `chrome://` pages, the Chrome Web Store, or the built-in New Tab page.
- macOS / Linux: a single right-click is swallowed. Double right-click quickly to get the native menu. On Windows the normal menu appears.
- Drags that start on elements the page marks `draggable="true"` (Gmail rows, Trello cards and so on) are left to the page.
- Inside iframes, gestures still work, but the trail is drawn only within that frame.
- Selected text that looks like a domain (for example `report.pdf`) opens as a URL instead of being searched.

## Tests

```bash
NODE_PATH=$(npm root -g) node tests/e2e.cjs
```

Requires Node and Playwright with a Chromium build that can load extensions. The tests serve a local page, use only local search templates, and do not contact external sites. Current result: 18/18 passed.

## Agent tooling

- Chrome's agent skills are installed in `.claude/skills/` (source: `GoogleChrome/modern-web-guidance`, Apache-2.0, see `.claude/skills/LICENSE-modern-web-guidance.txt`; pinned in `skills-lock.json`). To update them:

  ```bash
  npx skills update -p
  ```

- Chrome DevTools MCP (for a local Claude Code session that should load, reload and debug the extension in your own Chrome):

  ```bash
  claude mcp add chrome-devtools --scope project -- npx chrome-devtools-mcp@latest --categoryExtensions --autoConnect
  ```

  Before connecting, open `chrome://inspect/#remote-debugging` and allow remote debugging. You must allow it again in each new browser session.

## Store publishing

See `CHROMEWEBSTORE.md`.
