/**
 * Visual page screenshots.
 * Cloudflare Browser Rendering returned HTTP 429 "Rate limit exceeded" on the
 * free account used for this deploy, so screenshots go through thum.io's free
 * image API instead (the same workhorse used by many link-preview tools).
 * PDF export does NOT depend on this: see src/pdf.js for the local writer.
 */

const SHOT_TIMEOUT_MS = 45000;
const MAX_SHOT_BYTES = 8 * 1024 * 1024;

function clamp(n, min, max, fallback) {
  const v = parseInt(n, 10);
  if (!Number.isFinite(v)) return fallback;
  return Math.max(min, Math.min(max, v));
}

export function screenshotSourceUrl(targetUrl, { width = 1280, height = 820, full = false } = {}) {
  const w = clamp(width, 320, 1920, 1280);
  const h = clamp(height, 240, 1600, 820);
  if (full) return `https://image.thum.io/get/fullpage/width/${w}/${targetUrl}`;
  return `https://image.thum.io/get/width/${w}/crop/${h}/${targetUrl}`;
}

/**
 * Fetch a PNG/JPEG screenshot of targetUrl.
 * Returns { ok: true, bytes, contentType, provider } or { ok: false, error, status }.
 */
export async function fetchScreenshot(targetUrl, options = {}) {
  const url = screenshotSourceUrl(targetUrl, options);
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), SHOT_TIMEOUT_MS);
  try {
    let res;
    try {
      res = await fetch(url, {
        redirect: 'follow',
        headers: {
          accept: 'image/png,image/jpeg,image/webp,image/*;q=0.8',
          'user-agent': 'Mozilla/5.0 (compatible; CynthiaProxy/3.2; screenshot service)',
        },
        signal: controller.signal,
      });
    } finally {
      clearTimeout(timer);
    }
    if (!res.ok) {
      return { ok: false, status: res.status, error: `Screenshot provider answered with HTTP ${res.status}.` };
    }
    const contentType = (res.headers.get('content-type') || '').split(';')[0].trim().toLowerCase();
    if (!contentType.startsWith('image/')) {
      return { ok: false, status: 502, error: 'Screenshot provider did not return an image.' };
    }
    const buf = await res.arrayBuffer();
    if (!buf.byteLength) return { ok: false, status: 502, error: 'Screenshot provider returned an empty image.' };
    if (buf.byteLength > MAX_SHOT_BYTES) return { ok: false, status: 502, error: 'Screenshot is too large.' };
    return { ok: true, bytes: new Uint8Array(buf), contentType, provider: 'thum.io' };
  } catch (error) {
    const message = error && error.name === 'AbortError' ? 'the screenshot provider timed out' : String(error && error.message ? error.message : error).slice(0, 160);
    return { ok: false, status: 502, error: `Screenshot failed: ${message}.` };
  }
}
