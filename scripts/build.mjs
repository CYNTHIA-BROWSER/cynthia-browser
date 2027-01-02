#!/usr/bin/env node
/**
 * Cynthia Browser v6 build helper.
 * - Minifies shell CSS with lightningcss (Rust) and JS with esbuild (Go)
 * - Extracts shell CSS/JS, proxy runtime and toolbar into immutable, content-hashed assets
 * - Emits precompressed Brotli (q11) + gzip (q9) sidecars for Render/Node delivery
 * - Writes public/assets/build-manifest.json with hashes, byte sizes and CSP hashes
 * - Reports a lightweight bundle budget check
 * The Worker remains zero-build for runtime HTML; this step is safe to run in CI
 * and before deploy:pages.
 */
import { readFile, writeFile, mkdir, readdir, unlink } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { gzipSync, brotliCompressSync, constants as zlibConstants } from 'node:zlib';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import * as esbuild from 'esbuild';
import { transform as transformCss } from 'lightningcss';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const ASSET_DIR = path.join(ROOT, 'public', 'assets');

function sha256(input) {
  return createHash('sha256').update(input).digest('hex');
}

async function minifyJs(js) {
  const result = await esbuild.transform(js, {
    loader: 'js',
    minify: true,
    legalComments: 'none',
    target: ['es2020'],
    charset: 'utf8',
  });
  return result.code;
}

function minifyCss(css) {
  return transformCss({
    filename: 'cynthia.css',
    code: Buffer.from(css, 'utf8'),
    minify: true,
  }).code.toString('utf8');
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
  let legacyAssets = [];
  try {
    const parsedLegacy = JSON.parse(await readFile(path.join(ASSET_DIR, 'legacy-assets.json'), 'utf8'));
    if (Array.isArray(parsedLegacy)) legacyAssets = parsedLegacy;
  } catch {
    legacyAssets = [];
  }
  const legacyKeep = new Set(legacyAssets);

  // Import the source template constants once so the build has a single source
  // of truth for the shell CSS/JS, proxy runtime and toolbar assets.
  const core = await import(pathToFileURL(path.join(ROOT, 'src', 'core.js')).href);

  const manifest = { ...previous, assets: {}, budgets: {} };
  const specs = [
    {
      key: 'css',
      source: 'cynthia-v6.css',
      minified: 'cynthia-v6.min.css',
      hashed: (digest) => `cynthia-v6.${digest}.css`,
      minify: minifyCss,
      budget: 30 * 1024,
      load: () => readFile(path.join(ASSET_DIR, 'cynthia-v6.css'), 'utf8'),
    },
    {
      key: 'js',
      source: 'cynthia-v6.js',
      minified: 'cynthia-v6.min.js',
      hashed: (digest) => `cynthia-v6.${digest}.js`,
      minify: minifyJs,
      budget: 30 * 1024,
      load: () => readFile(path.join(ASSET_DIR, 'cynthia-v6.js'), 'utf8'),
    },
    {
      key: 'shellCss',
      source: 'src/core.js#BASE_CSS+PREMIUM_CSS',
      minified: 'cynthia-shell.min.css',
      hashed: (digest) => `cynthia-shell.${digest}.css`,
      minify: minifyCss,
      budget: 290 * 1024,
      load: async () => `${core.BASE_CSS}\n${core.PREMIUM_CSS}`,
    },
    {
      key: 'shellJs',
      source: 'src/core.js#APP_JS+IP_CHIP_JS+PREMIUM_JS',
      minified: 'cynthia-shell.min.js',
      hashed: (digest) => `cynthia-shell.${digest}.js`,
      minify: minifyJs,
      budget: 70 * 1024,
      load: async () => `${core.APP_JS}\n${core.IP_CHIP_JS}\n${core.PREMIUM_JS}`,
    },
    {
      key: 'shellBrowserJs',
      source: 'src/core.js#HOME_JS+BROWSER_JS',
      minified: 'cynthia-browser.min.js',
      hashed: (digest) => `cynthia-browser.${digest}.js`,
      minify: minifyJs,
      budget: 560 * 1024,
      load: async () => `${core.HOME_JS}\n${core.BROWSER_JS}`,
    },
    {
      key: 'runtimeJs',
      source: 'src/core.js#RUNTIME_JS',
      minified: 'cynthia-runtime.min.js',
      hashed: (digest) => `cynthia-runtime.${digest}.js`,
      minify: minifyJs,
      budget: 45 * 1024,
      load: async () => core.buildRuntimeScript(),
    },
    {
      key: 'toolbarJs',
      source: 'src/core.js#TOOLBAR_JS',
      minified: 'cynthia-toolbar.min.js',
      hashed: (digest) => `cynthia-toolbar.${digest}.js`,
      minify: minifyJs,
      budget: 35 * 1024,
      load: async () => core.buildToolbarScript(),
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
    const minified = await spec.minify(raw);
    const outName = spec.minified;
    const digest = sha256(minified).slice(0, 10);
    const stamped = spec.hashed(digest);
    await writeFile(path.join(ASSET_DIR, outName), minified, 'utf8');
    await writeFile(path.join(ASSET_DIR, stamped), minified, 'utf8');
    const bytes = Buffer.byteLength(minified, 'utf8');
    let brBytes = bytes;
    let gzipBytes = bytes;
    const compressible = /\.(?:css|js)$/.test(outName);
    if (compressible) {
      const rawBuf = Buffer.from(minified, 'utf8');
      const br = brotliCompressSync(rawBuf, {
        params: { [zlibConstants.BROTLI_PARAM_QUALITY]: 11 },
      });
      const gz = gzipSync(rawBuf, { level: 9 });
      brBytes = br.length;
      gzipBytes = gz.length;
      for (const ext of ['.br', '.gz']) {
        const sidecar = stamped + ext;
        await writeFile(path.join(ASSET_DIR, sidecar), ext === '.br' ? br : gz);
        keep.add(sidecar);
      }
    }
    keep.add(outName);
    keep.add(stamped);
    manifest.assets[spec.key] = {
      source: spec.source,
      minified: outName,
      hashed: stamped,
      sha256: sha256(raw),
      minifiedSha256: sha256(minified),
      bytes,
      brBytes,
      gzipBytes,
      budget: spec.budget,
      withinBudget: bytes <= spec.budget,
      cspHash: `'sha256-${createHash('sha256').update(minified).digest('base64')}'`,
    };
    manifest.budgets[spec.key] = manifest.assets[spec.key].withinBudget;
  }
  manifest.version = '6.0.0';

  // Remove stale content-hashed copies and their precompressed sidecars.
  try {
    for (const name of await readdir(ASSET_DIR)) {
      if (
        /^cynthia-(?:v6|shell|browser|runtime|toolbar)\.[0-9a-f]{8,12}\.(?:css|js)(?:\.(?:br|gz))?$/.test(name) &&
        !keep.has(name) &&
        !legacyKeep.has(name)
      ) {
        await unlink(path.join(ASSET_DIR, name));
      }
    }
  } catch {
    /* ignore cleanup errors */
  }

  const revision = createHash('sha256')
    .update(
      ['css', 'js', 'shellCss', 'shellJs', 'shellBrowserJs', 'runtimeJs', 'toolbarJs']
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
        runtimeJs: manifest.assets.runtimeJs?.hashed || '',
        toolbarJs: manifest.assets.toolbarJs?.hashed || '',
      },
      null,
      2
    )};\n`;
  await writeFile(path.join(ROOT, 'src', 'asset-manifest.js'), assetModule, 'utf8');
  console.log('[build] public/assets/build-manifest.json + src/asset-manifest.js (rev ' + revision + ')');
  for (const [key, a] of Object.entries(manifest.assets)) {
    console.log(
      `[build] ${key}: ${a.minified} (${a.bytes}B raw / ${a.brBytes}B br / ${a.gzipBytes}B gz, budget ${
        a.withinBudget ? 'ok' : 'EXCEEDED'
      }) -> ${a.hashed}`
    );
  }
}

main().catch((err) => {
  console.error('[build] failed:', err);
  process.exit(1);
});
