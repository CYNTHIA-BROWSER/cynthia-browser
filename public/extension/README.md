# Cynthia Browser Companion

One toolbar button opens the current tab through Cynthia Browser, and the same
extension lets you sign into any Google account inside Cynthia.

## Install (Chrome, Edge, Chromium, ChromeOS)

1. Download `cynthia-browser-opener.zip` from `/extension/cynthia-browser-opener.zip` and unzip it.
2. Open `chrome://extensions` (or `edge://extensions`).
3. Turn on **Developer mode**.
4. Click **Load unpacked** and select the unzipped folder.
5. Pin **Cynthia Browser Companion** to the toolbar.

## Google sign-in

Google blocks password sign-in inside proxy pages. With the companion extension:

1. Open Google, Gmail, YouTube or any Google site through Cynthia Browser.
2. Click **Sign in with Google** (or the Google button on Cynthia's home page).
3. Sign in with any Google account on Google's real page in the tab that opens.
4. Cynthia mirrors the Google/YouTube session into the proxy automatically, so
   Gmail, YouTube, Drive and Google stay signed in through Cynthia.

Cookie values never leave your browser: the extension copies cookies between
Google's own domain and Cynthia's proxy origin. Your password is only typed on
Google's real sign-in page. Signing out of Google in your browser also clears the
mirrored session.

## Files

- `manifest.json` — Manifest V3; `activeTab`, `cookies`, `storage`; host access
  limited to Google, YouTube, and Cynthia Browser origins.
- `background.js` — opens tabs through Cynthia, opens Google sign-in, and syncs
  Google/YouTube session cookies into the proxy.
- `bridge.js` — connects Cynthia pages with the extension.

No analytics. To point it at your own deployment, edit the origins in
`background.js`, `manifest.json`, and `bridge.js`.
