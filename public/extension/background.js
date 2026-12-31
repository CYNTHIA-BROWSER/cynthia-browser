// Cynthia Browser Companion
// 1) Open the active tab through Cynthia Browser.
// 2) Mirror a real Google/YouTube browser session into Cynthia's proxy cookie buckets
//    so Google services stay signed in through the proxy. Cookie values never leave
//    the browser: they are copied between origins the browser already trusts.

const VERSION = '1.1.3';
const PROXY_TARGETS = [
  'https://cynthia-browser.pages.dev',
  'https://cynthia-browser.crookshanksgamingyt.workers.dev',
  'https://localhost:3444',
];
const COOKIE_SOURCES = [
  { lookup: 'google.com', domain: '.google.com', prefix: '__p_7796c245_' },
  { lookup: 'youtube.com', domain: '.youtube.com', prefix: '__p_46623f6d_' },
];
const SESSION_NAMES = new Set([
  'SID', 'HSID', 'SSID', 'APISID', 'SAPISID', 'LOGIN_INFO',
  '__Secure-1PSID', '__Secure-3PSID', '__Secure-1PAPISID', '__Secure-3PAPISID',
  '__Secure-1PSIDTS', '__Secure-3PSIDTS',
]);
const SYNCED_KEY = 'cynthiaSyncedCookiesV1';
const SIG_KEY = 'cynthiaCookieSigV1';
const STATUS_KEY = 'cynthiaGoogleStatusV1';
const LOGIN_URL = 'https://accounts.google.com/ServiceLogin?service=youtube&continue=' + encodeURIComponent('https://www.youtube.com/') + '&hl=en';

let syncChain = Promise.resolve();
let syncTimer = null;

chrome.action.onClicked.addListener((tab) => {
  if (!tab.url || !/^https?:/i.test(tab.url)) return;
  chrome.tabs.create({
    url: 'https://cynthia-browser.crookshanksgamingyt.workers.dev/p/' + tab.url,
  });
});

function fnv1a(str) {
  let h = 0x811c9dc5;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return (h >>> 0).toString(16).padStart(8, '0');
}

async function sourceCookies() {
  const out = { google: [], youtube: [] };
  for (const source of COOKIE_SOURCES) {
    let list = [];
    try {
      list = await chrome.cookies.getAll({ domain: source.lookup });
    } catch {
      list = [];
    }
    const byName = new Map();
    for (const c of list) {
      if (!c || !c.name) continue;
      if (c.domain !== source.domain) continue;
      const prev = byName.get(c.name);
      // Prefer root-path cookies when a name appears on multiple paths.
      if (!prev || (c.path === '/' && prev.path !== '/')) byName.set(c.name, c);
      else if (!byName.has(c.name)) byName.set(c.name, c);
    }
    const key = source.lookup === 'youtube.com' ? 'youtube' : 'google';
    out[key] = [...byName.values()].sort((a, b) => a.name.localeCompare(b.name));
  }
  return out;
}

function sourceSignature(sources) {
  const parts = [];
  for (const [bucket, list] of Object.entries(sources)) {
    for (const c of list) {
      parts.push(bucket + ':' + c.name + '=' + c.value + ';' + (c.path || '/'));
    }
  }
  return fnv1a(parts.join('\n')) + ':' + parts.length;
}

function hasSession(list) {
  return list.some((c) => SESSION_NAMES.has(c.name) && c.value);
}

async function syncGoogleCookies(reason) {
  const run = async () => {
    const sources = await sourceCookies();
    const sig = sourceSignature(sources);
    const stored = await chrome.storage.local.get([SYNCED_KEY, SIG_KEY, STATUS_KEY]);
    const prevSynced = stored[SYNCED_KEY] || {};
    const prevSig = stored[SIG_KEY] || '';
    const prevStatus = stored[STATUS_KEY] || {};
    const changed = prevSig !== sig;
    const changedAt = changed ? Date.now() : (prevStatus.changedAt || 0);
    const nextSynced = {};
    const buckets = [
      { list: sources.google, prefix: COOKIE_SOURCES[0].prefix },
      { list: sources.youtube, prefix: COOKIE_SOURCES[1].prefix },
    ];

    for (const target of PROXY_TARGETS) {
      for (const bucket of buckets) {
        for (const c of bucket.list) {
          const name = bucket.prefix + c.name;
          const key = target + '|' + name;
          const details = {
            url: target + '/',
            name,
            value: c.value,
            path: '/',
            secure: true,
            httpOnly: !!c.httpOnly,
          };
          if (c.sameSite && c.sameSite !== 'unspecified') details.sameSite = c.sameSite;
          if (!c.session && c.expirationDate) details.expirationDate = c.expirationDate;
          try {
            await chrome.cookies.set(details);
            nextSynced[key] = 1;
          } catch {
            /* skip cookies the browser refuses to copy */
          }
        }
      }
      // Remove stale mirrored cookies for this target (e.g. after Google sign-out).
      for (const key of Object.keys(prevSynced)) {
        if (!key.startsWith(target + '|')) continue;
        if (nextSynced[key]) continue;
        const name = key.slice(target.length + 1);
        try {
          await chrome.cookies.remove({ url: target + '/', name });
        } catch {
          /* ignore */
        }
      }
    }

    const googleLoggedIn = hasSession(sources.google);
    const youtubeLoggedIn = hasSession(sources.youtube);
    const status = {
      ok: true,
      extension: true,
      version: VERSION,
      loggedIn: googleLoggedIn || youtubeLoggedIn,
      googleLoggedIn,
      youtubeLoggedIn,
      googleCount: sources.google.length,
      youtubeCount: sources.youtube.length,
      changedAt,
      syncedAt: Date.now(),
      reason: reason || 'auto',
    };
    await chrome.storage.local.set({
      [SYNCED_KEY]: nextSynced,
      [SIG_KEY]: sig,
      [STATUS_KEY]: status,
    });
    await broadcast({ type: 'google-synced', fresh: changed, status });
    return status;
  };
  syncChain = syncChain.then(run, run);
  return syncChain;
}

async function broadcast(msg) {
  const patterns = [
    'https://cynthia-browser.pages.dev/*',
    'https://cynthia-browser.crookshanksgamingyt.workers.dev/*',
    'https://localhost/*',
    'http://localhost/*',
    'https://127.0.0.1/*',
    'http://127.0.0.1/*',
  ];
  let tabs = [];
  try {
    tabs = await chrome.tabs.query({ url: patterns });
  } catch {
    tabs = [];
  }
  for (const tab of tabs) {
    if (!tab || tab.id == null) continue;
    try {
      await chrome.tabs.sendMessage(tab.id, msg);
    } catch {
      /* no bridge on this tab */
    }
  }
}

function scheduleSync(reason) {
  if (syncTimer) clearTimeout(syncTimer);
  syncTimer = setTimeout(() => {
    syncTimer = null;
    syncGoogleCookies(reason).catch(() => {});
  }, 450);
}

chrome.cookies.onChanged.addListener((info) => {
  if (!info || !info.cookie) return;
  const domain = String(info.cookie.domain || '');
  if (!/(^|\.)google\.com$/i.test(domain) && !/(^|\.)youtube\.com$/i.test(domain)) return;
  scheduleSync('cookie-change');
});
chrome.tabs.onUpdated.addListener((tabId, change, tab) => {
  if (!tab || !tab.url) return;
  if (change.status === 'complete' && /^https:\/\/([^/]+\.)?(google\.com|youtube\.com)\//i.test(tab.url)) scheduleSync('tab-load');
});

async function openGoogleLogin() {
  let bounds = { left: 100, top: 100, width: 620, height: 760 };
  try {
    const win = await chrome.windows.getLastFocused();
    if (win && typeof win.left === 'number' && typeof win.top === 'number') {
      const w = 520, h = Math.min(740, Math.max(560, win.height - 80));
      bounds = {
        left: Math.max(0, Math.round(win.left + Math.max(0, (win.width - w) / 2))),
        top: Math.max(0, Math.round(win.top + Math.max(0, (win.height - h) / 2))),
        width: w,
        height: h,
      };
    }
  } catch {}
  try {
    const popup = await chrome.windows.create({ url: LOGIN_URL, type: 'popup', focused: true, ...bounds });
    return { ok: true, windowId: popup && popup.id };
  } catch {
    const tab = await chrome.tabs.create({ url: LOGIN_URL, active: true });
    return { ok: true, tabId: tab && tab.id };
  }
}

chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  if (!msg || typeof msg !== 'object') return false;
  if (msg.type === 'ping') {
    sendResponse({ ok: true, extension: true, version: VERSION });
    return false;
  }
  if (msg.type === 'google-status' || msg.type === 'google-sync' || msg.type === 'sync-google') {
    syncGoogleCookies(msg.type).then(
      (status) => sendResponse(status),
      (err) => sendResponse({ ok: false, extension: true, error: String(err && err.message || err) })
    );
    return true;
  }
  if (msg.type === 'google-login') {
    openGoogleLogin().then(
      (r) => sendResponse(r),
      (err) => sendResponse({ ok: false, error: String(err && err.message || err) })
    );
    return true;
  }
  return false;
});

chrome.runtime.onInstalled.addListener(() => {
  syncGoogleCookies('installed').catch(() => {});
});
chrome.runtime.onStartup.addListener(() => {
  syncGoogleCookies('startup').catch(() => {});
});
syncGoogleCookies('boot').catch(() => {});
