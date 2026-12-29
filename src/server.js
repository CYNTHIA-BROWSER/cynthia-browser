/**
 * Node.js entry point for Render (and local development).
 * Bridges Node's http server to the Web-standard handler in core.js.
 * Static PWA / extension files from ./public are served directly here, the
 * same way Cloudflare's static-assets binding serves them in production.
 */
import http from 'node:http';
import https from 'node:https';
import { createHash } from 'node:crypto';
import path from 'node:path';
import { readFile, readdir, stat } from 'node:fs/promises';
import { createReadStream } from 'node:fs';
import { createGzip, createBrotliCompress, gzipSync, brotliCompressSync, constants as zlibConstants } from 'node:zlib';
import { fileURLToPath } from 'node:url';
import { Readable } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import { handleRequest, websocketUpstream, CYNTHIA_VERSION } from './core.js';

const PORT = Number(process.env.PORT || 3000);
const HOST = process.env.HOST || '0.0.0.0';
const runtime = process.env.RENDER ? 'Render' : 'Node.js (local)';
const MAX_BODY_BYTES = 20 * 1024 * 1024;
const PUBLIC_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', 'public');

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.svg': 'image/svg+xml; charset=utf-8',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.avif': 'image/avif',
  '.woff2': 'font/woff2',
  '.ico': 'image/x-icon',
  '.md': 'text/markdown; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.zip': 'application/zip',
};

const COMPRESSIBLE = new Set(['.html', '.css', '.js', '.mjs', '.json', '.webmanifest', '.svg', '.md', '.txt']);
const STATIC_CACHE = new Map();
const STATIC_CACHE_MAX_BYTES = 2 * 1024 * 1024;
const IMMUTABLE_ASSET_RE = /^\/assets\/[A-Za-z0-9._-]+\.[0-9a-f]{8,12}\.(?:css|js|png|svg|webp|woff2|ico)$/;
const DYNAMIC_COMPRESSIBLE_RE = /^(?:text\/|application\/(?:json|javascript|xml|manifest\+json|x-javascript|rss\+xml)|image\/svg\+xml)/i;

function acceptsEncoding(header, encoding) {
  const want = encoding.toLowerCase();
  return String(header || '')
    .toLowerCase()
    .split(',')
    .some((part) => {
      const pieces = part.trim().split(';');
      if (pieces[0].trim() !== want) return false;
      const q = pieces.slice(1).find((p) => p.trim().startsWith('q='));
      return !q || Number(q.split('=')[1]) > 0;
    });
}

const STATIC_FILES = new Set([
  '/manifest.webmanifest',
  '/sw.js',
  '/icon.svg',
  '/favicon.ico',
  '/favicon.svg',
  '/icons/icon-192.png',
  '/icons/icon-512.png',
  '/extension/manifest.json',
  '/extension/background.js',
  '/extension/README.md',
  '/extension/cynthia-browser-opener.zip',
]);

async function tryStatic(pathname, method) {
  if (method !== 'GET' && method !== 'HEAD') return null;
  const isAsset = pathname.startsWith('/assets/') && /^\/assets\/[A-Za-z0-9._-]+$/.test(pathname);
  if (!STATIC_FILES.has(pathname) && !isAsset) return null;
  if (/\.(?:br|gz)$/.test(pathname)) return null;
  const filePath = path.join(PUBLIC_DIR, pathname);
  if (!filePath.startsWith(PUBLIC_DIR + path.sep)) return null;
  const immutable = IMMUTABLE_ASSET_RE.test(pathname);
  const cached = STATIC_CACHE.get(pathname);
  if (cached && (immutable || Date.now() - cached.loadedAt < 2000)) return cached;
  try {
    const info = await stat(filePath);
    if (!info.isFile()) return null;
    if (cached && cached.mtimeMs === info.mtimeMs && cached.size === info.size) {
      cached.loadedAt = Date.now();
      return cached;
    }
    const ext = path.extname(filePath).toLowerCase();
    const compressible = COMPRESSIBLE.has(ext) && info.size > 512;
    let raw = null;
    let gzip = null;
    let br = null;
    if (info.size <= STATIC_CACHE_MAX_BYTES) {
      raw = await readFile(filePath);
      if (compressible) {
        const [gzSidecar, brSidecar] = await Promise.all([
          readFile(filePath + '.gz').catch(() => null),
          readFile(filePath + '.br').catch(() => null),
        ]);
        gzip = gzSidecar || gzipSync(raw, { level: 5 });
        br = brSidecar || brotliCompressSync(raw, { params: { [zlibConstants.BROTLI_PARAM_QUALITY]: 6 } });
      }
    }
    const etag = raw
      ? '"' + createHash('sha256').update(raw).digest('hex').slice(0, 16) + '"'
      : '"' + info.size.toString(16) + '-' + Math.floor(info.mtimeMs).toString(16) + '"';
    const headers = {
      'content-type': MIME[ext] || 'application/octet-stream',
      'cache-control': isAsset ? 'public, max-age=31536000, immutable' : pathname === '/sw.js' ? 'no-cache' : 'public, max-age=3600',
      etag,
      'last-modified': info.mtime.toUTCString(),
      'x-content-type-options': 'nosniff',
      'referrer-policy': 'strict-origin-when-cross-origin',
      'permissions-policy': 'camera=(), microphone=(), geolocation=()',
      'x-cynthia-version': CYNTHIA_VERSION,
    };
    if (pathname === '/sw.js') headers['service-worker-allowed'] = '/';
    const entry = {
      filePath,
      info,
      ext,
      headers,
      isAsset,
      immutable,
      mtimeMs: info.mtimeMs,
      size: info.size,
      raw,
      gzip,
      br,
      compressible,
      loadedAt: Date.now(),
    };
    if (info.size <= STATIC_CACHE_MAX_BYTES) STATIC_CACHE.set(pathname, entry);
    return entry;
  } catch {
    return null;
  }
}

async function preloadStatic() {
  const paths = new Set(STATIC_FILES);
  try {
    for (const name of await readdir(path.join(PUBLIC_DIR, 'assets'))) {
      if (/^[A-Za-z0-9._-]+$/.test(name) && !/\.(?:br|gz)$/.test(name)) paths.add('/assets/' + name);
    }
  } catch {
    /* assets dir missing: skip preload */
  }
  await Promise.all([...paths].map((p) => tryStatic(p, 'GET').catch(() => null)));
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let size = 0;
    req.on('data', (chunk) => {
      size += chunk.length;
      if (size > MAX_BODY_BYTES) {
        reject(new Error('Request body too large'));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => resolve(chunks.length ? Buffer.concat(chunks) : null));
    req.on('error', reject);
  });
}

const server = http.createServer(async (req, res) => {
  try {
    const host = req.headers['x-forwarded-host'] || req.headers.host || `localhost:${PORT}`;
    const proto = String(req.headers['x-forwarded-proto'] || 'http').split(',')[0].trim() || 'http';
    const url = new URL(req.url || '/', `${proto}://${host}`);
    const method = (req.method || 'GET').toUpperCase();

    const started = Date.now();
    const staticHit = await tryStatic(url.pathname, method);
    if (staticHit) {
      if (req.headers['if-none-match'] === staticHit.headers.etag) {
        res.writeHead(304, staticHit.headers);
        res.end();
        return;
      }
      const accept = String(req.headers['accept-encoding'] || '');
      const outHeaders = { ...staticHit.headers };
      let body = staticHit.raw;
      if (staticHit.br && acceptsEncoding(accept, 'br')) {
        body = staticHit.br;
        outHeaders['content-encoding'] = 'br';
      } else if (staticHit.gzip && acceptsEncoding(accept, 'gzip')) {
        body = staticHit.gzip;
        outHeaders['content-encoding'] = 'gzip';
      }
      if (staticHit.compressible) outHeaders.vary = 'Accept-Encoding';
      if (body) outHeaders['content-length'] = String(body.length);
      outHeaders['server-timing'] = 'cynthia;dur=' + (Date.now() - started);
      res.writeHead(200, outHeaders);
      if (method === 'HEAD') {
        res.end();
        return;
      }
      if (body) {
        res.end(body);
        return;
      }
      await pipeline(createReadStream(staticHit.filePath), res);
      return;
    }

    const headers = new Headers();
    for (const [key, value] of Object.entries(req.headers)) {
      if (Array.isArray(value)) {
        for (const v of value) headers.append(key, v);
      } else if (value !== undefined) {
        headers.set(key, value);
      }
    }

    const body = method === 'GET' || method === 'HEAD' ? null : await readBody(req);

    const request = new Request(url, {
      method,
      headers,
      body: body || undefined,
    });

    const env = {
      ACCESS_KEY: process.env.ACCESS_KEY || '',
    };
    const response = await handleRequest(request, { runtime, env });

    res.statusCode = response.status;
    if (response.statusText) res.statusMessage = response.statusText;

    const setCookies = typeof response.headers.getSetCookie === 'function' ? response.headers.getSetCookie() : [];
    for (const [key, value] of response.headers) {
      if (key.toLowerCase() === 'set-cookie') continue;
      res.setHeader(key, value);
    }
    if (setCookies.length) res.setHeader('set-cookie', setCookies);
    if (!res.hasHeader('x-content-type-options')) res.setHeader('x-content-type-options', 'nosniff');
    if (!res.hasHeader('referrer-policy')) res.setHeader('referrer-policy', 'strict-origin-when-cross-origin');
    if (!res.hasHeader('permissions-policy')) res.setHeader('permissions-policy', 'camera=(), microphone=(), geolocation=()');
    if (!res.hasHeader('x-cynthia-version')) res.setHeader('x-cynthia-version', CYNTHIA_VERSION);
    if (!res.hasHeader('server-timing')) res.setHeader('server-timing', 'cynthia;dur=' + (Date.now() - started));

    if (!response.body || method === 'HEAD') {
      res.end();
      return;
    }

    const contentType = String(response.headers.get('content-type') || '');
    const compressible = DYNAMIC_COMPRESSIBLE_RE.test(contentType);
    const existingEncoding = response.headers.get('content-encoding') || '';
    const rawLength = Number(response.headers.get('content-length') || 0);
    const noTransform = /no-transform/i.test(String(response.headers.get('cache-control') || ''));
    const compressStatus = response.status !== 204 && response.status !== 206 && response.status !== 304;
    let dynamicEncoding = '';
    if (
      compressible &&
      !existingEncoding &&
      !noTransform &&
      compressStatus &&
      !response.headers.has('content-range') &&
      !(rawLength && rawLength < 1024)
    ) {
      const accept = req.headers['accept-encoding'];
      if (acceptsEncoding(accept, 'br')) dynamicEncoding = 'br';
      else if (acceptsEncoding(accept, 'gzip')) dynamicEncoding = 'gzip';
    }
    if (compressible || existingEncoding) {
      const vary = res.getHeader('vary');
      res.setHeader('vary', vary ? String(vary) + ', Accept-Encoding' : 'Accept-Encoding');
    }
    if (dynamicEncoding === 'br') {
      res.removeHeader('content-length');
      res.setHeader('content-encoding', 'br');
      await pipeline(
        Readable.fromWeb(response.body),
        createBrotliCompress({ params: { [zlibConstants.BROTLI_PARAM_QUALITY]: 4 } }),
        res
      );
      return;
    }
    if (dynamicEncoding === 'gzip') {
      res.removeHeader('content-length');
      res.setHeader('content-encoding', 'gzip');
      await pipeline(Readable.fromWeb(response.body), createGzip({ level: 4 }), res);
      return;
    }

    await pipeline(Readable.fromWeb(response.body), res);
  } catch (error) {
    console.error('[proxy] request failed:', error);
    if (!res.headersSent) {
      res.writeHead(500, { 'content-type': 'text/plain; charset=utf-8', 'cache-control': 'no-store' });
    }
    if (!res.writableEnded) res.end('Cynthia Browser internal error');
  }
});

function rejectUpgrade(socket, status, statusText) {
  try {
    socket.write('HTTP/1.1 ' + status + ' ' + statusText + '\r\nConnection: close\r\nContent-Length: 0\r\n\r\n');
  } catch {
    /* ignore */
  }
  try {
    socket.destroy();
  } catch {
    /* ignore */
  }
}

server.on('upgrade', (req, socket, head) => {
  try {
    const host = req.headers['x-forwarded-host'] || req.headers.host || `localhost:${PORT}`;
    const proto = String(req.headers['x-forwarded-proto'] || 'http').split(',')[0].trim() || 'http';
    const proxyUrl = new URL(req.url || '/', `${proto}://${host}`);
    if (proxyUrl.pathname !== '/ws') {
      rejectUpgrade(socket, 404, 'Not Found');
      return;
    }
    const reqHeaders = new Headers();
    for (const [key, value] of Object.entries(req.headers)) {
      if (Array.isArray(value)) for (const v of value) reqHeaders.append(key, v);
      else if (value !== undefined) reqHeaders.set(key, value);
    }
    const info = websocketUpstream(reqHeaders, proxyUrl, proxyUrl.searchParams.get('url') || '');
    if (!info) {
      rejectUpgrade(socket, 400, 'Bad Request');
      return;
    }
    if (info.blocked) {
      rejectUpgrade(socket, 403, 'Forbidden');
      return;
    }
    const mod = info.url.startsWith('https:') ? https : http;
    const upHeaders = {};
    for (const [key, value] of info.headers) upHeaders[key] = value;
    const upReq = mod.request(info.url, { method: 'GET', headers: upHeaders });
    upReq.on('upgrade', (upRes, upSocket, upHead) => {
      const clientKey = String(req.headers['sec-websocket-key'] || '');
      const accept = createHash('sha1')
        .update(clientKey + '258EAFA5-E914-47DA-95CA-C5AB0DC85B11')
        .digest('base64');
      let out = 'HTTP/1.1 101 Switching Protocols\r\n';
      const h = upRes.headers;
      out += 'Upgrade: websocket\r\n';
      out += 'Connection: Upgrade\r\n';
      out += 'Sec-WebSocket-Accept: ' + accept + '\r\n';
      if (h['sec-websocket-protocol']) out += 'Sec-WebSocket-Protocol: ' + h['sec-websocket-protocol'] + '\r\n';
      out += '\r\n';
      try {
        socket.setNoDelay(true);
        upSocket.setNoDelay(true);
      } catch {
        /* ignore */
      }
      socket.write(out);
      if (upHead && upHead.length) socket.write(upHead);
      if (head && head.length) upSocket.write(head);
      upSocket.pipe(socket);
      socket.pipe(upSocket);
      const close = () => {
        try {
          socket.destroy();
        } catch {
          /* ignore */
        }
        try {
          upSocket.destroy();
        } catch {
          /* ignore */
        }
      };
      socket.on('error', close);
      upSocket.on('error', close);
      socket.on('close', close);
      upSocket.on('close', close);
    });
    upReq.on('response', (upRes) => {
      console.error('[ws] upstream refused upgrade:', upRes.statusCode);
      rejectUpgrade(socket, 502, 'Bad Gateway');
    });
    upReq.on('error', (error) => {
      console.error('[ws] upstream error:', error.message);
      rejectUpgrade(socket, 502, 'Bad Gateway');
    });
    upReq.end();
  } catch (error) {
    console.error('[ws] upgrade handler failed:', error && error.message);
    rejectUpgrade(socket, 502, 'Bad Gateway');
  }
});

server.headersTimeout = 35_000;
server.requestTimeout = 35_000;
server.keepAliveTimeout = 30_000;

await preloadStatic().catch(() => {});

server.listen(PORT, HOST, () => {
  console.log(`Cynthia Browser listening on http://${HOST}:${PORT} (runtime: ${runtime})`);
});
