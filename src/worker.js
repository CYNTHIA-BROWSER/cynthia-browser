import { handleRequest, handleWebSocketUpgrade, CYNTHIA_VERSION } from './core.js';

export default {
  async fetch(request, env, ctx) {
    const started = Date.now();
    const reqUrl = new URL(request.url);
    if (reqUrl.pathname === '/ws' && String(request.headers.get('upgrade') || '').toLowerCase() === 'websocket') {
      return await handleWebSocketUpgrade(request, reqUrl);
    }
    const res = await handleRequest(request, { runtime: 'Cloudflare Workers', env, ctx });
    if (res && (res.status === 101 || res.webSocket)) return res;
    const headers = new Headers(res.headers);
    if (!headers.has('x-content-type-options')) headers.set('x-content-type-options', 'nosniff');
    if (!headers.has('referrer-policy')) headers.set('referrer-policy', 'strict-origin-when-cross-origin');
    if (!headers.has('permissions-policy')) headers.set('permissions-policy', 'camera=(), microphone=(), geolocation=()');
    if (!headers.has('x-cynthia-version')) headers.set('x-cynthia-version', CYNTHIA_VERSION);
    if (!headers.has('server-timing')) headers.set('server-timing', 'cynthia;dur=' + (Date.now() - started));
    if (ctx && typeof ctx.waitUntil === 'function') {
      ctx.waitUntil(Promise.resolve());
    }
    return new Response(res.body, { status: res.status, statusText: res.statusText, headers });
  },
};
