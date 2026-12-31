import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { WebSocketServer } from 'ws';
import { chromium } from 'playwright-core';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT || 10000);
const CHROME_PATH = process.env.CHROME_PATH || '/usr/bin/google-chrome-stable';
const viewerPath = path.join(__dirname, 'viewer.html');
const viewerHtml = () => fs.readFileSync(viewerPath);

let browser = null;
let launching = null;
const sessions = new Map();
const idleTimers = new Map();
const SESSION_GRACE_MS = 8 * 60 * 1000;

async function ensureBrowser() {
  if (browser && browser.isConnected()) return browser;
  if (launching) return launching;
  launching = chromium.launch({
    executablePath: CHROME_PATH,
    headless: process.env.HEADLESS === '0' ? false : true,
    args: [
      '--no-sandbox',
      '--disable-setuid-sandbox',
      '--disable-dev-shm-usage',
      '--disable-blink-features=AutomationControlled',
      '--autoplay-policy=no-user-gesture-required',
      '--no-first-run',
      '--no-default-browser-check',
      '--disable-features=Translate,MediaRouter,OptimizationHints',
      '--window-size=1440,900',
    ],
  }).then((b) => {
    browser = b;
    launching = null;
    b.on('disconnected', () => { browser = null; });
    return b;
  }).catch((err) => { launching = null; throw err; });
  return launching;
}

async function createSession(sessionId) {
  const b = await ensureBrowser();
  const context = await b.newContext({
    viewport: { width: 1280, height: 760 },
    deviceScaleFactor: 1,
    locale: 'en-US',
    timezoneId: 'America/Los_Angeles',
    ignoreHTTPSErrors: true,
    acceptDownloads: true,
  });
  const page = await context.newPage();
  page.on('dialog', (d) => { try { d.dismiss(); } catch {} });
  const session = { id: sessionId, context, page, ws: null, cdp: null, lastUrl: 'https://www.youtube.com/', lastSeen: Date.now() };
  sessions.set(sessionId, session);
  return session;
}

async function attachScreencast(session, ws) {
  const { page } = session;
  if (session.cdp) { try { await session.cdp.detach(); } catch {} }
  const cdp = await session.context.newCDPSession(page);
  session.cdp = cdp;
  cdp.on('Page.screencastFrame', async (ev) => {
    if (session.ws !== ws || ws.readyState !== 1) return;
    try {
      const frame = Buffer.from(ev.data, 'base64');
      if (ws.bufferedAmount > 2 * 1024 * 1024) {
        try { await cdp.send('Page.screencastFrameAck', { sessionId: ev.sessionId }); } catch {}
        return;
      }
      ws.send(frame);
      try { await cdp.send('Page.screencastFrameAck', { sessionId: ev.sessionId }); } catch {}
    } catch {}
  });
  await cdp.send('Page.enable');
  await cdp.send('Page.startScreencast', {
    format: 'jpeg',
    quality: 65,
    maxWidth: 1600,
    maxHeight: 1000,
    everyNthFrame: 1,
  });
}

function sendJson(ws, obj) {
  if (ws && ws.readyState === 1) {
    try { ws.send(JSON.stringify(obj)); } catch {}
  }
}

async function gotoUrl(session, raw) {
  let u = String(raw || '').trim();
  if (!u) return;
  if (!/^https?:\/\//i.test(u)) {
    if (/^[a-z0-9.-]+\.[a-z]{2,}(?::\d+)?(?:\/.*)?$/i.test(u)) u = 'https://' + u;
    else u = 'https://www.google.com/search?q=' + encodeURIComponent(u);
  }
  let valid = false;
  try { const p = new URL(u); valid = p.protocol === 'http:' || p.protocol === 'https:'; } catch {}
  if (!valid) return;
  session.lastUrl = u;
  try { await session.page.goto(u, { waitUntil: 'domcontentloaded', timeout: 45000 }); } catch {}
}

const MOD_KEYS = { Alt: 1, Control: 2, Meta: 4, Shift: 8 };

function cdpKeyParams(ev, type) {
  const mods = (ev.altKey ? 1 : 0) | (ev.ctrlKey ? 2 : 0) | (ev.metaKey ? 4 : 0) | (ev.shiftKey ? 8 : 0);
  const key = String(ev.key || '');
  const code = String(ev.code || '');
  const keyCode = Number(ev.keyCode || 0);
  const printable = key.length === 1 && !ev.ctrlKey && !ev.metaKey && !ev.altKey;
  const params = {
    type,
    key,
    code,
    windowsVirtualKeyCode: keyCode || undefined,
    nativeVirtualKeyCode: keyCode || undefined,
    modifiers: mods,
  };
  if (type === 'keyDown' && printable) {
    params.type = 'keyDown';
    params.text = key;
    params.unmodifiedText = key;
  } else if (type === 'keyDown') {
    params.type = 'rawKeyDown';
  }
  return params;
}

async function handleMessage(session, ws, msg) {
  const { page, context } = session;
  session.lastSeen = Date.now();
  if (msg.t === 'nav') return gotoUrl(session, msg.url);
  if (msg.t === 'back') { try { await page.goBack({ timeout: 12000 }); } catch {} return; }
  if (msg.t === 'fwd') { try { await page.goForward({ timeout: 12000 }); } catch {} return; }
  if (msg.t === 'reload') { try { await page.reload({ timeout: 20000 }); } catch {} return; }
  if (msg.t === 'stop') { try { await page.evaluate(() => window.stop()); } catch {} return; }
  if (msg.t === 'resize') {
    const w = Math.max(320, Math.min(1600, Math.round(Number(msg.w) || 1280)));
    const h = Math.max(240, Math.min(1000, Math.round(Number(msg.h) || 760)));
    try { await page.setViewportSize({ width: w, height: h }); } catch {}
    return;
  }
  if (msg.t === 'mouse') {
    const cdp = session.cdp;
    if (!cdp) return;
    const x = Number(msg.x || 0), y = Number(msg.y || 0);
    const button = msg.button === 2 ? 'right' : msg.button === 1 ? 'middle' : 'left';
    try {
      if (msg.action === 'move') await cdp.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x, y, button: 'none' });
      else if (msg.action === 'down') await cdp.send('Input.dispatchMouseEvent', { type: 'mousePressed', x, y, button, clickCount: 1, buttons: 1 << (msg.button || 0) });
      else if (msg.action === 'up') await cdp.send('Input.dispatchMouseEvent', { type: 'mouseReleased', x, y, button, clickCount: 1, buttons: 0 });
      else if (msg.action === 'wheel') await cdp.send('Input.dispatchMouseEvent', { type: 'mouseWheel', x, y, deltaX: Number(msg.dx || 0), deltaY: Number(msg.dy || 0) });
    } catch {}
    return;
  }
  if (msg.t === 'key') {
    const cdp = session.cdp;
    if (!cdp) return;
    try {
      const ev = msg;
      if (ev.type === 'down') {
        const p = cdpKeyParams(ev, 'keyDown');
        await cdp.send('Input.dispatchKeyEvent', p);
      } else if (ev.type === 'up') {
        const p = cdpKeyParams(ev, 'keyUp');
        p.type = 'keyUp';
        delete p.text;
        delete p.unmodifiedText;
        await cdp.send('Input.dispatchKeyEvent', p);
      }
    } catch {}
    return;
  }
  if (msg.t === 'text') {
    const cdp = session.cdp;
    if (!cdp || !msg.text) return;
    try { await cdp.send('Input.insertText', { text: String(msg.text) }); } catch {}
    return;
  }
  if (msg.t === 'close') {
    try { await context.close(); } catch {}
    sessions.delete(session.id);
    return;
  }
}

const server = http.createServer(async (req, res) => {
  const u = new URL(req.url || '/', 'http://127.0.0.1');
  if (u.pathname === '/healthz') {
    res.writeHead(200, { 'content-type': 'application/json', 'cache-control': 'no-store' });
    res.end(JSON.stringify({ ok: true, chrome: !!browser, sessions: sessions.size }));
    return;
  }
  if (u.pathname === '/' || u.pathname === '/index.html') {
    try {
      const html = viewerHtml();
      res.writeHead(200, { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' });
      res.end(html);
    } catch (err) {
      res.writeHead(500); res.end('viewer missing');
    }
    return;
  }
  res.writeHead(404, { 'content-type': 'text/plain' });
  res.end('Not found');
});

const wss = new WebSocketServer({ server, path: '/ws', maxPayload: 1024 * 1024 });
wss.on('connection', async (ws, req) => {
  if (sessions.size >= 4) {
    sendJson(ws, { t: 'error', message: 'Server browser is busy. Close another live browser tab and try again.' });
    try { ws.close(); } catch {}
    return;
  }
  const connParams = new URL(req.url || '/', 'http://127.0.0.1').searchParams;
  const wantedSession = connParams.get('session');
  let session = wantedSession ? sessions.get(wantedSession) : null;
  if (session && session.ws && session.ws.readyState === 1) session = null;
  let reused = false;
  try {
    if (session) {
      reused = true;
      const pendingIdle = idleTimers.get(session.id);
      if (pendingIdle) { clearTimeout(pendingIdle); idleTimers.delete(session.id); }
    } else {
      const sessionId = wantedSession && /^s-[a-z0-9]+$/i.test(wantedSession) && !sessions.has(wantedSession)
        ? wantedSession
        : 's-' + Math.random().toString(36).slice(2) + Date.now().toString(36);
      session = await createSession(sessionId);
    }
  } catch (err) {
    sendJson(ws, { t: 'error', message: 'Could not start server-side Chrome: ' + String(err && err.message || err) });
    try { ws.close(); } catch {}
    return;
  }
  session.ws = ws;
  session.lastSeen = Date.now();
  ws.send(JSON.stringify({ t: 'session', id: session.id }));
  await attachScreencast(session, ws);
  session.page.on('framenavigated', (frame) => {
    if (frame === session.page.mainFrame()) {
      session.lastUrl = frame.url();
      sendJson(session.ws, { t: 'url', url: frame.url() });
    }
  });
  session.page.on('load', () => { sendJson(session.ws, { t: 'title', title: '' }); });
  try {
    if (!reused) {
      const start = connParams.get('url');
      await gotoUrl(session, start || 'https://www.youtube.com/');
    }
    if (session.cdp) {
      await session.cdp.send('Page.startScreencast', { format: 'jpeg', quality: 65, maxWidth: 1600, maxHeight: 1000, everyNthFrame: 1 }).catch(() => {});
    }
  } catch {}
  sendJson(ws, { t: 'ready', id: session.id });
  ws.on('message', async (data, isBinary) => {
    if (isBinary) return;
    let msg;
    try { msg = JSON.parse(String(data)); } catch { return; }
    if (!msg || typeof msg !== 'object') return;
    if (msg.t === 'ping') { session.lastSeen = Date.now(); return; }
    try { await handleMessage(session, ws, msg); } catch {}
  });
  ws.on('close', () => {
    if (session.ws === ws) session.ws = null;
    if (session.cdp) { try { session.cdp.send('Page.stopScreencast').catch(() => {}); } catch {} }
    const timer = setTimeout(async () => {
      if (session.ws) return;
      try { await session.context.close(); } catch {}
      sessions.delete(session.id);
    }, SESSION_GRACE_MS);
    idleTimers.set(session.id, timer);
  });
});

server.listen(PORT, '0.0.0.0', () => {
  console.log('Cynthia server-side Chrome runner listening on ' + PORT);
});
