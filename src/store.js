/**
 * Small persistence + abuse-guard layer.
 * - Share cards use Cloudflare KV (binding PROXY_KV) when present, with an
 *   in-memory fallback for local Node / Render and for KV failures.
 * - Rate limiting is an in-memory per-isolate sliding window (best effort,
 *   resets on cold start and is per edge location). Good enough to stop
 *   runaway scripts without burning free-tier KV writes on every request.
 */

const memoryShares = new Map(); // id -> { value, expiresAt }
const memoryShareOrder = [];

function memorySet(id, value, ttlSec) {
  const now = Date.now();
  memoryShares.set(id, { value, expiresAt: now + ttlSec * 1000 });
  memoryShareOrder.push(id);
  if (memoryShareOrder.length > 1000) {
    const old = memoryShareOrder.splice(0, 400);
    for (const key of old) memoryShares.delete(key);
  }
  if ((memoryShareOrder.length & 63) === 0) {
    for (const [key, entry] of memoryShares) {
      if (entry.expiresAt <= now) memoryShares.delete(key);
    }
  }
}

function memoryGet(id) {
  const hit = memoryShares.get(id);
  if (!hit) return null;
  if (hit.expiresAt <= Date.now()) {
    memoryShares.delete(id);
    return null;
  }
  return hit.value;
}

function kvStore(kv) {
  return {
    kind: 'kv',
    async getShare(id) {
      try {
        let value;
        try {
          value = await kv.get('share:' + id, 'json', { cacheTtl: 300 });
        } catch {
          value = await kv.get('share:' + id, 'json');
        }
        if (value) return value;
      } catch {
        /* fall through to memory */
      }
      return memoryGet(id);
    },
    async putShare(id, value, ttlSec = 60 * 60 * 24 * 30) {
      memorySet(id, value, ttlSec);
      try {
        await kv.put('share:' + id, JSON.stringify(value), { expirationTtl: ttlSec });
        return { persisted: true, store: 'kv' };
      } catch {
        return { persisted: false, store: 'memory' };
      }
    },
  };
}

const memoryStore = {
  kind: 'memory',
  async getShare(id) {
    return memoryGet(id);
  },
  async putShare(id, value, ttlSec = 60 * 60 * 24 * 30) {
    memorySet(id, value, ttlSec);
    return { persisted: false, store: 'memory', ttlSec };
  },
};

export function getStore(env) {
  if (env && env.PROXY_KV && typeof env.PROXY_KV.get === 'function') return kvStore(env.PROXY_KV);
  return memoryStore;
}

/** Reset in-memory state (tests only). */
export function __resetStores() {
  memoryShares.clear();
  memoryShareOrder.length = 0;
  rateBuckets.clear();
  ipFpCache.clear();
}

/* ------------------------------- rate limits ------------------------------ */

const rateBuckets = new Map();
let rateChecks = 0;

function pruneRateBuckets(now) {
  for (const [k, entry] of rateBuckets) {
    if (!entry || entry.resetAt <= now) rateBuckets.delete(k);
  }
  if (rateBuckets.size > 4000) {
    for (const k of rateBuckets.keys()) {
      if (rateBuckets.size <= 2000) break;
      rateBuckets.delete(k);
    }
  }
}

/**
 * Check a quota. Returns { allowed, limit, remaining, retryAfterSec, resetAt }.
 * `key` should already include the caller IP and bucket name.
 */
export function checkRateLimit(key, limit, windowMs) {
  const now = Date.now();
  const windowStart = Math.floor(now / windowMs) * windowMs;
  const fullKey = `${key}:${windowStart}`;
  if ((++rateChecks & 511) === 0) pruneRateBuckets(now);
  let entry = rateBuckets.get(fullKey);
  if (!entry) {
    entry = { count: 0, resetAt: windowStart + windowMs };
    rateBuckets.set(fullKey, entry);
    if (rateBuckets.size > 5000) pruneRateBuckets(now);
  }
  entry.count += 1;
  const resetAt = windowStart + windowMs;
  const allowed = entry.count <= limit;
  return {
    allowed,
    limit,
    remaining: Math.max(0, limit - entry.count),
    retryAfterSec: Math.max(1, Math.ceil((resetAt - now) / 1000)),
    resetAt,
  };
}

/** Client IP from common proxy headers; hashed for privacy in KV/logs. */
export function clientIp(request) {
  const h = request.headers;
  const cf = h.get('cf-connecting-ip');
  if (cf) return cf.trim();
  const xff = h.get('x-forwarded-for');
  if (xff) return xff.split(',')[0].trim();
  const real = h.get('x-real-ip');
  if (real) return real.trim();
  return 'anonymous';
}

const ipFpCache = new Map(); // ip -> { fp, at }
const IP_FP_TTL_MS = 5 * 60 * 1000;
const encoder = new TextEncoder();

/** Short, non-reversible fingerprint for rate-limit keys. */
export async function ipFingerprint(ip) {
  const key = String(ip || '');
  const now = Date.now();
  const hit = ipFpCache.get(key);
  if (hit && now - hit.at < IP_FP_TTL_MS) return hit.fp;
  try {
    const data = encoder.encode('proxy-rl:' + key);
    const digest = await crypto.subtle.digest('SHA-256', data);
    const fp = Array.from(new Uint8Array(digest).slice(0, 8), (b) => b.toString(16).padStart(2, '0')).join('');
    if (ipFpCache.size >= 4096) ipFpCache.delete(ipFpCache.keys().next().value);
    ipFpCache.set(key, { fp, at: now });
    return fp;
  } catch {
    return 'anon';
  }
}

export function newShareId(length = 10) {
  const alphabet = 'abcdefghijkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const bytes = new Uint8Array(length);
  crypto.getRandomValues(bytes);
  let out = '';
  for (let i = 0; i < length; i++) out += alphabet[bytes[i] % alphabet.length];
  return out;
}

export const SHARE_ID_RE = /^[A-Za-z0-9]{6,16}$/;
