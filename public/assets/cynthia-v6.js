/* Cynthia Browser v6 enhancement layer (deferred, cacheable). */
(function () {
  'use strict';
  if (window.__CYNTHIA_V6__) return;
  window.__CYNTHIA_V6__ = true;
  var doc = document;
  var root = doc.documentElement;
  function $(s, c) { try { return (c || doc).querySelector(s); } catch (e) { return null; } }
  function $$(s, c) { try { return Array.prototype.slice.call((c || doc).querySelectorAll(s)); } catch (e) { return []; } }
  function storeGet(k, d) { try { var v = localStorage.getItem(k); return v == null ? d : v; } catch (e) { return d; } }
  function storeSet(k, v) { try { localStorage.setItem(k, String(v)); } catch (e) {} }
  function trim(s) { return String(s == null ? '' : s).trim(); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function reduced() { try { return root.getAttribute('data-motion') === 'reduce' || matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } }

  /* ------------------------------ 19. performance / effects mode ------- */
  function applyPerf() {
    var pref = storeGet('px_perf', 'auto');
    var low = false;
    if (pref === '1') low = true;
    else if (pref === '0') low = false;
    else {
      try {
        var nav = navigator;
        low = !!(nav && ((nav.hardwareConcurrency && nav.hardwareConcurrency <= 2) || (nav.deviceMemory && nav.deviceMemory <= 2) || (nav.connection && nav.connection.saveData)));
      } catch (e) {}
    }
    if (low) root.setAttribute('data-perf', 'low'); else root.removeAttribute('data-perf');
  }
  applyPerf();
  window.addEventListener('cynthia:perf', applyPerf);

  /* ------------------------------ 9/3. visibility pause ---------------- */
  function onVisibility() { root.classList.toggle('v6-hidden', !!doc.hidden); }
  doc.addEventListener('visibilitychange', onVisibility);
  onVisibility();

  /* ------------------------------ 50. Web Vitals RUM + error reporting - */
  (function rum() {
    var sample = { lcp: 0, cls: 0, inp: 0, fcp: 0, ttfb: 0, path: location.pathname };
    var sent = false;
    try {
      var nav = performance.getEntriesByType && performance.getEntriesByType('navigation')[0];
      if (nav) sample.ttfb = Math.max(0, Math.round(nav.responseStart - nav.startTime));
      var fcp = performance.getEntriesByName && performance.getEntriesByName('first-contentful-paint')[0];
      if (fcp) sample.fcp = Math.round(fcp.startTime);
    } catch (e) {}
    try {
      if (window.PerformanceObserver) {
        try {
          new PerformanceObserver(function (list) {
            var entries = list.getEntries();
            var last = entries[entries.length - 1];
            if (last) sample.lcp = Math.round(last.startTime);
          }).observe({ type: 'largest-contentful-paint', buffered: true });
        } catch (e) {}
        try {
          new PerformanceObserver(function (list) {
            list.getEntries().forEach(function (e) { if (e.hadRecentInput) return; sample.cls += e.value || 0; });
          }).observe({ type: 'layout-shift', buffered: true });
        } catch (e) {}
        try {
          new PerformanceObserver(function (list) {
            list.getEntries().forEach(function (e) { if (e.duration > sample.inp) sample.inp = Math.round(e.duration); });
          }).observe({ type: 'event', buffered: true, durationThreshold: 40 });
        } catch (e) {}
      }
    } catch (e) {}
    function flush() {
      if (sent) return; sent = true;
      try {
        var body = JSON.stringify(sample);
        if (navigator.sendBeacon && navigator.sendBeacon('/api/vitals', new Blob([body], { type: 'application/json' }))) return;
        fetch('/api/vitals', { method: 'POST', headers: { 'content-type': 'application/json' }, body: body, keepalive: true }).catch(function () {});
      } catch (e) {}
    }
    window.addEventListener('pagehide', flush);
    doc.addEventListener('visibilitychange', function () { if (doc.hidden) flush(); });
    var errCount = 0;
    function reportError(message, source, line) {
      if (errCount >= 3) return; errCount += 1;
      try {
        fetch('/api/client-error', {
          method: 'POST', headers: { 'content-type': 'application/json' }, keepalive: true,
          body: JSON.stringify({ message: String(message || '').slice(0, 280), source: String(source || '').slice(0, 200), line: line || 0 }),
        }).catch(function () {});
      } catch (e) {}
    }
    window.addEventListener('error', function (e) {
      if (e && e.target && e.target !== window && e.target.tagName) return;
      reportError(e && e.message, e && e.filename, e && e.lineno);
    });
    window.addEventListener('unhandledrejection', function (e) {
      try { reportError((e.reason && e.reason.message) || e.reason, 'unhandledrejection', 0); } catch (err) {}
    });
  })();

  /* ------------------------------ 32. prefetch likely next navigation --- */
  (function prefetch() {
    try {
      var conn = navigator.connection || {};
      if (conn.saveData || /^(slow-2g|2g)$/.test(conn.effectiveType || '')) return;
      var seen = new Set();
      var timer = 0, pending = null;
      function eligible(a) {
        if (!a || a.hasAttribute('data-no-prefetch')) return null;
        var href = a.getAttribute('href') || '';
        if (!href || href.charAt(0) !== '/' || href.charAt(1) === '/') return null;
        if (href.indexOf('/api/') === 0 || href.indexOf('/logout') === 0 || href.indexOf('/download') === 0) return null;
        if (location.pathname.indexOf('/p/') === 0) return null;
        try {
          var u = new URL(href, location.origin);
          if (u.origin !== location.origin || u.pathname === location.pathname) return null;
          return u.href;
        } catch (e) { return null; }
      }
      function run() {
        timer = 0;
        var url = pending; pending = null;
        if (!url || seen.has(url) || seen.size >= 12) return;
        seen.add(url);
        try { fetch(url, { credentials: 'same-origin', priority: 'low', headers: { 'x-cynthia-prefetch': '1' } }).catch(function () {}); } catch (e) {}
      }
      function schedule(ev) {
        var a = ev.target && ev.target.closest ? ev.target.closest('a[href]') : null;
        var url = eligible(a);
        if (!url) return;
        pending = url;
        clearTimeout(timer);
        timer = setTimeout(run, 85);
      }
      doc.addEventListener('pointerover', schedule, { passive: true });
      doc.addEventListener('focusin', schedule, { passive: true });
      doc.addEventListener('pointerout', function () { clearTimeout(timer); pending = null; }, { passive: true });
    } catch (e) {}
  })();

  /* ------------------------------ 37. search pagination / verticals AJAX */
  (function searchAjax() {
    if (location.pathname !== '/search') return;
    var loading = false;
    function syncHeader(url) {
      try {
        var u = new URL(url, location.origin);
        var q = u.searchParams.get('q') || '';
        var eng = u.searchParams.get('engine') || '';
        var vert = u.searchParams.get('vertical') || '';
        $$('#search-form input[name=q], .topbar input[name=q]').forEach(function (i) { i.value = q; });
        $$('#search-form select[name=engine]').forEach(function (s) { if (eng) s.value = eng; });
        if (window.PX && window.PX.setEngine && eng) { try { window.PX.setEngine(eng); } catch (e) {} }
      } catch (e) {}
    }
    function applyPage(url, push) {
      if (loading) return;
      loading = true;
      var cur = $('.results-page');
      if (cur) cur.classList.add('v6-loading');
      fetch(url, { credentials: 'same-origin', headers: { 'x-cynthia-ajax': '1', accept: 'text/html' } })
        .then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.text(); })
        .then(function (html) {
          var parsed = new DOMParser().parseFromString(html, 'text/html');
          var next = parsed.querySelector('.results-page');
          if (!next || !cur) throw new Error('no results');
          var imported = doc.importNode(next, true);
          cur.replaceWith(imported);
          if (parsed.title) doc.title = parsed.title;
          var sc = parsed.querySelector('script');
          if (sc) {
            var m = /window\.__PX_SEARCH_TEXT__\s*=\s*("(?:[^"\\]|\\.)*")/.exec(sc.textContent || '');
            if (m) { try { window.__PX_SEARCH_TEXT__ = JSON.parse(m[1]); } catch (e) {} }
          }
          if (push) history.pushState({ cynthiaSearch: true }, '', url);
          syncHeader(url);
          try { window.scrollTo({ top: 0, behavior: reduced() ? 'auto' : 'smooth' }); } catch (e) {}
          if (typeof window.__PX_SEARCH_INIT__ === 'function') { try { window.__PX_SEARCH_INIT__(); } catch (e) {} }
        })
        .catch(function () { location.href = url; })
        .finally(function () { loading = false; var p = $('.results-page'); if (p) p.classList.remove('v6-loading'); });
    }
    doc.addEventListener('click', function (e) {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      var a = e.target && e.target.closest ? e.target.closest('a[href]') : null;
      if (!a) return;
      var href = a.getAttribute('href') || '';
      if (!href || href.charAt(0) !== '/' || href.charAt(1) === '/') return;
      var u;
      try { u = new URL(href, location.origin); } catch (err) { return; }
      if (u.origin !== location.origin || u.pathname !== '/search' || !u.searchParams.get('q')) return;
      e.preventDefault();
      applyPage(u.href, true);
    });
    window.addEventListener('popstate', function () {
      if (location.pathname === '/search') applyPage(location.href, false);
    });
  })();

  /* ------------------------------ AI browser integration ---------------- */
  if (window.PX && typeof window.PX.aiRequest === 'function') {
    var origAi = window.PX.aiRequest;
    window.PX.aiRequest = function (payload, container, opts) {
      container.__cynthiaAbort = null;
      var p = origAi.apply(this, arguments);
      if (p && typeof p.then === 'function') {
        return p.then(function (d) {
          if (d && (d.mode === 'extractive' || (d.mode && d.mode !== 'ai'))) showBanner('ai-fallback', 'ai', 'Extractive fallback active — Workers AI unavailable, showing a local summary.', '');
          return d;
        });
      }
      return p;
    };
  }

  /* ------------------------------ browser shell enhancements ------------ */
  var browser = $('#browser');
  if (!browser) return;
  var startEl = $('#browser-start');
  var overview = $('#b-overview');
  var overviewGrid = $('#b-overview-grid');
  var view = $('#browser-view');
  var menuPop = $('#b-menu-pop');
  function toast(msg, opts) { try { if (window.PX && window.PX.toast) window.PX.toast(msg, opts); } catch (e) {} }

  function openInBrowser(path) {
    var nt = $('#b-newtab');
    if (nt) nt.click();
    setTimeout(function () {
      var input = $('#b-url');
      var form = $('#b-omnibox');
      if (!input || !form) { location.href = path; return; }
      input.value = path;
      try { form.requestSubmit(); } catch (e) { form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true })); }
    }, 90);
  }
  window.PX = window.PX || {};
  window.PX.openInBrowser = openInBrowser;

  /* 20. hibernate idle tabs — handled in inline kernel; also persist hint */

  /* 46. vertical tab sidebar toggle */
  function applyVertical() {
    var on = storeGet('px_vertical', '0') === '1';
    browser.classList.toggle('vertical-tabs', on);
    return on;
  }
  applyVertical();

  /* 46. tab search in overview */
  if (overview && overviewGrid) {
    var searchInput = doc.createElement('input');
    searchInput.type = 'search';
    searchInput.id = 'b-ov-search';
    searchInput.className = 'b-ov-search';
    searchInput.placeholder = 'Search open tabs…';
    searchInput.setAttribute('aria-label', 'Search open tabs');
    overview.insertBefore(searchInput, overviewGrid);
    var applyTabFilter = function () {
      var q = trim(searchInput.value).toLowerCase();
      $$('.b-ov-card', overviewGrid).forEach(function (card) {
        if (card.classList.contains('b-ov-new')) return;
        var hit = !q || card.textContent.toLowerCase().indexOf(q) >= 0;
        card.hidden = !hit;
      });
    };
    searchInput.addEventListener('input', applyTabFilter);
    try {
      new MutationObserver(function () {
        if (!overview.hidden) applyTabFilter();
      }).observe(overviewGrid, { childList: true });
      new MutationObserver(function () {
        if (!overview.hidden) {
          searchInput.value = '';
          $$('.b-ov-card', overviewGrid).forEach(function (c) { c.hidden = false; });
          setTimeout(function () { try { searchInput.focus(); } catch (e) {} }, 60);
        }
      }).observe(overview, { attributes: true, attributeFilter: ['hidden'] });
    } catch (e) {}
  }

  /* 46. start page customiser */
  var DEFAULT_START = { name: '', bg: 'aurora', density: 'comfortable', clock: false, tiles: true, shortcuts: '', perf: 'auto' };
  var startCfg = {};
  function loadStartCfg() {
    var c = {};
    Object.keys(DEFAULT_START).forEach(function (k) { c[k] = DEFAULT_START[k]; });
    try {
      var raw = storeGet('px_start_v1', '');
      if (raw) {
        var parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object') Object.keys(c).forEach(function (k) { if (parsed[k] !== undefined) c[k] = parsed[k]; });
      }
    } catch (e) {}
    c.perf = storeGet('px_perf', c.perf || 'auto');
    return c;
  }
  var originalTilesHtml = null;
  function ensureStartWidgets() {
    if (!startEl) return {};
    var clock = $('.start-clock', startEl);
    if (!clock) {
      clock = doc.createElement('div');
      clock.className = 'start-clock';
      clock.setAttribute('aria-hidden', 'true');
      clock.innerHTML = '<strong></strong><small></small>';
      startEl.insertBefore(clock, startEl.firstChild);
    }
    return { clock: clock, greet: null };
  }
  function paintClock(clock) {
    if (!clock) return;
    var d = new Date();
    var hh = String(d.getHours()).padStart(2, '0');
    var mm = String(d.getMinutes()).padStart(2, '0');
    var strong = clock.querySelector('strong');
    var small = clock.querySelector('small');
    if (strong) strong.textContent = hh + ':' + mm;
    if (small) {
      try { small.textContent = d.toLocaleDateString(undefined, { weekday: 'long', month: 'short', day: 'numeric' }); }
      catch (e) { small.textContent = d.toDateString(); }
    }
  }
  function tileHref(raw) {
    raw = trim(raw);
    if (!raw) return '/';
    if (raw.charAt(0) === '/' && raw.charAt(1) !== '/') return raw;
    if (/^https?:\/\//i.test(raw)) return '/p/' + raw;
    if (/^[\w-]+(\.[\w-]+)+([\/?#].*)?$/.test(raw)) return '/p/https://' + raw;
    return '/search?q=' + encodeURIComponent(raw);
  }
  function applyStartConfig() {
    if (!browser) return;
    startCfg = loadStartCfg();
    browser.setAttribute('data-start-bg', startCfg.bg || 'aurora');
    browser.setAttribute('data-start-density', startCfg.density || 'comfortable');
    if (startEl) {
      var els = ensureStartWidgets();
      if (els.clock) {
        els.clock.hidden = !startCfg.clock;
        if (startCfg.clock) paintClock(els.clock);
      }
      if (els.greet) {
        var hr = new Date().getHours();
        var part = hr < 5 ? 'Still up' : hr < 12 ? 'Good morning' : hr < 18 ? 'Good afternoon' : 'Good evening';
        els.greet.textContent = part + (startCfg.name ? ', ' + startCfg.name : '') + ' — where to?';
        els.greet.hidden = false;
      }
      var tiles = $('.quick-tiles', startEl);
      if (tiles) {
        if (originalTilesHtml == null) originalTilesHtml = tiles.innerHTML;
        tiles.hidden = !startCfg.tiles;
        var raw = trim(startCfg.shortcuts || '');
        if (raw) {
          tiles.setAttribute('data-v6-custom', '1');
          var rows = raw.split(/\n+/).map(function (line) { return line.split('|'); }).filter(function (parts) { return trim(parts[0]) || trim(parts[1] || ''); }).slice(0, 6);
          tiles.innerHTML = '';
          rows.forEach(function (parts) {
            var label = trim(parts[0]) || trim(parts[1]);
            var target = trim(parts[1] || parts[0]);
            var a = doc.createElement('a');
            a.className = 'qtile';
            a.href = tileHref(target);
            a.setAttribute('data-v6-custom', '1');
            var ic = doc.createElement('span');
            ic.className = 'qtile-ic';
            ic.textContent = (label.charAt(0) || '✦').toUpperCase();
            var t = doc.createElement('span');
            t.className = 'qtile-t';
            var strong = doc.createElement('strong');
            strong.textContent = label;
            var small = doc.createElement('span');
            small.textContent = target.replace(/^https?:\/\//i, '').slice(0, 46);
            t.appendChild(strong); t.appendChild(small);
            var arrow = doc.createElement('span');
            arrow.className = 'qtile-arrow'; arrow.textContent = '→';
            a.appendChild(ic); a.appendChild(t); a.appendChild(arrow);
            tiles.appendChild(a);
          });
        } else if (originalTilesHtml != null && tiles.getAttribute('data-v6-custom') === '1') {
          tiles.innerHTML = originalTilesHtml;
          tiles.removeAttribute('data-v6-custom');
        }
      }
    }
  }
  applyStartConfig();
  setInterval(function () {
    if (!startCfg.clock) return;
    var c = $('#browser-start .start-clock');
    if (c && !c.hidden) paintClock(c);
  }, 20000);

  function closeStartModal() { var m = $('#b-start-modal'); if (m) m.remove(); }
  function openStartModal() {
    if ($('#b-start-modal')) return;
    startCfg = loadStartCfg();
    var wrap = doc.createElement('div');
    wrap.id = 'b-start-modal';
    wrap.className = 'b-overview b-start-modal';
    wrap.setAttribute('role', 'dialog');
    wrap.setAttribute('aria-modal', 'true');
    wrap.setAttribute('aria-label', 'Customize start page');
    wrap.innerHTML =
      '<div class="b-start-card">' +
      '<div class="b-start-head"><div><span class="b-drawer-eyebrow">Personalize</span><h2>Customize start page</h2></div><button type="button" class="b-ov-x" data-start-close aria-label="Close">×</button></div>' +
      '<p class="bs-sub">Wallpaper preset, quick tiles, clock, density and performance — saved locally.</p>' +
      '<div class="bs-row two"><div><label for="bs-name">Greeting name</label><input id="bs-name" type="text" maxlength="28" placeholder="Optional, e.g. James"></div>' +
      '<div><label for="bs-density">Density</label><select id="bs-density"><option value="comfortable">Comfortable</option><option value="compact">Compact</option></select></div></div>' +
      '<div class="bs-row"><label for="bs-bg">Background preset</label><select id="bs-bg"><option value="aurora">Aurora (default)</option><option value="midnight">Midnight</option><option value="sunrise">Sunrise</option><option value="mint">Mint</option><option value="mono">Mono</option></select></div>' +
      '<div class="bs-row"><label>Quick tiles</label><label class="bs-check"><input id="bs-tiles" type="checkbox"> Show built-in quick tiles</label><label class="bs-check"><input id="bs-clock" type="checkbox"> Show clock &amp; date</label></div>' +
      '<div class="bs-row"><label for="bs-shortcuts">Custom shortcuts (one per line: <code>Label | URL</code>)</label><textarea id="bs-shortcuts" maxlength="900" placeholder="Wikipedia | https://en.wikipedia.org&#10;Hacker News | news.ycombinator.com"></textarea></div>' +
      '<div class="bs-row"><label>Performance</label><label class="bs-check"><input id="bs-perf" type="checkbox"> Performance mode — reduce blur, shadows and animation</label></div>' +
      '<p class="bs-sub" style="margin:0">Bangs cheat sheet: <code>!w</code> Wikipedia · <code>!d</code> DuckDuckGo · <code>!br</code> Brave · <code>!b</code> Bing · <code>!wiby</code> Wiby</p>' +
      '<div class="bs-actions"><button type="button" data-start-reset>Reset defaults</button><button type="button" data-start-close>Cancel</button><button type="button" class="primary" data-start-save>Save changes</button></div>' +
      '</div>';
    browser.appendChild(wrap);
    var nameEl = $('#bs-name', wrap), bgEl = $('#bs-bg', wrap), densEl = $('#bs-density', wrap), clockEl = $('#bs-clock', wrap), tilesEl = $('#bs-tiles', wrap), shortcutsEl = $('#bs-shortcuts', wrap), perfEl = $('#bs-perf', wrap);
    nameEl.value = startCfg.name || '';
    bgEl.value = startCfg.bg || 'aurora';
    densEl.value = startCfg.density || 'comfortable';
    clockEl.checked = !!startCfg.clock;
    tilesEl.checked = startCfg.tiles !== false;
    shortcutsEl.value = startCfg.shortcuts || '';
    perfEl.checked = startCfg.perf === '1' || (startCfg.perf !== '0' && root.getAttribute('data-perf') === 'low');
    wrap.addEventListener('click', function (e) {
      if (e.target === wrap || (e.target.closest && e.target.closest('[data-start-close]'))) { closeStartModal(); return; }
      if (!e.target.closest || !e.target.closest('[data-start-save],[data-start-reset]')) return;
      if (e.target.closest('[data-start-reset]')) {
        nameEl.value = ''; bgEl.value = 'aurora'; densEl.value = 'comfortable'; clockEl.checked = false; tilesEl.checked = true; shortcutsEl.value = ''; perfEl.checked = false;
        return;
      }
      var cfg = {
        name: trim(nameEl.value).slice(0, 28),
        bg: bgEl.value,
        density: densEl.value,
        clock: !!clockEl.checked,
        tiles: !!tilesEl.checked,
        shortcuts: trim(shortcutsEl.value),
        perf: perfEl.checked ? '1' : '0',
      };
      storeSet('px_start_v1', JSON.stringify(cfg));
      storeSet('px_perf', cfg.perf);
      applyPerf();
      applyStartConfig();
      closeStartModal();
      toast('Start page updated');
    });
  }

  /* 47. downloads shelf */
  var DL_STORE = 'px_downloads_v1';
  var shelf = null, dlList = null;
  function getDownloads() {
    try { var raw = storeGet(DL_STORE, '[]'); var arr = JSON.parse(raw); return Array.isArray(arr) ? arr : []; } catch (e) { return []; }
  }
  function saveDownloads(arr) { try { storeSet(DL_STORE, JSON.stringify(arr.slice(0, 24))); } catch (e) {} }
  function ensureShelf() {
    if (shelf) return shelf;
    shelf = doc.createElement('div');
    shelf.id = 'b-downloads-shelf';
    shelf.className = 'b-dl-shelf';
    shelf.setAttribute('role', 'dialog');
    shelf.setAttribute('aria-label', 'Downloads');
    shelf.hidden = true;
    shelf.innerHTML = '<div class="b-dl-head"><div><strong>Downloads &amp; saved files</strong><small>Screenshots, PDFs and share cards</small></div><div><button type="button" data-dl-clear>Clear</button><button type="button" data-dl-close aria-label="Close downloads">×</button></div></div><div class="b-dl-list" id="b-dl-list"></div>';
    browser.appendChild(shelf);
    dlList = $('#b-dl-list', shelf);
    shelf.addEventListener('click', function (e) {
      var t = e.target;
      if (!t || !t.closest) return;
      if (t.closest('[data-dl-close]')) { shelf.hidden = true; return; }
      if (t.closest('[data-dl-clear]')) { saveDownloads([]); renderDownloads(); return; }
      var item = t.closest('[data-dl-id]');
      if (!item) return;
      var id = item.getAttribute('data-dl-id');
      var arr = getDownloads();
      var idx = -1; for (var i = 0; i < arr.length; i++) if (arr[i] && arr[i].id === id) { idx = i; break; }
      if (idx < 0) return;
      if (t.closest('[data-dl-remove]')) { arr.splice(idx, 1); saveDownloads(arr); renderDownloads(); return; }
      var entry = arr[idx];
      entry.status = navigator.onLine === false ? 'failed' : 'pending';
      arr[idx] = entry; saveDownloads(arr); renderDownloads();
      if (entry.status === 'pending') {
        openInBrowser(entry.path);
        setTimeout(function () {
          var cur = getDownloads(); for (var j = 0; j < cur.length; j++) if (cur[j] && cur[j].id === id) { cur[j].status = 'ready'; break; }
          saveDownloads(cur); renderDownloads();
        }, 1400);
      }
    });
    return shelf;
  }
  function fmtAgo(ts) {
    var s = Math.max(0, Math.round((Date.now() - (ts || 0)) / 1000));
    if (s < 60) return 'just now';
    if (s < 3600) return Math.floor(s / 60) + 'm ago';
    if (s < 86400) return Math.floor(s / 3600) + 'h ago';
    return Math.floor(s / 86400) + 'd ago';
  }
  function renderDownloads() {
    if (!shelf || !dlList) return;
    var arr = getDownloads();
    if (!arr.length) {
      dlList.innerHTML = '<div class="b-dl-empty">No saved files yet. Use the menu to capture a screenshot, save a PDF or create a share card.</div>';
      return;
    }
    dlList.innerHTML = '';
    arr.forEach(function (it) {
      if (!it) return;
      var row = doc.createElement('div');
      row.className = 'b-dl-item';
      row.setAttribute('data-dl-id', it.id || '');
      var statusTxt = it.status === 'pending' ? 'Preparing…' : it.status === 'failed' ? 'Offline — retry' : 'Ready · ' + fmtAgo(it.at);
      row.innerHTML =
        '<span class="b-dl-ic" aria-hidden="true">' + (it.type === 'pdf' ? '⤓' : it.type === 'share' ? '⇄' : '▣') + '</span>' +
        '<span class="b-dl-tx"><strong>' + esc(it.title || it.type || 'Saved file') + '</strong><small>' + esc(statusTxt) + '</small></span>' +
        '<span class="b-dl-btns"><button type="button" data-dl-open>' + (it.status === 'failed' ? 'Retry' : 'Open') + '</button><button type="button" data-dl-remove aria-label="Remove">×</button></span>';
      dlList.appendChild(row);
    });
  }
  function openDownloads() {
    ensureShelf();
    renderDownloads();
    shelf.hidden = false;
    var arr = getDownloads();
    if (arr.some(function (x) { return x && x.status === 'pending'; })) {
      setTimeout(renderDownloads, 1500);
    }
  }
  function addDownload(type, title, target, path) {
    var arr = getDownloads();
    var item = { id: 'dl' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), type: type, title: title || target || 'Saved file', target: target || '', path: path, at: Date.now(), status: navigator.onLine === false ? 'failed' : 'pending' };
    arr.unshift(item);
    saveDownloads(arr);
    if (shelf && !shelf.hidden) renderDownloads();
    setTimeout(function () {
      var cur = getDownloads();
      for (var i = 0; i < cur.length; i++) if (cur[i] && cur[i].id === item.id) {
        if (cur[i].status === 'pending') cur[i].status = 'ready';
        break;
      }
      saveDownloads(cur);
      if (shelf && !shelf.hidden) renderDownloads();
    }, 1300);
    toast((type === 'pdf' ? 'PDF' : type === 'share' ? 'Share card' : 'Screenshot') + ' added to Downloads', { duration: 1800 });
  }
  window.PX.downloads = { list: getDownloads, open: openDownloads, clear: function () { saveDownloads([]); renderDownloads(); } };

  /* 46/47/49/50 menu augmentation */
  if (menuPop) {
    var augmentMenu = function () {
      if (menuPop.hidden || menuPop.querySelector('[data-v6-aug]')) return;
      var dlCount = getDownloads().length;
      var vertOn = browser.classList.contains('vertical-tabs');
      var perfOn = root.getAttribute('data-perf') === 'low';
      var sec = doc.createElement('div');
      sec.className = 'bmenu-section';
      sec.setAttribute('data-v6-aug', '1');
      function row(act, icon, label, sub, on) {
        return '<button type="button" class="bmi' + (on ? ' on' : '') + '" role="menuitem" data-act="' + act + '" data-v6-act="1"><span class="bmi-ic" aria-hidden="true">' + icon + '</span><span class="bmi-tx"><strong>' + esc(label) + '</strong>' + (sub ? '<small>' + esc(sub) + '</small>' : '') + '</span></button>';
      }
      sec.innerHTML = '<div class="bmenu-label">Workspace</div>' +
        row('downloads', '⤓', 'Downloads shelf', dlCount ? dlCount + ' saved item' + (dlCount === 1 ? '' : 's') : 'Screenshots, PDFs & share cards', !!dlCount) +
        row('customize-start', '✎', 'Customize start page', 'Background, tiles, clock, density', false) +
        row('v6-vertical', '▥', vertOn ? 'Disable vertical tabs' : 'Vertical tab sidebar', 'Dock tabs down the left side', vertOn) +
        row('v6-perf', '⚡', perfOn ? 'Performance mode: on' : 'Performance mode: off', 'Reduce blur, shadows & animation', perfOn);
      menuPop.appendChild(sec);
    };
    try { new MutationObserver(augmentMenu).observe(menuPop, { childList: true }); } catch (e) {}
    menuPop.addEventListener('click', function (e) {
      var b = e.target && e.target.closest ? e.target.closest('[data-act]') : null;
      if (!b) return;
      var act = b.getAttribute('data-act');
      function closePop() { menuPop.hidden = true; var mb = $('#b-menu'); if (mb) mb.setAttribute('aria-expanded', 'false'); }
      if (act === 'downloads') { e.preventDefault(); e.stopPropagation(); closePop(); openDownloads(); return; }
      if (act === 'customize-start') { e.preventDefault(); e.stopPropagation(); closePop(); openStartModal(); return; }
      if (act === 'v6-vertical') {
        e.preventDefault(); e.stopPropagation(); closePop();
        var next = storeGet('px_vertical', '0') === '1' ? '0' : '1';
        storeSet('px_vertical', next);
        applyVertical();
        toast(next === '1' ? 'Vertical tabs on' : 'Vertical tabs off', { duration: 1600 });
        return;
      }
      if (act === 'v6-perf') {
        e.preventDefault(); e.stopPropagation(); closePop();
        var on = root.getAttribute('data-perf') === 'low';
        storeSet('px_perf', on ? '0' : '1');
        applyPerf();
        toast(on ? 'Performance mode off' : 'Performance mode on — effects reduced', { duration: 1800 });
        return;
      }
      if (act === 'screenshot' || act === 'pdf' || act === 'share') {
        // Capture before the kernel menu action opens the generated file in a new tab.
        var input = $('#b-url');
        var target = input ? trim(input.value) : '';
        if (!target || target.indexOf('cynthia://') === 0 || target.charAt(0) !== 'h' && target.indexOf('/') !== 0) return;
        var titleEl = $('.btab.active .btab-title');
        var title = titleEl ? trim(titleEl.textContent) : '';
        if (act === 'screenshot') addDownload('screenshot', title || target, target, '/api/shot?url=' + encodeURIComponent(target));
        else if (act === 'pdf') addDownload('pdf', title || target, target, '/api/pdf?url=' + encodeURIComponent(target) + '&inline=1');
        else if (act === 'share') addDownload('share', title || target, target, '/s/new?url=' + encodeURIComponent(target) + '&title=' + encodeURIComponent(title || target));
      }
    }, true);
  }

  /* 48. fallback / status banner + diagnostics */
  var banner = null, bannerTimer = 0, bannerDismissed = {}, bannerKey = '';
  function ensureBanner() {
    if (typeof banner === 'undefined') banner = null;
    if (banner) return banner;
    var host = (typeof view !== 'undefined' && view) || (typeof browser !== 'undefined' && browser) || document.getElementById('browser-view') || document.getElementById('browser') || document.body || document.documentElement;
    if (!host) return null;
    banner = (typeof doc !== 'undefined' && doc ? doc : document).createElement('div');
    banner.id = 'b-status-banner';
    banner.className = 'b-status-banner';
    banner.setAttribute('role', 'status');
    banner.hidden = true;
    banner.innerHTML = '<span class="bsb-dot" aria-hidden="true"></span><span class="bsb-tx"></span><span class="bsb-act"></span><button type="button" class="bsb-x" aria-label="Dismiss status banner">×</button>';
    host.appendChild(banner);
    banner.querySelector('.bsb-x').addEventListener('click', function () {
      banner.hidden = true;
      if (!bannerDismissed) bannerDismissed = {};
      if (bannerKey) bannerDismissed[bannerKey] = Date.now();
    });
    return banner;
  }
  function showBanner(kind, key, text, actionLabel, actionFn) {
    if (!bannerDismissed) bannerDismissed = {};
    if (typeof bannerKey === 'undefined') bannerKey = '';
    if (bannerKey && bannerKey !== key) bannerKey = '';
    if (key && bannerDismissed[key] && Date.now() - bannerDismissed[key] < 60000) return;
    var el = ensureBanner();
    if (!el) return;
    if (el.getAttribute('data-key') === key && !el.hidden) return;
    bannerKey = key || '';
    el.setAttribute('data-key', bannerKey);
    el.className = 'b-status-banner ' + (kind || '');
    el.querySelector('.bsb-tx').textContent = text;
    var act = el.querySelector('.bsb-act');
    act.innerHTML = '';
    if (actionLabel && typeof actionFn === 'function') {
      var btn = doc.createElement('button');
      btn.type = 'button';
      btn.textContent = actionLabel;
      btn.addEventListener('click', function () { actionFn(); });
      act.appendChild(btn);
    }
    el.hidden = false;
  }
  function hideBannerFor(key) {
    if (banner && !banner.hidden && banner.getAttribute('data-key') === key) banner.hidden = true;
  }
  window.addEventListener('offline', function () { showBanner('warn', 'offline', 'You are offline — cached pages and library items still work.', '', null); });
  window.addEventListener('online', function () { hideBannerFor('offline'); bannerDismissed.offline = 0; });

  function inspectActiveFrame() {
    if (doc.hidden) return;
    var frame = $('.bpane.active iframe');
    if (!frame) return;
    var path = '';
    try { var w = frame.contentWindow; if (!w) return; path = w.location.pathname + w.location.search; } catch (e) { return; }
    if (!path) return;
    var target = path.indexOf('/p/') === 0 ? path.slice(3) : (path.indexOf('/read/') === 0 || path.indexOf('/text/') === 0 ? path.slice(6) : '');
    if (target && /(^|\/\/)web\.archive\.org\//i.test('//' + target.replace(/^https?:\/\//, ''))) {
      var orig = target;
      var m = /^https?:\/\/web\.archive\.org\/web\/[^/]+\/(.+)$/i.exec(target);
      if (m) orig = m[1];
      showBanner('warn', 'archive|' + path, 'Wayback Machine fallback copy — the live site did not answer.', 'Open original', function () {
        openInBrowser('/p/' + (/^https?:\/\//i.test(orig) ? orig : 'https://' + orig));
      });
      return;
    }
    hideBannerFor('archive|' + path);
    if (path.indexOf('/p/') === 0) {
      var isErr = false, detail = '';
      try {
        var d = frame.contentDocument;
        if (d && d.querySelector('.error-page')) {
          isErr = true;
          var det = d.querySelector('.detail');
          detail = det ? trim(det.textContent) : '';
        }
      } catch (e) {}
      if (isErr) {
        showBanner('warn', 'error|' + path, 'This page failed in the proxy' + (detail ? ' — ' + detail.slice(0, 70) : '') + '.', 'Retry', function () {
          var rb = $('#b-reload'); if (rb) rb.click();
        });
        return;
      }
    }
    hideBannerFor('error|' + path);
  }
  if (banner) clearInterval(bannerTimer);
  bannerTimer = setInterval(inspectActiveFrame, 1600);

  /* 34. idle-time work: warm library metadata and clean old downloads */
  function idle(fn) {
    if ('requestIdleCallback' in window) try { requestIdleCallback(fn, { timeout: 2000 }); return; } catch (e) {}
    setTimeout(fn, 300);
  }
  idle(function () {
    try {
      var arr = getDownloads();
      var cutoff = Date.now() - 30 * 24 * 60 * 60 * 1000;
      var kept = arr.filter(function (x) { return x && x.at && x.at > cutoff; });
      if (kept.length !== arr.length) { saveDownloads(kept); if (shelf && !shelf.hidden) renderDownloads(); }
    } catch (e) {}
  });

  /* 21. IndexedDB mirror + hydration + compaction (localStorage remains the fast sync cache) */
  (function idbMirror() {
    if (!('indexedDB' in window)) return;
    var keys = ['px_bookmarks', 'px_history', 'px_sessions_v1', 'px_reading_queue_v1', 'px_browser_closed_v1'];
    var dbp = null;
    function open() {
      if (dbp) return dbp;
      dbp = new Promise(function (resolve, reject) {
        try {
          var req = indexedDB.open('cynthia-browser-v1', 1);
          req.onupgradeneeded = function () { var db = req.result; if (!db.objectStoreNames.contains('kv')) db.createObjectStore('kv'); };
          req.onsuccess = function () { resolve(req.result); };
          req.onerror = function () { reject(req.error); };
        } catch (e) { reject(e); }
      });
      return dbp;
    }
    function put(key, val) {
      open().then(function (db) {
        try { var tx = db.transaction('kv', 'readwrite'); tx.objectStore('kv').put(val, key); } catch (e) {}
      }).catch(function () {});
    }
    function hydrate() {
      open().then(function (db) {
        keys.forEach(function (k) {
          try {
            if (localStorage.getItem(k) == null) {
              var req = db.transaction('kv', 'readonly').objectStore('kv').get(k);
              req.onsuccess = function () { if (req.result != null) { try { localStorage.setItem(k, req.result); } catch (e) {} } };
            }
          } catch (e) {}
        });
      }).catch(function () {});
    }
    var last = {};
    function compact(k, raw) {
      try {
        var arr = JSON.parse(raw);
        if (!Array.isArray(arr)) return raw;
        var cap = k === 'px_history' ? 250 : 100;
        if (arr.length > cap) {
          arr = arr.slice(0, cap);
          var out = JSON.stringify(arr);
          try { localStorage.setItem(k, out); } catch (e) {}
          return out;
        }
      } catch (e) {}
      return raw;
    }
    function sync() {
      keys.forEach(function (k) {
        var v = null;
        try { v = localStorage.getItem(k); } catch (e) {}
        if (v != null) v = compact(k, v);
        if (v !== last[k]) {
          last[k] = v;
          if (v != null) put(k, v);
        }
      });
    }
    hydrate();
    setTimeout(sync, 450);
    setInterval(sync, 1800);
    window.addEventListener('pagehide', sync);
  })();

  /* 30. long-list virtualization helper: chunk reveal + offscreen paint skipping */
  (function chunkLists() {
    function setup(host, chunk) {
      if (!host) return;
      var all = Array.prototype.slice.call(host.children);
      if (all.length <= chunk) { host.classList.remove('v6-long-list'); return; }
      host.classList.add('v6-long-list');
      all.forEach(function (el, i) { if (i >= chunk) el.classList.add('v6-chunk-hidden'); });
      var btn = doc.createElement('button');
      btn.type = 'button';
      btn.className = 'v6-more-btn';
      var shown = chunk;
      btn.textContent = 'Show more (' + (all.length - shown) + ' remaining)';
      btn.addEventListener('click', function () {
        var next = Math.min(all.length, shown + chunk);
        for (var i = shown; i < next; i++) all[i].classList.remove('v6-chunk-hidden');
        shown = next;
        if (shown >= all.length) btn.remove();
        else btn.textContent = 'Show more (' + (all.length - shown) + ' remaining)';
      });
      host.appendChild(btn);
    }
    function watch(host, chunk) {
      if (!host) return;
      var timer = 0;
      setup(host, chunk);
      try {
        new MutationObserver(function () {
          if (timer) return;
          timer = setTimeout(function () {
            timer = 0;
            if (host.querySelector('.v6-more-btn')) return;
            setup(host, chunk);
          }, 80);
        }).observe(host, { childList: true });
      } catch (e) {}
    }
    watch($('#lib-content'), 48);
    watch($('.results'), 30);
  })();
})();
