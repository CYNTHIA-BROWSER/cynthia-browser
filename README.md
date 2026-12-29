<p align="center">
  <img src="assets/icon.svg" width="72" height="72" alt="Cynthia Browser icon">
</p>

<h1 align="center">Cynthia Browser</h1>

<p align="center">
  <b>Search the web from another IP.</b><br>
  A multi-tab browser shell, web proxy, search front-end, reader and toolkit that runs on Cloudflare Workers and Render.
</p>

<p align="center">
  <a href="https://cynthia-browser.crookshanksgamingyt.workers.dev"><b>Open Cynthia Browser → cynthia-browser.crookshanksgamingyt.workers.dev</b></a><br>
  <a href="https://cynthia-browser.pages.dev">Pages mirror</a> ·
  <a href="https://github.com/CYNTHIA-BROWSER/cynthia-browser">GitHub repository</a>
</p>

---

## What it does

- **A real tabbed browser shell (v6).** Multiple tabs with favicons, loading spinners, close buttons,
  pinning, drag-to-reorder, duplicate, reopen closed tab (up to 12), undo-close toast, colour tab
  groups, split view, a searchable tab overview (`Ctrl/⌘+Shift+A`), vertical tab sidebar, saved
  workspaces, and idle-tab hibernation after 5 minutes (inactive iframes unload and restore on
  click). The omnibox suggests open tabs, history, bookmarks and searches as you type; the quick
  menu adds find-in-page, zoom, focus mode, bookmark, Reader, text-only, screenshot, PDF, share/QR,
  copy/direct link, reading queue, workspaces, page summaries, a downloads shelf, start-page customiser,
  performance mode, per-page connection info and a keyboard shortcut sheet (`?`). Private tabs
  isolate and wipe the proxy cookie jar, keep history/bookmarks/sessions untouched, and use a dark
  violet private chrome. Search bangs (`!w`, `!d`, `!b`, `!br`, `!wiby`) work in the start page and
  omnibox, and the PWA is registered as a share target that opens shared links in a new proxied tab.
- **Search from the proxy's IP.** The browser start page searches Bing server-side and renders a clean
  result list; every result link goes back through `/p/`.
- **Five search engines + automatic fallback.** Bing, Wiby, Wikipedia, DuckDuckGo and Brave.
  If an engine is rate-limited or blocks the proxy, Cynthia Browser falls back to Bing and tells you.
- **Images, news and videos.** A vertical switcher on the results page with native parsers for
  Bing Images, News and Videos.
- **Compare search engines.** `/compare?q=...&a=bing&b=wiby` shows two engines side by side.
- **Browse any site through the proxy.** Cynthia Browser fetches pages itself and rewrites links, images,
  CSS, scripts, forms, `srcset`, inline styles, import maps and redirects so the whole page
  stays on the proxy.
- **Another IP in the address bar.** Destination sites see the proxy's outbound IP (shown in
  the header chip and on `/whoami`), not yours. Your ISP can still see that you are talking to
  the proxy — this is a web proxy, not a VPN. Do not sign into sensitive accounts through a
  public proxy.
- **One codebase, two hosts.** `src/core.js` uses only Web-standard APIs (`fetch`, `Request`,
  `Response`, `URL`, `crypto.subtle`, ...), so the same handler runs in a Cloudflare Worker
  (with a KV binding) and in a Node.js server on Render.
- **App downloads + GitHub.** The home quick tiles include **Download** (Windows launcher, macOS
  app bundle, ChromeOS PWA/portable launcher, all with automatic backup mirrors) and **GitHub**
  (opens this repository). Account sync, 20 Render proxy routes, the 3D Earth route switcher and
  the full v7/v8 feature suite work everywhere.

### The full feature list

| Area | What you get |
| --- | --- |
| Browser shell (v6) | Multi-tab browsing with persistent + lazy-restored tabs, pinned tabs, drag-to-reorder, duplicate, reopen closed tab, undo-close toast, colour tab groups, split view, searchable tab overview, tab context menu, vertical tab sidebar, saved workspaces, idle-tab hibernation, omnibox suggestions (tabs / history / bookmarks / searches), find in page + highlight, per-tab zoom, focus mode, private tabs with an isolated cookie jar and history/bookmark wipe, page summary drawer + selection explain with cancel + cached results, reading queue, per-page connection panel, shortcut cheat sheet (`?`), search bangs, mobile share target, favicons + loading spinners, bookmark star, Reader toggle, egress chip, `target=_blank` opens a new tab, proxied pages run chrome-free inside tab frames, downloads shelf, start page customiser (greeting name, wallpaper presets, custom tiles, clock/date, density, bangs cheat sheet, performance mode), status/fallback banner (Wayback + proxy error + offline + summary fallback), and IndexedDB mirror for library data |
| Performance (v6) | Route-lazy module imports (summary/PDF/screenshot), external hashed `cynthia-v6` CSS/JS with immutable caching, preload hints, ETag/304 + edge-cached shell/reader/search pages, cache-first/stale-while-revalidate PWA strategy with update-ready toast, in-isolate LRU caches + in-flight request coalescing for proxy HTML/CSS, search, screenshots, PDFs, QR, articles, peeks and summaries, conditional upstream `If-None-Match`/`If-Modified-Since`, cookie-safe proxy cache keys, compiled Set-based tracker lookup, per-tab hibernation, event-driven URL/title sync (no 700ms polling), debounced suggestions/find, cached suggestion lists, idle/deferred enhancement work, Web Vitals RUM + client-error endpoint + Server-Timing, prefetch on hover/focus, AJAX search pagination/vertical switching, IndexedDB mirror + compaction, adaptive performance mode (reduces blur/shadows/animation on low-end devices or on demand), long-list chunk reveal + `content-visibility`, and gzip/streaming static delivery on Node |
| Search | 5 engines with fallback, images / news / videos verticals, engine compare view, recent searches, `/` to focus the search box |
| Reading | Reader mode (`/read/<url>`) with clean article extraction, text-only mode (`/text/<url>`), Peek link previews (`/api/peek`), Wayback Machine fallback for blocked/down sites |
| Library | Bookmarks and history in `/library` (alias `/bookmarks`), offline saving via Cache API, PWA install + service worker shell cache |
| Proxied page toolbar | Draggable Liquid Glass speed-dial (remembers its corner in `localStorage`): host label, blocked-tracker + incognito badges, Reader, Text-only, bookmark, Share + QR, Screenshot, PDF, custom CSS/JS, clear site data, incognito toggle, direct link |
| Sharing | Share cards at `/s/<id>` (KV-backed, 30-day TTL) with screenshot + QR code, `/s/new?url=...` shortcut, `/api/qr` SVG generator |
| Export | Own PDF writer (`/api/pdf`) for reader articles, `/download?url=...` attachment relay, screenshots via `/api/shot` (thum.io) |
| Power tools | Custom CSS and per-site userscript from the toolbar, bookmarklet + downloadable browser extension (`/tools`), command palette (Ctrl/⌘+K), light/dark/system theme + 6 accent presets |
| Apps & download | **Download** tile supports **Windows**, **macOS** and **ChromeOS** with real launchers/app bundles, backup mirrors, PWA install and a portable ChromeOS launcher; the **GitHub** tile under the home search bar opens the repository. Apps, Games, Chat, Leaderboard and Proxy tiles sit beside them |
| v7 & v8 upgrades | 25-tool suite, route speed test + health dashboard, auto-failover across Cloudflare and **20 Render proxies** shown on the interactive 3D Earth route switcher, manual hibernation, tab audio mixer, download type filters, search engine shortcut keywords, smart bookmark folders + tags, AES-256 encrypted backup, bilingual translation + per-site language memory, reading digest, screenshot arrows/text, highlight Markdown/study/JSON export, focus schedule, per-site zoom/CSS, global find jump and PWA offline panel |
| Privacy / safety | Tracker + ad blocklist (server-side tags + runtime fetch/XHR/beacon shim + MutationObserver), proxy CSP replacing upstream CSP, host-scoped cookie jar, incognito wipe-on-exit, SSRF guard for localhost/private networks |
| Operations | Optional `ACCESS_KEY` access gate with signed HttpOnly cookie, per-IP sliding-window rate limits with a friendly 429 page, `/whoami` "what sites see" page, `/healthz` |

### Liquid Glass UI (v3–v4)

Every screen shares one premium Apple-inspired design system: aurora-lit near-black/light-only glass
surfaces, a floating shrinking topbar, pill controls, staggered card entrances, press-depth
micro-interactions and custom SVG illustrations.

- **Home & navigation** — oversized command-bar hero with rotating placeholder and aurora orbs,
  quick-action tiles (including **Download** and **GitHub**), mobile bottom dock, command palette
  with grouped sections, recent commands, URL preview card and keyboard hints.
- **Search** — comfortable/compact result density, richer cards with favicon bubbles, domain pills
  and proxied flags, grid/masonry toggle for images, list/cards toggle for news, 16:9 video cards with
  duration badges and source chips, skeleton page transitions, illustrated empty/error states.
- **Lightbox & Peek** — full-screen image viewer with arrows, zoom and source details; Peek drawer
  becomes a swipe-to-dismiss bottom sheet on mobile with skeleton loading.
- **Reader** — typography toolbar (serif/sans, narrow/wide, auto/sepia/night paper, text size),
  reading progress bar with time-left estimate, floating table of contents, focus mode with vignette.
- **Library & tools** — bookmark cards with gradient covers, filter tabs, illustrated empty states,
  offline article overlay.
- **Appearance** — live liquid-glass preview modal: system/light/dark, six accent presets, high
  contrast, reduced motion and larger tap targets (also respects `prefers-reduced-motion`).
- **Feedback & PWA** — toast stack with undo + progress bar, copy→check morph, star pop, offline
  ribbon, install prompt with Installed state, custom 404/locked/error artwork.
- **Motion & clean polish** — native cross-document view transitions (topbar morph + main spring
  fade, with a no-animation fallback when the user prefers reduced motion), animated gradient hero
  text, drifting aurora parallax, pointer-follow glass spotlight on cards, button sheen, pulsing
  status dots, floating illustrations, spring modals/palette/lightbox, and a cleaner single-row
  compact topbar with reduced mobile header clutter.
- **Clean pass (v3.3)** — quieter two-tone aurora, stripped-back home (no eyebrow pill or duplicate
  feature grid), plain-text suggestions, compact quick tiles, a monochrome search button, ghost
  toolbar icons, hidden-until-ready egress chip, and IPv4-first egress detection with IPv6 fallback.
- **Cynthia Browser rename (v4.1)** — the app, PWA, extension, toolbar, reader, error pages and
  headers are now branded **Cynthia Browser**, served at
  `https://cynthia-browser.crookshanksgamingyt.workers.dev`.
- **Browser shell (v4)** — floating glass tab strip with brand mark, scrollable tabs, favicon
  initials tinted per host, loading spinner and close buttons; compact navigation row with a pill
  omnibox, live mode badge, bookmark star and Reader toggle; full-height tab panes with
  independently scrolling start page; in-frame chrome suppression (`html.px-frame`) so internal
  pages open cleanly inside tabs; responsive mobile layout with the mobile dock removed.
- **Browser shell (v5)** — omnibox suggestion dropdown with keyboard navigation, find-in-page bar
  with match counter and in-frame `<mark>` highlights, zoom controls + shortcuts, focus mode with a
  floating Exit focus pill, quick-action / tab context menus, tab overview grid, drag-to-reorder,
  pinned tabs, closed-tab list and reopen, lazy background restore, private tabs (cookie jar swap +
  wipe, no history/bookmark/closed-tab writes), page assistant drawer with summary / Q&A /
  selected-text explanation, reading queue, saved sessions, connection details, shortcut cheat
  sheet, search bangs, and a solid-tinted glass surface (`--b-pop`) for readable popovers over any
  proxied page in both themes. The PWA manifest also registers a share target for mobile links.
- **Performance & workflow pass (v6)** — every page now loads a deferred, versioned external
  `public/assets/cynthia-v6.{css,js}` bundle (immutable cache headers, preload hints, build-time
  minification + hashed copies + CSP hashes/bundle budgets in `public/assets/build-manifest.json`).
  Shell pages are memoized and support `ETag`/`If-None-Match` 304s; proxied HTML/CSS is cached with
  cookie-safe keys and revalidated upstream with `If-None-Match`/`If-Modified-Since`; search,
  articles, peeks, screenshots, PDFs, QR codes and summary results have bounded in-isolate caches with
  in-flight request coalescing. Heavy Worker modules are dynamically imported on first use. The
  browser adds tab groups, split view, tab search, vertical tabs, undo-close, downloads shelf,
  workspace labels, a start-page customiser, adaptive performance mode, a status/fallback banner,
  and IndexedDB backup/hydration for library data. Search pagination and vertical switches swap
  results in place, links prefetch on hover/focus, and long lists use chunk reveal +
  `content-visibility`. Telemetry endpoints (`/api/vitals`, `/api/client-error`, `/api/stats`) power
  lightweight RUM and diagnostics. CI lives in `.github/workflows/ci.yml` with ESLint/Prettier,
  Playwright + Lighthouse CI configs (`playwright.config.mjs`, `lighthouserc.json`).

## Routes

| Route | What it does |
| --- | --- |
| `GET /` (aliases `/browser`, `/home`) | Cynthia browser shell: multi-tab chrome, omnibox, navigation controls, start page with search box, quick tiles and egress IP chip |
| `GET /search?q=…&page=…&engine=…&vertical=web\|images\|news\|videos` | Server-rendered search results. If `q` looks like a URL, redirects to `/p/<url>` |
| `GET /compare?q=…&a=bing&b=wiby` | Two engines side by side |
| `ANY /p/<absolute-url>` | Fetch and rewrite a proxied resource (HTML, CSS, binary streaming, redirects, cookies) |
| `GET /text/<absolute-url>` | Text-only proxied view (media/scripts/styles stripped, links stay in text mode) |
| `GET /read/<absolute-url>` | Reader mode with article extraction, summary/Q&A, offline save, PDF link |
| `GET /download?url=<absolute-url>` | Stream a file as an attachment (filename from upstream `Content-Disposition` or URL) |
| `GET /download/windows` | Download the Windows app launcher (`.cmd`, standalone app window, auto fallback mirror) |
| `GET /download/macos` | Download the macOS app bundle (`.zip` containing `Cynthia Browser.app`) |
| `GET /download/chromeos` | Download the portable ChromeOS launcher (`.html`, checks mirrors automatically) |
| `GET /library` (alias `/bookmarks`) | Bookmarks, history, offline reading list, install/PWA controls |
| `GET /tools` | Bookmarklet, extension download, feature reference |
| `GET /whoami` (aliases `/what-sites-see`, `/what-site-sees`) | Shows request headers and the proxy egress IP |
| `GET /api/search?q=…&page=…&engine=…&vertical=…` | JSON search results |
| `GET /api/egress` | `{ ip, runtime }` — the proxy's outbound address |
| `GET /api/routebench?bytes=…` | Returns test bytes for the route speed test (1 KB–512 KB) |
| `GET /api/peek?url=…` | JSON link preview: title, description, excerpt, image, site name |
| `GET /api/article?url=…` | JSON extracted article (`contentHtml`, `text`, `wordCount`, `readingTime`) |
| `POST /api/summarize` | JSON `{ action: "summarize"\|"ask", url?, text?, title?, question? }` → extractive summary / answer with matching passages and citations |
| `GET /api/shot?url=…&width=…&height=…&download=1` | PNG screenshot via thum.io (or an SVG error card; JSON error if `Accept: application/json`) |
| `GET /api/pdf?url=…&inline=1` | Reader article rendered as a PDF 1.4 file |
| `GET /api/qr?text=…` | QR code SVG (max 1000 chars) |
| `POST /api/share` | JSON `{ url, title?, description? }` → `{ id, path, url, store, persisted }` |
| `GET /s/new?url=…&title=…` | Create a share card and redirect to `/s/<id>` |
| `GET /s/<id>` | Share card with screenshot, QR code and Open Graph metadata |
| `GET /unlock`, `POST /unlock`, `GET /logout` | Access-key gate (active only when `ACCESS_KEY` is configured) |
| `GET /healthz` | `{ ok: true, runtime }` for Render health checks and uptime probes |
| `GET /manifest.webmanifest`, `/sw.js`, `/icons/*`, `/extension/*`, `/icon.svg`, `/favicon.ico` | PWA assets, PNG icons and the "Open in Cynthia Browser" extension ZIP |
| `GET /robots.txt` | `Disallow: /` |

Anything else that is not a known route is resolved relative to the proxied page in the
`Referer` header, so root-relative navigation (`/foo`, `/bar?x=1`) inside proxied sites keeps
working instead of hitting a 404.

## Configuration

### Cloudflare Workers bindings (`wrangler.toml`)

| Binding | Type | Purpose |
| --- | --- | --- |
| `PROXY_KV` | KV namespace (`1cffdc6c383e4e56b3763377b7376f1a`) | Durable share cards (`share:<id>`, 30-day TTL). Falls back to in-memory storage if KV fails or is absent |
| `ASSETS` (implicit) | Static assets (`public/`) | Serves the manifest, service worker, icons and extension files before the Worker runs |

### Optional access gate

The gate is **off by default**. To lock a deployment:

```bash
wrangler secret put ACCESS_KEY          # Cloudflare Workers
# or set ACCESS_KEY in the Render dashboard / environment
```

When set, all pages redirect to `/unlock?next=…` and APIs return `401 {"error":"locked"}`
until the key is entered. A correct key sets an HttpOnly, SameSite=Lax, 30-day cookie
containing a SHA-256 token (timing-safe compared, never the raw key). `/logout` clears it.
`/healthz`, `/unlock`, `/logout`, `/robots.txt`, `/icon.svg`, `/favicon.ico`, `/manifest.webmanifest`,
`/sw.js`, `/icons/*` and `/extension/*` stay reachable while locked.

### Other environment variables

- `PORT` / `HOST` — Node server listen address (defaults `3000` / `0.0.0.0`; Render sets `PORT`).
- `RENDER` — Render sets this automatically so the runtime label reads `Render`.
- `ACCESS_KEY` (or `PROXY_ACCESS_KEY`) — optional access gate key, read by both runtimes.

### Rate limits (per IP, per isolate, per minute)

`summarize` 20 · `peek`/`article` 40 · `shot`/`pdf` 20 · `share`/`s/new` 30 · `search`/`compare`
90 · `unlock` 20 · `qr` 240 · `proxy`/`text`/`read`/`download` 1200 · general 400.
Exceeded requests get HTTP 429 with a `retry-after` header and a friendly page. Limits are a
best-effort abuse guard: windows are per edge isolate and reset on cold starts.

## Project layout

```
proxy/
├── src/
│   ├── core.js        # proxy + HTML/CSS rewriter + UI pages + router/API handlers (shared)
│   ├── util.js        # escape/entity/string helpers
│   ├── blocklist.js   # tracker/ad host + path rules
│   ├── search.js      # 5 engines, verticals, article extraction, peek
│   ├── summary.js     # local extractive summaries/Q&A + citations
│   ├── pdf.js         # dependency-free PDF 1.4 writer (Helvetica/Courier)
│   ├── screenshot.js  # thum.io screenshot client
│   ├── store.js       # KV/memory share store, rate limiter, IP fingerprinting
│   ├── worker.js      # Cloudflare Workers entry point (passes env bindings, security headers)
│   └── server.js      # zero-dependency Node http server (gzip/streaming static + Render/local)
├── public/            # static assets served by Workers Assets / server.js
│   ├── assets/        # cynthia-v6.css/js + minified/hashed copies + build-manifest.json
│   ├── manifest.webmanifest, sw.js, _headers
│   ├── icon.svg, icons/icon-192.png, icons/icon-512.png
│   └── extension/     # unpacked extension + cynthia-browser-opener.zip
├── scripts/
│   ├── build.mjs      # minify + content-hash + CSP hashes + bundle budget manifest
│   └── build-pages.mjs# bundle Worker + public into pages/dist
├── test/core.test.mjs # 28 node:test cases (rewriter, parsers, APIs, gate, limits, v6 cache/RUM, accounts)
├── test/e2e/          # Playwright scaffold notes
├── .github/workflows/ci.yml
├── playwright.config.mjs, lighthouserc.json, eslint.config.mjs, .prettierrc.json
├── assets/icon.svg
├── render.yaml
├── wrangler.toml
└── package.json       # one runtime dependency: qrcode-generator
```

## Run locally

Requires Node.js 20+.

```bash
npm install
npm run build        # minify cynthia-v6 assets + write build-manifest.json + budget check
npm start            # http://localhost:3000
npm test             # 28 unit/integration tests
npm run check        # syntax checks + tests
```

The local server labels itself `Node.js (local)`. On Render, the `RENDER` env var makes it
label itself `Render`. Without Cloudflare bindings, share cards live in memory; summary endpoints
use local extractive summaries and everything else works the same.

## Deploy to Cloudflare Workers

Wrangler is configured for the worker name `cynthia-browser`, which produces
`https://cynthia-browser.crookshanksgamingyt.workers.dev` under the account whose workers.dev
subdomain is `crookshanksgamingyt`. KV namespace `PROXY_KV` is already created and bound in
`wrangler.toml`, and `public/` is wired as the static assets directory.

```bash
npm run deploy:dry   # bundle + binding check without uploading
npm run deploy       # or: wrangler deploy
```

Optional lock-down and verification:

```bash
wrangler secret put ACCESS_KEY
curl.exe https://cynthia-browser.crookshanksgamingyt.workers.dev/healthz
curl.exe "https://cynthia-browser.crookshanksgamingyt.workers.dev/api/egress"
```

## Cloudflare Pages mirror

The same worker also runs as a Cloudflare Pages Functions `_worker.js`, deployed at
`https://cynthia-browser.pages.dev`, with the same `PROXY_KV` binding. The Pages mirror
is a fast fallback if the main Workers domain is unavailable or blocked; custom domains can be
attached to the Pages project in the Cloudflare dashboard.

```bash
npm run build:pages   # bundle src/worker.js + public/ into pages/dist
npm run deploy:pages  # deploy the Pages project cynthia-browser
```

The Pages config lives in `pages/wrangler.toml`; `src/core.js` delegates
`/manifest.webmanifest`, `/sw.js`, `/assets/*`, `/icons/*` and `/extension/*` to `env.ASSETS` in
Pages advanced mode. Version 6.0.0 ships the v6 performance and workflow pass (external cached
assets, edge/proxy/search caches, streaming static delivery, RUM, tab groups, split view, vertical
tabs, downloads shelf, start-page customiser, fallback banner and CI/quality scaffolding).

## Deploy to Render

`render.yaml` is a Render Blueprint for a free Node web service named `proxy`:

- Build: `npm install`
- Start: `npm start`
- Health check: `/healthz`
- Optional env var: `ACCESS_KEY`

Render runs the same `src/core.js` through `src/server.js`, serves `public/` statically, and
relies on `x-forwarded-host` / `x-forwarded-proto` for correct absolute links. There is no
durable KV on Render, so share cards are in-memory (lost on restart); summaries run locally using
extractive sentence scoring.

## Notes and limitations

- **Not a VPN.** Sites see the proxy's IP; your ISP still sees traffic to the proxy. Don't
  enter secrets, banking credentials, or anything sensitive through a public proxy.
- **Origin isolation.** Cookies are host-scoped inside the proxy via a `__p_<hash>_` prefix,
  and custom CSS/JS is stored per host, but true browser-level per-site origin isolation
  (wildcard subdomains per destination) requires a custom domain with a wildcard DNS record;
  it is not possible on a shared `workers.dev` hostname. The Proxy CSP keeps pages on the
  proxy's own origin and blocks external connections.
- **Tracker blocking is best effort.** Server-side blocklist removal plus a runtime fetch/XHR/
  beacon shim, CSP and MutationObserver catch common trackers; a site that proxies analytics
  through its own first-party endpoints can still evade it.
- **Screenshots** use thum.io (Cloudflare Browser Rendering returned HTTP 429 rate limits on
  the free account). thum.io may rate-limit or fail on some sites; errors render an SVG card
  or JSON if requested.
- **Wayback fallback** triggers on fetch failures, Cloudflare 52x edge errors, and upstream
  403/451 responses for GET/HEAD. If no snapshot exists, site 403/451 responses pass through
  unchanged; fetch/52x failures show Cynthia Browser's error page with a Wayback search link.
- **Summary output** is generated locally from extracted page sentences, so it can be brief or
  rough; it is clearly labelled in the interface.
- **PDF export** is a lightweight text layout (headings, paragraphs, lists, quotes, code) with
  Helvetica/Courier base fonts — no images or complex tables.
- **PWA/service worker** cache-first serves `/assets/*` and icons, stale-while-revalidate
  serves the Library shell/manifest, and network-first handles `/` navigation with an offline
  fallback. Offline-saved articles live in the Cache API; proxied pages, APIs, summaries and downloads
  are never intercepted.
- **v6 performance notes.** The shell's BASE/PREMIUM CSS and JS kernel are extracted at build
  time into content-hashed, immutable assets (`cynthia-shell.*`, `cynthia-browser.*`), minified
  by lightningcss (Rust) and esbuild (Go). The proxy runtime and toolbar are also build-time
  hashed assets (`cynthia-runtime.*`, `cynthia-toolbar.*`) shared and cached across every proxied
  site; a proxied page only injects a tiny `window.__PROXY_CONFIG__` object plus script tags.
  Only the tiny theme boot script stays inline. The `cynthia-v6` layer is external, deferred and
  immutable-cached. Builds emit precompressed Brotli (q11) + gzip (q9) sidecars for Render,
  where Node preloads static assets into memory at startup and streams compressible dynamic
  responses with Brotli/gzip. Shell pages use public short-lived cache headers, `Link` preloads
  and service-worker stale-while-revalidate for instant warm loads. Proxied HTML is still fetched
  fully into memory before rewriting (Workers `HTMLRewriter` streaming rewrite is not wired in
  yet), and summary interactions use a cancellable request plus a cached result. Screenshot/PDF/QR
  caches are per-isolate bounded memory (no R2 bucket is bound); Cloudflare cache rules are
  recommended for static assets (see `public/_headers`), while private/proxied HTML stays
  uncached by CDN unless cacheable by the in-isolate cookie-safe cache. True per-site wildcard
  origin isolation still needs the custom domain + wildcard DNS.
- **Rate limits** are per isolate and best effort (see above), not a hard global quota.
- **Share cards** in memory disappear on restart/cold start; use KV (Workers) for durable
  cards. `store` / `persisted` fields in `/api/share` tell you which backend was used.
- **Access gate** is optional and off unless `ACCESS_KEY` is set.
