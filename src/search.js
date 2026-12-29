/**
 * Search providers, Bing verticals, and article extraction for reader/peek/PDF.
 * Pure Web-standard APIs: runs on Cloudflare Workers and Node.js.
 */
import {
  decodeHtmlEntities,
  stripTags,
  truncate,
  hostOf,
  escapeHtml,
  escapeAttr,
} from './util.js';
import { isTrackerUrl } from './blocklist.js';

const SEARCH_UA =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';
const SEARCH_TIMEOUT_MS = 15000;
const PEEK_TIMEOUT_MS = 12000;
const MAX_ARTICLE_BYTES = 4 * 1024 * 1024;

export const ENGINES = {
  bing: {
    id: 'bing',
    label: 'Bing',
    blurb: 'Full web index. Most reliable from cloud IPs.',
    fallback: null,
  },
  wiby: {
    id: 'wiby',
    label: 'Wiby',
    blurb: 'Hand-curated indie web. Small, friendly results.',
    fallback: 'bing',
  },
  wikipedia: {
    id: 'wikipedia',
    label: 'Wikipedia',
    blurb: 'Encyclopedia articles only.',
    fallback: 'bing',
  },
  duckduckgo: {
    id: 'duckduckgo',
    label: 'DuckDuckGo',
    blurb: 'Nice when it answers; cloud IPs often get challenged.',
    fallback: 'bing',
  },
  brave: {
    id: 'brave',
    label: 'Brave Search',
    blurb: 'Independent index; may rate-limit cloud IPs.',
    fallback: 'bing',
  },
};

export const VERTICALS = {
  web: { id: 'web', label: 'Web', icon: '🔎' },
  images: { id: 'images', label: 'Images', icon: '🖼️' },
  news: { id: 'news', label: 'News', icon: '📰' },
  videos: { id: 'videos', label: 'Videos', icon: '🎬' },
};

export function getEngine(id) {
  return ENGINES[String(id || '').toLowerCase()] || ENGINES.bing;
}

export function getVertical(id) {
  return VERTICALS[String(id || '').toLowerCase()] || VERTICALS.web;
}

async function fetchTimed(url, init = {}, timeoutMs = SEARCH_TIMEOUT_MS) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...init, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

function errorText(error) {
  if (!error) return 'Unknown error';
  if (error.name === 'AbortError' || error.name === 'TimeoutError') return 'timeout';
  return String(error.message || error).slice(0, 200);
}

async function fetchText(url, { timeoutMs = SEARCH_TIMEOUT_MS, accept = 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8' } = {}) {
  const res = await fetchTimed(
    url,
    {
      headers: {
        'user-agent': SEARCH_UA,
        accept,
        'accept-language': 'en-US,en;q=0.9',
      },
      redirect: 'follow',
    },
    timeoutMs
  );
  const text = await res.text();
  return { res, text };
}

/* -------------------------------------------------------------------------- */
/* Bing web (HTML + RSS fallback)                                             */
/* -------------------------------------------------------------------------- */

function decodeBingUrl(href) {
  const raw = decodeHtmlEntities(href).trim();
  let u;
  try {
    u = new URL(raw);
  } catch {
    return raw;
  }
  const host = u.hostname.toLowerCase();
  if (host === 'bing.com' || host.endsWith('.bing.com')) {
    if (u.pathname.startsWith('/ck/a')) {
      const enc = u.searchParams.get('u');
      if (enc) {
        const s = enc.startsWith('a1') ? enc.slice(2) : enc;
        try {
          const b64 = s.replace(/-/g, '+').replace(/_/g, '/');
          const padded = b64 + '='.repeat((4 - (b64.length % 4)) % 4);
          const bin = atob(padded);
          const bytes = Uint8Array.from(bin, (c) => c.charCodeAt(0));
          const decoded = new TextDecoder().decode(bytes);
          if (/^https?:\/\//i.test(decoded)) return decoded;
        } catch {
          /* fall through */
        }
      }
    }
    return null;
  }
  return /^https?:\/\//i.test(raw) ? raw : null;
}

export function parseBingResults(html) {
  const src = String(html ?? '');
  const starts = [];
  const openRe = /<li\b[^>]*class="[^"]*\bb_algo\b[^"]*"[^>]*>/gi;
  let m;
  while ((m = openRe.exec(src))) starts.push({ start: m.index, contentStart: openRe.lastIndex });

  const out = [];
  const seen = new Set();
  for (let i = 0; i < starts.length; i++) {
    const chunk = src.slice(starts[i].contentStart, i + 1 < starts.length ? starts[i + 1].start : src.length);
    const link = chunk.match(
      /<h2\b[^>]*>[\s\S]*?<a\b[^>]*\bhref\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+))[^>]*>([\s\S]*?)<\/a>/i
    );
    if (!link) continue;
    const href = link[1] ?? link[2] ?? link[3] ?? '';
    const title = stripTags(link[4]);
    const target = decodeBingUrl(href);
    if (!title || !target) continue;
    let url;
    try {
      url = new URL(target).href;
    } catch {
      continue;
    }
    if (seen.has(url)) continue;
    seen.add(url);

    const cleanSnippet = (fragment) =>
      stripTags(fragment.replace(/<a\b[^>]*class="[^"]*b_algoReadMore[^"]*"[^>]*>[\s\S]*?<\/a>/gi, ' '));
    const snip =
      chunk.match(/<p\b[^>]*class="[^"]*(?:b_lineclamp|b_paractl|b_snippet|b_algoSlug)[^"]*"[^>]*>([\s\S]*?)<\/p>/i) ||
      chunk.match(/<p\b[^>]*>([\s\S]*?)<\/p>/i);
    let snippet = '';
    if (snip) snippet = cleanSnippet(snip[1]);
    else {
      const caption = chunk.match(/<div\b[^>]*class="[^"]*b_caption[^"]*"[^>]*>([\s\S]*?)<\/div>/i);
      if (caption) snippet = cleanSnippet(caption[1]);
    }
    out.push({ title, url, snippet });
  }
  return out;
}

function parseBingRss(xml) {
  const out = [];
  const itemRe = /<item>([\s\S]*?)<\/item>/gi;
  let m;
  while ((m = itemRe.exec(String(xml ?? '')))) {
    const item = m[1];
    const pick = (tag) => {
      const r = item.match(new RegExp(`<${tag}>([\\s\\S]*?)<\\/${tag}>`, 'i'));
      return r ? r[1] : '';
    };
    const title = stripTags(pick('title').replace(/^<!\[CDATA\[|\]\]>$/g, ''));
    let url = decodeHtmlEntities(pick('link')).trim();
    if (!/^https?:\/\//i.test(url)) continue;
    const snippet = stripTags(pick('description').replace(/^<!\[CDATA\[|\]\]>$/g, ''));
    if (title) out.push({ title, url, snippet, kind: 'web' });
  }
  return out;
}

const BING_FRESH = { day: 'ez5_1440', week: 'ez5_10080', month: 'ez5_43200', year: 'ez5_525600' };

function bingParams(q, first, format, filters) {
  const params = new URLSearchParams();
  if (format) params.set('format', format);
  params.set('q', q);
  params.set('count', '20');
  params.set('first', String(first));
  params.set('setlang', 'en');
  params.set('cc', (filters && filters.region) || 'us');
  if (!format) params.set('form', 'QBLH');
  if (filters && filters.safe) params.set('adlt', 'strict');
  if (filters && filters.fresh && BING_FRESH[filters.fresh]) params.set('filters', `ex1:"${BING_FRESH[filters.fresh]}"`);
  return params.toString();
}

async function searchBing(q, page, filters = {}) {
  const first = (page - 1) * 10 + 1;
  const url = `https://www.bing.com/search?${bingParams(q, first, '', filters)}`;
  try {
    const { res, text } = await fetchText(url);
    const results = parseBingResults(text);
    if (results.length) return { results, error: null };
    if (/captcha|unusual traffic|automated queries/i.test(text.slice(0, 20000))) {
      return { results: [], error: 'Bing asked for a human check.' };
    }
    // Fallback within Bing: the lighter RSS endpoint.
    const rss = await fetchText(`https://www.bing.com/search?${bingParams(q, first, 'rss', filters)}`, {
      accept: 'application/rss+xml,application/xml;q=0.9,*/*;q=0.8',
    });
    const rssResults = parseBingRss(rss.text);
    if (rssResults.length) return { results: rssResults, error: null };
    return {
      results: [],
      error: res.status !== 200 ? `Bing answered with HTTP ${res.status}.` : 'Bing returned no parsable results for this query.',
    };
  } catch (error) {
    return { results: [], error: 'Bing request failed: ' + errorText(error) };
  }
}

/* -------------------------------------------------------------------------- */
/* Other web engines                                                          */
/* -------------------------------------------------------------------------- */

async function searchWiby(q, page) {
  if (page > 1) return { results: [], error: null };
  try {
    const { res, text } = await fetchText(`https://wiby.me/json/?q=${encodeURIComponent(q)}`, {
      accept: 'application/json,text/plain;q=0.8,*/*;q=0.5',
    });
    let data;
    try {
      data = JSON.parse(text);
    } catch {
      return { results: [], error: 'Wiby returned a non-JSON response (possibly rate-limited).' };
    }
    if (!Array.isArray(data)) return { results: [], error: 'Wiby returned an unexpected payload.' };
    const seen = new Set();
    const results = [];
    for (const item of data) {
      const url = String(item && item.URL ? item.URL : '').trim();
      const title = stripTags(item && item.Title ? item.Title : '');
      if (!/^https?:\/\//i.test(url) || !title || seen.has(url)) continue;
      seen.add(url);
      results.push({ title, url, snippet: stripTags(item.Snippet || ''), kind: 'web', source: 'Wiby' });
    }
    return { results: results.slice(0, 20), error: null };
  } catch (error) {
    return { results: [], error: 'Wiby request failed: ' + errorText(error) };
  }
}

async function searchWikipedia(q, page) {
  const offset = (page - 1) * 10;
  const url =
    'https://en.wikipedia.org/w/api.php?action=query&list=search&format=json&origin=*' +
    `&srsearch=${encodeURIComponent(q)}&srlimit=10&sroffset=${offset}&srprop=snippet%7Cwordcount%7Ctimestamp`;
  try {
    const { text } = await fetchText(url, { accept: 'application/json' });
    let data;
    try {
      data = JSON.parse(text);
    } catch {
      return { results: [], error: 'Wikipedia returned an unexpected response.' };
    }
    const hits = data && data.query && Array.isArray(data.query.search) ? data.query.search : [];
    const results = hits.map((hit) => ({
      title: String(hit.title || ''),
      url: 'https://en.wikipedia.org/wiki/' + encodeURIComponent(String(hit.title || '').replace(/ /g, '_')),
      snippet: stripTags(hit.snippet || ''),
      kind: 'web',
      source: 'Wikipedia',
      meta: hit.wordcount ? `${Number(hit.wordcount).toLocaleString('en-US')} words` : '',
    })).filter((r) => r.title && r.url);
    return { results, error: null };
  } catch (error) {
    return { results: [], error: 'Wikipedia request failed: ' + errorText(error) };
  }
}

function decodeDdgLink(href) {
  const raw = decodeHtmlEntities(href).trim();
  try {
    const u = new URL(raw, 'https://duckduckgo.com');
    const uddg = u.searchParams.get('uddg');
    if (uddg) return uddg;
    if (u.hostname.endsWith('duckduckgo.com') && u.pathname.startsWith('/l/')) return null;
    return u.href;
  } catch {
    return null;
  }
}

function parseDuckDuckGoResults(html) {
  const src = String(html ?? '');
  const out = [];
  const seen = new Set();
  const linkRe = /<a\b[^>]*class="[^"]*result__a[^"]*"[^>]*href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/gi;
  const all = [];
  let m;
  while ((m = linkRe.exec(src))) all.push({ href: m[1], title: stripTags(m[2]), index: m.index, end: linkRe.lastIndex });
  for (let i = 0; i < all.length; i++) {
    const item = all[i];
    const url = decodeDdgLink(item.href);
    if (!url || !/^https?:\/\//i.test(url) || !item.title || seen.has(url)) continue;
    seen.add(url);
    const chunk = src.slice(item.end, i + 1 < all.length ? all[i + 1].index : src.length);
    const snip = chunk.match(/class="[^"]*result__snippet[^"]*"[^>]*>([\s\S]*?)<\/(?:a|div|span)>/i);
    out.push({ title: item.title, url, snippet: snip ? stripTags(snip[1]) : '', kind: 'web', source: 'DuckDuckGo' });
  }
  return out;
}

async function searchDuckDuckGo(q, page) {
  const s = (page - 1) * 20;
  const url = `https://html.duckduckgo.com/html/?q=${encodeURIComponent(q)}&s=${s}`;
  try {
    const { res, text } = await fetchText(url);
    if (/anomaly|bot detection|challenge/i.test(text.slice(0, 4000)) || res.status === 202) {
      return { results: [], error: 'DuckDuckGo served a bot challenge.' };
    }
    const results = parseDuckDuckGoResults(text);
    return { results, error: results.length ? null : 'DuckDuckGo returned no parsable results.' };
  } catch (error) {
    return { results: [], error: 'DuckDuckGo request failed: ' + errorText(error) };
  }
}

function parseBraveResults(html) {
  const src = String(html ?? '');
  const starts = [];
  const openRe = /<div\b[^>]*class="[^"]*\bsnippet\b[^"]*"[^>]*>/gi;
  let m;
  while ((m = openRe.exec(src))) starts.push({ start: m.index, contentStart: openRe.lastIndex });
  const out = [];
  const seen = new Set();
  for (let i = 0; i < starts.length; i++) {
    const chunk = src.slice(starts[i].contentStart, i + 1 < starts.length ? starts[i + 1].start : src.length);
    const link = chunk.match(/<a\b[^>]*href="(https?:\/\/[^"]+)"[^>]*>([\s\S]*?)<\/a>/i);
    if (!link) continue;
    const url = decodeHtmlEntities(link[1]);
    let host = '';
    try {
      host = new URL(url).hostname;
    } catch {
      continue;
    }
    if (/(^|\.)brave\.com$/i.test(host)) continue;
    const titleMatch = chunk.match(/<div\b[^>]*class="[^"]*\btitle\b[^"]*"[^>]*>([\s\S]*?)<\/div>/i);
    const title = stripTags(titleMatch ? titleMatch[1] : link[2]);
    if (!title || seen.has(url)) continue;
    seen.add(url);
    const snip = chunk.match(/<div\b[^>]*class="[^"]*(?:snippet-description|description)[^"]*"[^>]*>([\s\S]*?)<\/div>/i);
    out.push({ title, url, snippet: snip ? stripTags(snip[1]) : '', kind: 'web', source: 'Brave' });
  }
  return out;
}

async function searchBrave(q, page) {
  const offset = (page - 1) * 20;
  const url = `https://search.brave.com/search?q=${encodeURIComponent(q)}&source=web&offset=${offset}`;
  try {
    const { res, text } = await fetchText(url);
    if (res.status === 429 || /captcha|challenge/i.test(text.slice(0, 8000))) {
      return { results: [], error: `Brave rate-limited the proxy (HTTP ${res.status}).` };
    }
    const results = parseBraveResults(text);
    return { results, error: results.length ? null : 'Brave returned no parsable results.' };
  } catch (error) {
    return { results: [], error: 'Brave request failed: ' + errorText(error) };
  }
}

const PROVIDERS = {
  bing: searchBing,
  wiby: searchWiby,
  wikipedia: searchWikipedia,
  duckduckgo: searchDuckDuckGo,
  brave: searchBrave,
};

/**
 * Search the web with the chosen engine. If that engine yields nothing (or is
 * blocked from the proxy's IP), automatically fall back to Bing.
 */
export async function searchWeb(query, page = 1, engineId = 'bing', filters = {}) {
  const q = String(query ?? '').trim();
  const safePage = Math.max(1, Math.min(20, parseInt(page, 10) || 1));
  const engine = getEngine(engineId);
  if (!q) return { query: '', page: 1, engine: engine.id, engineLabel: engine.label, results: [], error: null, fallback: null };
  const fq = filters && filters.type ? `${q} filetype:${filters.type}` : q;

  const primary = await PROVIDERS[engine.id](fq, safePage, filters);
  if (primary.results.length) {
    return { query: q, page: safePage, engine: engine.id, engineLabel: engine.label, results: primary.results, error: null, fallback: null };
  }

  if (engine.fallback && engine.fallback !== engine.id) {
    const secondary = await PROVIDERS[engine.fallback](fq, safePage, filters);
    if (secondary.results.length) {
      return {
        query: q,
        page: safePage,
        engine: engine.fallback,
        engineLabel: getEngine(engine.fallback).label,
        results: secondary.results,
        error: null,
        fallback: {
          from: engine.id,
          fromLabel: engine.label,
          to: engine.fallback,
          toLabel: getEngine(engine.fallback).label,
          reason: primary.error || `${engine.label} returned no results.`,
        },
      };
    }
    return {
      query: q,
      page: safePage,
      engine: engine.id,
      engineLabel: engine.label,
      results: [],
      error: `${engine.label}: ${primary.error || 'no results'}. Fallback ${getEngine(engine.fallback).label}: ${secondary.error || 'no results'}.`,
      fallback: null,
    };
  }

  return {
    query: q,
    page: safePage,
    engine: engine.id,
    engineLabel: engine.label,
    results: [],
    error: primary.error || 'The search provider returned no results.',
    fallback: null,
  };
}

/* -------------------------------------------------------------------------- */
/* Bing verticals: images, news, videos                                       */
/* -------------------------------------------------------------------------- */

function normalizeHttpUrl(value, base) {
  const raw = String(value ?? '').trim();
  if (!raw) return null;
  try {
    const u = new URL(raw, base);
    if (u.protocol !== 'http:' && u.protocol !== 'https:') return null;
    return u.href;
  } catch {
    return null;
  }
}

export function parseBingImages(html) {
  const src = String(html ?? '');
  const out = [];
  const seen = new Set();
  const re = /<a\b[^>]*class="[^"]*\biusc\b[^"]*"[^>]*\bm="([^"]*)"/gi;
  let m;
  while ((m = re.exec(src)) && out.length < 36) {
    let meta;
    try {
      meta = JSON.parse(decodeHtmlEntities(m[1]));
    } catch {
      continue;
    }
    const image = normalizeHttpUrl(meta.murl);
    const thumb = normalizeHttpUrl(meta.turl) || image;
    const page = normalizeHttpUrl(meta.purl) || image;
    if (!image || !thumb || !page || seen.has(image)) continue;
    seen.add(image);
    out.push({
      title: stripTags(meta.t || meta.desc || 'Image result') || 'Image result',
      url: page,
      image,
      thumbnail: thumb,
      snippet: stripTags(meta.desc || ''),
      source: hostOf(page),
      kind: 'image',
    });
  }
  return out;
}

export function parseBingNews(html) {
  const src = String(html ?? '');
  const starts = [];
  const openRe = /<div\b[^>]*class="[^"]*\bnews-card\b[^"]*\bnewsitem\b[^"]*"[^>]*>/gi;
  let m;
  while ((m = openRe.exec(src))) starts.push({ start: m.index, contentStart: openRe.lastIndex });
  const out = [];
  const seen = new Set();
  for (let i = 0; i < starts.length; i++) {
    // Include the opening tag: Bing puts url/data-url/data-title in its attributes.
    const chunk = src.slice(starts[i].start, i + 1 < starts.length ? starts[i + 1].start : src.length);
    const urlMatch = chunk.match(/\bdata-url="([^"]+)"/i) || chunk.match(/\burl="([^"]+)"/i);
    const titleAttr = chunk.match(/\bdata-title="([^"]*)"/i);
    const h2 = chunk.match(/<h2\b[^>]*>([\s\S]*?)<\/h2>/i);
    const title = stripTags(titleAttr ? titleAttr[1] : h2 ? h2[1] : '');
    const url = normalizeHttpUrl(urlMatch ? decodeHtmlEntities(urlMatch[1]) : '');
    if (!url || !title || seen.has(url)) continue;
    seen.add(url);
    const author = chunk.match(/\bdata-author="([^"]*)"/i);
    const snip = chunk.match(/<div\b[^>]*class="[^"]*\bsnippet\b[^"]*"[^>]*>([\s\S]*?)<\/div>/i);
    const img = chunk.match(/\bdata-src-hq="([^"]+)"/i) || chunk.match(/<img\b[^>]*\bsrc="(https?:\/\/[^"]+)"/i);
    const time = chunk.match(/<div\b[^>]*class="[^"]*\bns_sc_tm\b[^"]*"[^>]*>([\s\S]*?)<\/div>/i) || chunk.match(/aria-label="([^"]*(?:ago|hour|day|minute|just now)[^"]*)"/i);
    out.push({
      title,
      url,
      snippet: snip ? stripTags(snip[1]) : '',
      source: stripTags(author ? author[1] : '') || hostOf(url),
      published: time ? stripTags(time[1]) : '',
      image: img ? normalizeHttpUrl(decodeHtmlEntities(img[1]), 'https://www.bing.com') : null,
      kind: 'news',
    });
  }
  return out;
}

export function parseBingVideos(html) {
  const src = String(html ?? '');
  const starts = [];
  const re = /\bmmeta="([^"]*)"/gi;
  let m;
  while ((m = re.exec(src))) starts.push({ start: m.index, attrStart: re.lastIndex, meta: m[1] });
  const out = [];
  const seen = new Set();
  for (let i = 0; i < starts.length && out.length < 24; i++) {
    let meta;
    try {
      meta = JSON.parse(decodeHtmlEntities(starts[i].meta));
    } catch {
      continue;
    }
    const pageUrl = normalizeHttpUrl(meta.pgurl || meta.murl);
    if (!pageUrl || seen.has(pageUrl)) continue;
    seen.add(pageUrl);
    const chunk = src.slice(starts[i].attrStart, i + 1 < starts.length ? starts[i + 1].start : starts[i].attrStart + 8000);
    const labelMatch = chunk.match(/<a\b[^>]*class="[^"]*mc_vtvc_link[^"]*"[^>]*aria-label="([^"]*)"/i);
    const label = labelMatch ? decodeHtmlEntities(labelMatch[1]) : '';
    let title = label.split(/\s+from\s+/i)[0].trim();
    if (!title) {
      const t = chunk.match(/class="[^"]*mc_vtvc_title[^"]*"[^>]*title="([^"]*)"/i);
      if (t) title = decodeHtmlEntities(t[1]);
    }
    if (!title) continue;
    const source = (label.match(/\bfrom\s+([^·]+?)\s+·/i) || [])[1] || '';
    const duration = (label.match(/Duration:\s*([^·]+?)\s*·/i) || [])[1] || (chunk.match(/class="[^"]*mc_bc_rc items[^"]*"[^>]*>([^<]+)</i) || [])[1] || '';
    const views = (label.match(/·\s*([^·]*?\bviews?\b[^·]*?)\s*·/i) || [])[1] || '';
    const uploaded = (label.match(/uploaded on\s+([^·]+?)(?:\s*·|$)/i) || [])[1] || '';
    const author = (label.match(/uploaded by\s+([^·]+?)(?:\s*·|$)/i) || [])[1] || '';
    const thumb = normalizeHttpUrl(meta.turl) || normalizeHttpUrl((chunk.match(/\bdata-src-hq="([^"]+)"/i) || [])[1], 'https://www.bing.com');
    out.push({
      title: stripTags(title),
      url: pageUrl,
      snippet: [source, duration, views, uploaded, author].filter(Boolean).join(' · '),
      source: stripTags(source) || hostOf(pageUrl),
      duration: stripTags(duration),
      published: stripTags(uploaded),
      thumbnail: thumb,
      kind: 'video',
    });
  }
  return out;
}

export async function searchImages(query, page = 1) {
  const q = String(query ?? '').trim();
  const safePage = Math.max(1, Math.min(20, parseInt(page, 10) || 1));
  const first = (safePage - 1) * 35 + 1;
  try {
    const { res, text } = await fetchText(
      `https://www.bing.com/images/search?q=${encodeURIComponent(q)}&form=HDRSC3&first=${first}`
    );
    const results = parseBingImages(text);
    return { results, error: results.length ? null : `Bing Images returned no parsable results${res.status !== 200 ? ` (HTTP ${res.status})` : ''}.` };
  } catch (error) {
    return { results: [], error: 'Bing Images request failed: ' + errorText(error) };
  }
}

export async function searchNews(query, page = 1) {
  const q = String(query ?? '').trim();
  const safePage = Math.max(1, Math.min(20, parseInt(page, 10) || 1));
  const first = (safePage - 1) * 10 + 1;
  try {
    const { res, text } = await fetchText(
      `https://www.bing.com/news/search?q=${encodeURIComponent(q)}&first=${first}&count=20&setlang=en&cc=us`
    );
    const results = parseBingNews(text);
    return { results, error: results.length ? null : `Bing News returned no parsable results${res.status !== 200 ? ` (HTTP ${res.status})` : ''}.` };
  } catch (error) {
    return { results: [], error: 'Bing News request failed: ' + errorText(error) };
  }
}

export async function searchVideos(query, page = 1) {
  const q = String(query ?? '').trim();
  const safePage = Math.max(1, Math.min(20, parseInt(page, 10) || 1));
  const first = (safePage - 1) * 20 + 1;
  try {
    const { res, text } = await fetchText(
      `https://www.bing.com/videos/search?q=${encodeURIComponent(q)}&first=${first}&count=20&setlang=en&cc=us`
    );
    const results = parseBingVideos(text);
    return { results, error: results.length ? null : `Bing Videos returned no parsable results${res.status !== 200 ? ` (HTTP ${res.status})` : ''}.` };
  } catch (error) {
    return { results: [], error: 'Bing Videos request failed: ' + errorText(error) };
  }
}

/* -------------------------------------------------------------------------- */
/* Article extraction (reader mode, peek, AI, PDF)                            */
/* -------------------------------------------------------------------------- */

function metaContent(html, key, value) {
  const re1 = new RegExp(`<meta\\b[^>]*(?:${key})\\s*=\\s*["']${value}["'][^>]*\\bcontent\\s*=\\s*["']([^"']*)["'][^>]*>`, 'i');
  const re2 = new RegExp(`<meta\\b[^>]*\\bcontent\\s*=\\s*["']([^"']*)["'][^>]*(?:${key})\\s*=\\s*["']${value}["'][^>]*>`, 'i');
  const m = html.match(re1) || html.match(re2);
  return m ? decodeHtmlEntities(m[1]).trim() : '';
}

function stripJunkBlocks(html) {
  return String(html ?? '')
    .replace(/<!--[\s\S]*?-->/g, ' ')
    .replace(/<script\b[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style\b[\s\S]*?<\/style>/gi, ' ')
    .replace(/<noscript\b[\s\S]*?<\/noscript>/gi, ' ')
    .replace(/<template\b[\s\S]*?<\/template>/gi, ' ')
    .replace(/<svg\b[\s\S]*?<\/svg>/gi, ' ')
    .replace(/<(nav|header|footer|aside|form|button|select|textarea|dialog|canvas|video|audio|iframe|object|embed)\b[\s\S]*?<\/\1>/gi, ' ');
}

function pickContentRegion(html) {
  const articles = [];
  const artRe = /<article\b[^>]*>([\s\S]*?)<\/article>/gi;
  let m;
  while ((m = artRe.exec(html))) articles.push(m[1]);
  if (articles.length) return articles.sort((a, b) => b.length - a.length)[0];
  const main = html.match(/<main\b[^>]*>([\s\S]*?)<\/main>/i);
  if (main && main[1].length > 300) return main[1];
  const body = html.match(/<body\b[^>]*>([\s\S]*?)<\/body>/i);
  return body ? body[1] : html;
}

function cleanInlineText(html) {
  return stripTags(html).replace(/\u00a0/g, ' ').replace(/\s+/g, ' ').trim();
}

function safeHref(raw, baseUrl) {
  const value = decodeHtmlEntities(raw).trim();
  if (!value) return null;
  if (value.startsWith('#')) return value;
  if (/^mailto:/i.test(value)) return value;
  if (/^(?:javascript|data|vbscript|blob):/i.test(value)) return null;
  try {
    const abs = new URL(value, baseUrl);
    if (abs.protocol !== 'http:' && abs.protocol !== 'https:') return null;
    return '/read/' + abs.href;
  } catch {
    return null;
  }
}

function safeImgSrc(raw, baseUrl) {
  const value = decodeHtmlEntities(raw).trim();
  if (!value || /^data:/i.test(value)) return null;
  try {
    const abs = new URL(value, baseUrl);
    if (abs.protocol !== 'http:' && abs.protocol !== 'https:') return null;
    if (isTrackerUrl(abs)) return null;
    return '/p/' + abs.href;
  } catch {
    return null;
  }
}

function parseAttr(tag, name) {
  const re = new RegExp(`\\b${name}\\s*=\\s*(?:"([^"]*)"|'([^']*)'|([^\\s"'=<>` + '`' + `]+))`, 'i');
  const m = String(tag).match(re);
  return m ? m[1] ?? m[2] ?? m[3] ?? '' : '';
}

/** Very small allow-list sanitizer for inline article markup. */
function sanitizeInline(html, baseUrl) {
  const src = String(html ?? '').replace(/<!--[\s\S]*?-->/g, '');
  let out = '';
  let i = 0;
  while (i < src.length) {
    const lt = src.indexOf('<', i);
    if (lt === -1) {
      out += escapeHtml(decodeHtmlEntities(src.slice(i)));
      break;
    }
    if (lt > i) out += escapeHtml(decodeHtmlEntities(src.slice(i, lt)));
    const gt = src.indexOf('>', lt + 1);
    if (gt === -1) {
      out += escapeHtml(decodeHtmlEntities(src.slice(lt)));
      break;
    }
    const rawTag = src.slice(lt, gt + 1);
    i = gt + 1;
    const tm = rawTag.match(/^<\s*(\/?)\s*([a-zA-Z0-9]+)/);
    if (!tm) continue;
    const closing = tm[1] === '/';
    const name = tm[2].toLowerCase();
    if (name === 'br') {
      if (!closing) out += '<br>';
      continue;
    }
    if (name === 'a') {
      if (closing) {
        out += '</a>';
      } else {
        const href = safeHref(parseAttr(rawTag, 'href'), baseUrl);
        if (href && href.startsWith('/read/')) out += `<a href="${escapeAttr(href)}">`;
        else if (href && (href.startsWith('#') || href.startsWith('mailto:'))) out += `<a href="${escapeAttr(href)}">`;
        else out += '<span>';
      }
      continue;
    }
    if (name === 'img') {
      if (closing) continue;
      const srcAttr = safeImgSrc(parseAttr(rawTag, 'src') || parseAttr(rawTag, 'data-src'), baseUrl);
      if (srcAttr) {
        const alt = decodeHtmlEntities(parseAttr(rawTag, 'alt')).slice(0, 200);
        out += `<img src="${escapeAttr(srcAttr)}" alt="${escapeAttr(alt)}" loading="lazy">`;
      }
      continue;
    }
    if (['strong', 'b', 'em', 'i', 'code', 'sup', 'sub', 'mark', 'u', 's', 'del', 'ins'].includes(name)) {
      out += closing ? `</${name}>` : `<${name}>`;
      continue;
    }
    // All other tags are dropped; their text content is still handled.
  }
  return out.replace(/\s+/g, ' ').replace(/<span>([\s\S]*?)<\/span>/gi, '$1').trim();
}

const BLOCK_RE = /<(h[1-4]|p|li|blockquote|pre|figure)\b[^>]*>([\s\S]*?)<\/\1>/gi;

function buildBlocks(region, baseUrl, title) {
  const blocks = [];
  let totalChars = 0;
  let m;
  BLOCK_RE.lastIndex = 0;
  while ((m = BLOCK_RE.exec(region)) && blocks.length < 80 && totalChars < 24000) {
    const tag = m[1].toLowerCase();
    const inner = m[2];
    if (tag === 'pre') {
      const text = decodeHtmlEntities(inner.replace(/<[^>]*>/g, '')).replace(/\s+$/, '');
      if (text.trim().length < 2) continue;
      blocks.push({ type: 'pre', html: `<pre><code>${escapeHtml(text)}</code></pre>`, text });
      totalChars += text.length;
      continue;
    }
    if (tag === 'figure') {
      const imgTag = inner.match(/<img\b[^>]*>/i);
      const src = imgTag ? safeImgSrc(parseAttr(imgTag[0], 'src') || parseAttr(imgTag[0], 'data-src'), baseUrl) : null;
      const caption = (inner.match(/<figcaption\b[^>]*>([\s\S]*?)<\/figcaption>/i) || [])[1] || '';
      const capText = cleanInlineText(caption);
      if (src) {
        blocks.push({
          type: 'figure',
          html: `<figure><img src="${escapeAttr(src)}" alt="${escapeAttr(capText || 'Article image')}" loading="lazy">${capText ? `<figcaption>${escapeHtml(capText)}</figcaption>` : ''}</figure>`,
          text: capText,
        });
      }
      continue;
    }
    const inline = sanitizeInline(inner, baseUrl);
    const text = cleanInlineText(inline);
    if (tag === 'li') {
      if (text.length < 2) continue;
      blocks.push({ type: 'li', html: `<ul><li>${inline}</li></ul>`, text });
      totalChars += text.length;
      continue;
    }
    if (tag === 'blockquote') {
      if (text.length < 8) continue;
      blocks.push({ type: 'quote', html: `<blockquote><p>${inline}</p></blockquote>`, text });
      totalChars += text.length;
      continue;
    }
    if (tag === 'p') {
      if (text.length < 2) continue;
      // skip obvious boilerplate / cookie notices
      if (/^(accept (all )?cookies|we use cookies|subscribe to our newsletter|cookie settings)/i.test(text) && text.length < 140) continue;
      const hasImg = /<img\b/i.test(inline);
      if (text.length < 30 && !hasImg) continue;
      blocks.push({ type: 'p', html: `<p>${inline}</p>`, text });
      totalChars += text.length;
      continue;
    }
    // headings
    if (text.length < 1) continue;
    if (text.toLowerCase() === String(title || '').trim().toLowerCase() && blocks.length === 0) continue;
    if (tag === 'h1' || tag === 'h2') blocks.push({ type: 'h2', html: `<h2>${inline}</h2>`, text });
    else blocks.push({ type: 'h3', html: `<h3>${inline}</h3>`, text });
    totalChars += text.length;
  }
  return blocks;
}

/**
 * Extract a readable article from raw HTML.
 * Returns { title, siteName, description, image, contentHtml, text, wordCount, readingTime, url }.
 */
export function extractArticle(html, targetUrl) {
  const src = String(html ?? '');
  const rawTitle = (src.match(/<title\b[^>]*>([\s\S]*?)<\/title>/i) || [])[1] || '';
  const ogTitle = metaContent(src, 'property', 'og:title') || metaContent(src, 'name', 'twitter:title');
  const title = truncate(stripTags(ogTitle || rawTitle) || hostOf(targetUrl) || 'Untitled', 200);
  const siteName = metaContent(src, 'property', 'og:site_name') || hostOf(targetUrl);
  const description = truncate(
    metaContent(src, 'name', 'description') || metaContent(src, 'property', 'og:description') || metaContent(src, 'name', 'twitter:description'),
    400
  );
  const imageRaw = metaContent(src, 'property', 'og:image') || metaContent(src, 'name', 'twitter:image');
  let image = null;
  if (imageRaw) {
    try {
      const abs = new URL(decodeHtmlEntities(imageRaw), targetUrl);
      if (abs.protocol === 'http:' || abs.protocol === 'https:') image = '/p/' + abs.href;
    } catch {
      /* ignore */
    }
  }

  const region = pickContentRegion(stripJunkBlocks(src));
  let blocks = buildBlocks(region, targetUrl, title);
  if (blocks.length < 2) {
    // Fallback: try paragraphs from the whole (de-junked) document.
    const whole = stripJunkBlocks(src);
    const more = buildBlocks(whole, targetUrl, title);
    if (more.length > blocks.length) blocks = more;
  }

  let contentHtml = blocks.map((b) => b.html).join('\n');
  let text = blocks.map((b) => b.text).filter(Boolean).join('\n\n');
  if (!text) {
    text = [description, stripTags(region).slice(0, 3000)].filter(Boolean).join('\n\n');
    contentHtml = `<p>${escapeHtml(text || 'This page did not expose any readable article text. Try opening it through the proxy instead.')}</p>`;
  }
  const words = text.split(/\s+/).filter(Boolean).length;
  return {
    url: targetUrl,
    title,
    siteName,
    description,
    image,
    contentHtml,
    text,
    excerpt: blocks.length ? blocks.slice(0, 3).map((b) => b.text).filter(Boolean).join(' ').slice(0, 600) : description,
    wordCount: words,
    readingTime: Math.max(1, Math.round(words / 220)),
    blocks: blocks.map((b) => ({ type: b.type, text: b.text })),
  };
}

/** Fetch a URL server-side and extract a title/snippet/article preview for the Peek drawer. */
export async function peekPage(targetUrl) {
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), PEEK_TIMEOUT_MS);
    let res;
    try {
      res = await fetch(targetUrl, {
        redirect: 'follow',
        headers: {
          'user-agent': SEARCH_UA,
          accept: 'text/html,application/xhtml+xml;q=0.9,*/*;q=0.5',
          'accept-language': 'en-US,en;q=0.9',
        },
        signal: controller.signal,
      });
    } finally {
      clearTimeout(timer);
    }
    const contentType = res.headers.get('content-type') || '';
    if (!res.ok) {
      return { ok: false, error: `The site answered with HTTP ${res.status}.`, status: res.status };
    }
    if (!/html|xml/i.test(contentType)) {
      return {
        ok: true,
        preview: {
          url: res.url || targetUrl,
          finalUrl: res.url || targetUrl,
          title: hostOf(targetUrl) || 'Linked resource',
          siteName: hostOf(targetUrl),
          description: `This link is a ${contentType.split(';')[0] || 'file'}, so there is no article text to preview.`,
          excerpt: '',
          image: null,
          readingTime: 0,
          wordCount: 0,
          contentType,
        },
      };
    }
    const buf = await res.arrayBuffer();
    const html = new TextDecoder().decode(buf.slice(0, MAX_ARTICLE_BYTES));
    const article = extractArticle(html, res.url || targetUrl);
    return {
      ok: true,
      preview: {
        url: targetUrl,
        finalUrl: res.url || targetUrl,
        title: article.title,
        siteName: article.siteName,
        description: article.description,
        excerpt: article.excerpt,
        image: article.image,
        readingTime: article.readingTime,
        wordCount: article.wordCount,
        contentType,
      },
    };
  } catch (error) {
    return { ok: false, error: errorText(error) === 'timeout' ? 'The site took too long to respond.' : 'Preview failed: ' + errorText(error), status: 502 };
  }
}

/** Exposed for tests. */
export const __searchTest__ = {
  parseBingRss,
  parseDuckDuckGoResults,
  parseBraveResults,
  parseBingImages,
  parseBingNews,
  parseBingVideos,
  sanitizeInline,
  pickContentRegion,
  buildBlocks,
};
