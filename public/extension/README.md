# Open in Cynthia Browser — tiny browser extension

One button that opens the current tab through Cynthia Browser, without needing the
bookmarklet or copy/paste.

## Install (Chrome, Edge, Chromium)

1. Download `cynthia-browser-opener.zip` from `/extension/cynthia-browser-opener.zip` and unzip it.
2. Open `chrome://extensions` (or `edge://extensions`).
3. Turn on **Developer mode**.
4. Click **Load unpacked** and select the unzipped folder.
5. Pin “Open in Cynthia Browser” to the toolbar. Click it on any http(s) page.

## Files

- `manifest.json` — Manifest V3, one action, `activeTab` permission only.
- `background.js` — on click, opens `https://cynthia-browser.crookshanksgamingyt.workers.dev/p/<encoded current URL>` in a new tab.

No content scripts, no host permissions, no analytics. To point it at your own
deployment, replace the origin in `background.js` and reload the extension.
