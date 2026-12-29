#!/usr/bin/env node
/**
 * Cynthia Browser v6 build helper.
 * - Minifies the external enhancement CSS/JS (comments + redundant whitespace)
 * - Extracts the formerly-inline shell CSS/JS into immutable, content-hashed assets
 * - Emits content-hashed copies under public/assets/ for immutable CDN caching
 * - Writes public/assets/build-manifest.json with hashes, byte sizes and CSP hashes
 * - Reports a lightweight bundle budget check
 * The Worker remains zero-build for runtime HTML; this step is safe to run in CI
 * and before deploy:pages.
 */
import { readFile, writeFile, mkdir, readdir, unlink } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const ASSET_DIR = path.join(ROOT, 'public', 'assets');

function minifyCss(css) {
  return css
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/\s+/g, ' ')
    .replace(/\s*([{}:;,>])\s*/g, '$1')
    .replace(/;}/g, '}')
    .trim();
}

function minifyJs(js) {
  return js
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .split(/\r?\n/)
    .map((line) => {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith('//')) return '';
      return trimmed;
    })
    .filter(Boolean)
    .join('\n');
}

function sha256(text) {
  return createHash('sha256').update(text).digest('hex');
}

async function main() {
  await mkdir(ASSET_DIR, { recursive: true });
  const manifestPath = path.join(ASSET_DIR, 'build-manifest.json');
  let previous = {};
  try {
    previous = JSON.parse(await readFile(manifestPath, 'utf8'));
  } catch {
    previous = {};
  }

  // Import the source template constants once so the build has a single source
  // of truth for the shell CSS/JS that used to be inlined into every page.
  const core = await import(pathToFileURL(path.join(ROOT, 'src', 'core.js')).href);

  const manifest = { ...previous, assets: {}, budgets: {} };
  const specs = [
    {
      key: 'css',
      source: 'cynthia-v6.css',
      minified: 'cynthia-v6.min.css',
      hashed: (digest) => `cynthia-v6.${digest}.css`,
      minify: minifyCss,
      budget: 40 * 1024,
      load: () => readFile(path.join(ASSET_DIR, 'cynthia-v6.css'), 'utf8'),
    },
    {
      key: 'js',
      source: 'cynthia-v6.js',
      minified: 'cynthia-v6.min.js',
      hashed: (digest) => `cynthia-v6.${digest}.js`,
      minify: minifyJs,
      budget: 40 * 1024,
      load: () => readFile(path.join(ASSET_DIR, 'cynthia-v6.js'), 'utf8'),
    },
    {
      key: 'shellCss',
      source: 'src/core.js#BASE_CSS+PREMIUM_CSS',
      minified: 'cynthia-shell.min.css',
      hashed: (digest) => `cynthia-shell.${digest}.css`,
      minify: minifyCss,
      budget: 320 * 1024,
      load: async () => `${core.BASE_CSS}\n${core.PREMIUM_CSS}`,
    },
    {
      key: 'shellJs',
      source: 'src/core.js#APP_JS+IP_CHIP_JS+PREMIUM_JS',
      minified: 'cynthia-shell.min.js',
      hashed: (digest) => `cynthia-shell.${digest}.js`,
      minify: minifyJs,
      budget: 90 * 1024,
      load: async () => `${core.APP_JS}\n${core.IP_CHIP_JS}\n${core.PREMIUM_JS}`,
    },
    {
      key: 'shellBrowserJs',
      source: 'src/core.js#HOME_JS+BROWSER_JS',
      minified: 'cynthia-browser.min.js',
      hashed: (digest) => `cynthia-browser.${digest}.js`,
      minify: minifyJs,
      budget: 720 * 1024,
      load: async () => `${core.HOME_JS}\n${core.BROWSER_JS}`,
    },
  ];

  const keep = new Set([
    'cynthia-v6.css',
    'cynthia-v6.js',
    'cynthia-v6.min.css',
    'cynthia-v6.min.js',
    'build-manifest.json',
  ]);

  for (const spec of specs) {
    const raw = await spec.load();
    const minified = spec.minify(raw);
    const outName = spec.minified;
    const digest = sha256(minified).slice(0, 10);
    const stamped = spec.hashed(digest);
    await writeFile(path.join(ASSET_DIR, outName), minified, 'utf8');
    await writeFile(path.join(ASSET_DIR, stamped), minified, 'utf8');
    keep.add(outName);
    keep.add(stamped);
    const bytes = Buffer.byteLength(minified, 'utf8');
    manifest.assets[spec.key] = {
      source: spec.source,
      minified: outName,
      hashed: stamped,
      sha256: sha256(raw),
      minifiedSha256: sha256(minified),
      bytes,
      budget: spec.budget,
      withinBudget: bytes <= spec.budget,
      cspHash: `'sha256-${createHash('sha256').update(minified).digest('base64')}'`,
    };
    manifest.budgets[spec.key] = manifest.assets[spec.key].withinBudget;
  }
  manifest.version = '6.0.0';

  // Remove stale content-hashed copies from previous builds, including the
  // newly externalized shell assets, while keeping the unhashed source files.
  try {
    for (const name of await readdir(ASSET_DIR)) {
      if (/^cynthia-(?:v6|shell|browser)\.[0-9a-f]{8,12}\.(css|js)$/.test(name) && !keep.has(name)) {
        await unlink(path.join(ASSET_DIR, name));
      }
    }
  } catch {
    /* ignore cleanup errors */
  }

  const revision = createHash('sha256')
    .update(
      ['css', 'js', 'shellCss', 'shellJs', 'shellBrowserJs']
        .map((key) => String(manifest.assets[key]?.minifiedSha256 || ''))
        .join('')
    )
    .digest('hex')
    .slice(0, 8);
  manifest.revision = revision;
  manifest.builtAt = previous.revision === revision && previous.builtAt ? previous.builtAt : new Date().toISOString();
  await writeFile(manifestPath, JSON.stringify(manifest, null, 2) + '\n', 'utf8');
  const assetModule =
    '// Generated by scripts/build.mjs — do not edit by hand.\n' +
    `export const ASSET_REV = '${revision}';\n` +
    `export const ASSET_FILES = ${JSON.stringify(
      {
        css: manifest.assets.css?.hashed || 'cynthia-v6.css',
        js: manifest.assets.js?.hashed || 'cynthia-v6.js',
        shellCss: manifest.assets.shellCss?.hashed || '',
        shellJs: manifest.assets.shellJs?.hashed || '',
        shellBrowserJs: manifest.assets.shellBrowserJs?.hashed || '',
      },
      null,
      2
    )};\n`;
  await writeFile(path.join(ROOT, 'src', 'asset-manifest.js'), assetModule, 'utf8');
  console.log('[build] public/assets/build-manifest.json + src/asset-manifest.js (rev ' + revision + ')');
  for (const [key, a] of Object.entries(manifest.assets)) {
    console.log(`[build] ${key}: ${a.minified} (${a.bytes} bytes, budget ${a.withinBudget ? 'ok' : 'EXCEEDED'}) → ${a.hashed}`);
  }
}

main().catch((err) => {
  console.error('[build] failed:', err);
  process.exit(1);
});
