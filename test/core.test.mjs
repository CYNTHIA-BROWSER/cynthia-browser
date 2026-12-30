import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  handleRequest,
  isUrlLike,
  normalizeUrlInput,
  isBlockedTarget,
  decodeHtmlEntities,
  rewriteCss,
  rewriteHtml,
  parseBingResults,
  cookiePrefixFor,
  egressLocationForHost,
} from '../src/core.js';
import { parseBingImages, parseBingNews, parseBingVideos } from '../src/search.js';
import { __resetStores } from '../src/store.js';

test('isUrlLike distinguishes searches from addresses', () => {
  assert.equal(isUrlLike('cloudflare workers'), false);
  assert.equal(isUrlLike('node.js'), false);
  assert.equal(isUrlLike('example.com'), true);
  assert.equal(isUrlLike('https://example.com/a?b=1'), true);
  assert.equal(isUrlLike('www.example.com'), true);
  assert.equal(isUrlLike('example.com/docs'), true);
  assert.equal(isUrlLike('localhost:3000'), true);
});

test('normalizeUrlInput adds https and rejects other schemes', () => {
  assert.equal(normalizeUrlInput('example.com'), 'https://example.com/');
  assert.equal(normalizeUrlInput('http://example.com/x?y=1'), 'http://example.com/x?y=1');
  assert.equal(normalizeUrlInput('javascript:alert(1)'), null);
  assert.equal(normalizeUrlInput(''), null);
});

test('Render hostnames map to their real egress region', () => {
  for (const slug of ['oregon', 'losangeles', 'seattle', 'sandiego']) {
    assert.equal(egressLocationForHost(`cynthia-proxy-${slug}.onrender.com`).id, 'oregon', slug);
  }
  for (const slug of ['ohio', 'chicago', 'toronto', 'dallas']) {
    assert.equal(egressLocationForHost(`cynthia-proxy-${slug}.onrender.com`).id, 'ohio', slug);
  }
  for (const slug of ['virginia', 'newyork', 'miami', 'saopaulo']) {
    assert.equal(egressLocationForHost(`cynthia-proxy-${slug}.onrender.com`).id, 'virginia', slug);
  }
  for (const slug of ['frankfurt', 'london', 'amsterdam', 'paris']) {
    assert.equal(egressLocationForHost(`cynthia-proxy-${slug}.onrender.com`).id, 'frankfurt', slug);
  }
  for (const slug of ['singapore', 'tokyo', 'sydney', 'seoul']) {
    assert.equal(egressLocationForHost(`cynthia-proxy-${slug}.onrender.com`).id, 'singapore', slug);
  }
  assert.equal(egressLocationForHost('cynthia-proxy-losangeles.onrender.com').label, 'Boardman, Oregon, US');
  assert.equal(egressLocationForHost('cynthia-proxy-london.onrender.com').label, 'Frankfurt, Germany');
  assert.equal(egressLocationForHost('cynthia-browser.crookshanksgamingyt.workers.dev').id, 'cloudflare');
});

test('api/egress and whoami report the real region for each route', async () => {
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async (url) => {
    if (String(url).startsWith('https://ifconfig.me/')) {
      return new Response('74.220.48.219', { status: 200, headers: { 'content-type': 'text/plain' } });
    }
    throw new TypeError('unexpected fetch: ' + url);
  };
  try {
    const oregon = await handleRequest(
      new Request('https://cynthia-proxy-losangeles.onrender.com/api/egress'),
      { runtime: 'Render' }
    );
    const oregonData = await oregon.json();
    assert.equal(oregonData.ip, '74.220.48.219');
    assert.equal(oregonData.locationId, 'oregon');
    assert.equal(oregonData.location, 'Boardman, Oregon, US');

    const frankfurt = await handleRequest(
      new Request('https://cynthia-proxy-london.onrender.com/api/egress'),
      { runtime: 'Render' }
    );
    const frankfurtData = await frankfurt.json();
    assert.equal(frankfurtData.locationId, 'frankfurt');
    assert.equal(frankfurtData.location, 'Frankfurt, Germany');

    const who = await handleRequest(
      new Request('https://cynthia-proxy-london.onrender.com/whoami'),
      { runtime: 'Render' }
    );
    const whoHtml = await who.text();
    assert.match(whoHtml, /Frankfurt, Germany/);
    assert.match(whoHtml, /74\.220\.48\.219/);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test('YouTube watch, shorts, embed and youtu.be links use the proxied player', async () => {
  const originalFetch = globalThis.fetch;
  const streamUrl = 'https://rr1---sn-test.googlevideo.com/videoplayback?expire=1&ip=203.0.113.1&itag=18';
  const apiBody = {
    playabilityStatus: { status: 'OK' },
    videoDetails: {
      title: 'Test Video',
      author: 'Tester',
      lengthSeconds: '125',
      viewCount: '42',
      shortDescription: 'A test clip',
      thumbnail: { thumbnails: [{ url: 'https://i.ytimg.com/vi/dQw4w9WgXcQ/hqdefault.jpg', width: 480, height: 360 }] },
    },
    streamingData: {
      formats: [{ itag: 18, mimeType: 'video/mp4; codecs="avc1.42001E, mp4a.40.2"', bitrate: 444226, url: streamUrl }],
    },
  };
  let apiCalls = 0;
  globalThis.fetch = async (url, init = {}) => {
    if (String(url).startsWith('https://www.youtube.com/youtubei/v1/player') && init.method === 'POST') {
      apiCalls += 1;
      const body = JSON.parse(init.body);
      assert.equal(body.videoId, 'dQw4w9WgXcQ');
      assert.equal(body.context.client.clientName, 'ANDROID_VR');
      return new Response(JSON.stringify(apiBody), { status: 200, headers: { 'content-type': 'application/json' } });
    }
    throw new TypeError('unexpected fetch: ' + url);
  };
  try {
    const res = await handleRequest(
      new Request('https://proxy.example/p/https://www.youtube.com/watch?v=dQw4w9WgXcQ&t=1m5s', {
        headers: { accept: 'text/html', 'user-agent': 'TestBrowser' },
      }),
      { runtime: 'Test' }
    );
    assert.equal(res.status, 200);
    assert.equal(res.headers.get('x-cynthia-shell'), 'youtube-player');
    const html = await res.text();
    assert.match(html, /Test Video - YouTube/);
    assert.match(html, /Tester/);
    assert.match(html, /42 views/);
    assert.match(html, /yt-video/);
    assert.match(html, /var start=65/);
    assert.match(html, /\/p\/https:\/\/rr1---sn-test\.googlevideo\.com\/videoplayback/);
    assert.match(html, /data-proxy="runtime"/);

    for (const url of [
      'https://proxy.example/p/https://youtu.be/dQw4w9WgXcQ',
      'https://proxy.example/p/https://www.youtube.com/shorts/dQw4w9WgXcQ',
      'https://proxy.example/p/https://www.youtube.com/embed/dQw4w9WgXcQ',
      'https://proxy.example/p/https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ',
    ]) {
      const r = await handleRequest(new Request(url, { headers: { accept: 'text/html' } }), { runtime: 'Test' });
      assert.equal(r.status, 200, url);
      assert.equal(r.headers.get('x-cynthia-shell'), 'youtube-player', url);
      const body = await r.text();
      assert.match(body, /value="?Test Video|Test Video - YouTube/, url);
      if (url.includes('/embed/')) assert.match(body, /class="embed"/, url);
    }
    assert.equal(apiCalls, 5);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test('YouTube player falls back to a relay route when the current egress is blocked', async () => {
  const originalFetch = globalThis.fetch;
  const streamUrl = 'https://rr2---sn-relay.googlevideo.com/videoplayback?expire=1&ip=203.0.113.2&itag=18';
  const apiBody = {
    playabilityStatus: { status: 'OK' },
    videoDetails: { title: 'Blocked Route Video', author: 'Relay', lengthSeconds: '60', viewCount: '7' },
    streamingData: {
      formats: [{ itag: 18, mimeType: 'video/mp4; codecs="avc1.42001E, mp4a.40.2"', bitrate: 444226, url: streamUrl }],
    },
  };
  globalThis.fetch = async (url, init = {}) => {
    const u = String(url);
    if (u.startsWith('https://www.youtube.com/youtubei/v1/player')) {
      return new Response('<html>blocked</html>', { status: 403, headers: { 'content-type': 'text/html' } });
    }
    if (u.startsWith('https://cynthia-proxy-oregon.onrender.com/p/https://www.youtube.com/youtubei/v1/player')) {
      return new Response(JSON.stringify(apiBody), { status: 200, headers: { 'content-type': 'application/json' } });
    }
    throw new TypeError('unexpected fetch: ' + url);
  };
  try {
    const res = await handleRequest(
      new Request('https://cynthia-proxy-frankfurt.onrender.com/p/https://www.youtube.com/watch?v=dQw4w9WgXcQ', {
        headers: { accept: 'text/html', 'sec-fetch-dest': 'iframe' },
      }),
      { runtime: 'Render' }
    );
    assert.equal(res.status, 200);
    assert.equal(res.headers.get('x-cynthia-shell'), 'youtube-player-relay');
    const csp = res.headers.get('content-security-policy') || '';
    assert.match(csp, /media-src 'self' data: blob: https:\/\/cynthia-proxy-oregon\.onrender\.com;/);
    assert.match(csp, /img-src 'self' data: blob: https:\/\/cynthia-proxy-oregon\.onrender\.com;/);
    const html = await res.text();
    assert.match(html, /Blocked Route Video/);
    assert.match(html, /https:\/\/cynthia-proxy-oregon\.onrender\.com\/p\/https:\/\/rr2---sn-relay\.googlevideo\.com\/videoplayback/);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test('YouTube player uses the direct embed fallback when cloud extraction is bot-checked', async () => {
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async (url, init = {}) => {
    const u = String(url);
    if (u.startsWith('https://www.youtube.com/youtubei/v1/player') && init.method === 'POST') {
      return new Response(JSON.stringify({
        playabilityStatus: { status: 'LOGIN_REQUIRED', reason: 'Sign in to confirm you’re not a bot' },
      }), { status: 200, headers: { 'content-type': 'application/json' } });
    }
    if (u.startsWith('https://www.youtube.com/oembed?')) {
      return new Response(JSON.stringify({ title: 'Bot Checked Video', author_name: 'Channel X' }), {
        status: 200,
        headers: { 'content-type': 'application/json' },
      });
    }
    throw new TypeError('unexpected fetch: ' + url);
  };
  try {
    const res = await handleRequest(
      new Request('https://proxy.example/p/https://www.youtube.com/watch?v=dQw4w9WgXcQ&t=30', {
        headers: { accept: 'text/html', 'user-agent': 'TestBrowser' },
      }),
      { runtime: 'Test' }
    );
    assert.equal(res.status, 200);
    assert.equal(res.headers.get('x-cynthia-shell'), 'youtube-player-embed');
    assert.match(res.headers.get('content-security-policy') || '', /frame-src 'self' blob: data: https:\/\/www\.youtube\.com https:\/\/www\.youtube-nocookie\.com;/);
    assert.equal(res.headers.get('referrer-policy'), 'strict-origin-when-cross-origin');
    const html = await res.text();
    assert.match(html, /Bot Checked Video - YouTube/);
    assert.match(html, /Channel X/);
    assert.match(html, /id="yt-embed"/);
    assert.match(html, /https:\/\/www\.youtube\.com\/embed\/dQw4w9WgXcQ\?rel=0\\u0026playsinline=1\\u0026start=30/);
    assert.doesNotMatch(html, /id="yt-video"/);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test('YouTube video pages still render an embed fallback when metadata requests fail', async () => {
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async () => {
    throw new TypeError('network unavailable');
  };
  try {
    const res = await handleRequest(
      new Request('https://proxy.example/p/https://youtu.be/M7lc1UVf-VE', {
        headers: { accept: 'text/html' },
      }),
      { runtime: 'Test' }
    );
    assert.equal(res.status, 200);
    assert.equal(res.headers.get('x-cynthia-shell'), 'youtube-player-embed');
    const html = await res.text();
    assert.match(html, /YouTube video M7lc1UVf-VE - YouTube/);
    assert.match(html, /id="yt-embed"/);
    assert.match(html, /youtube\.com\/embed\/M7lc1UVf-VE/);
    assert.doesNotMatch(html, /Length 0:00/);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test('YouTube comments load through the proxy API with escaping, replies and paging', async () => {
  const originalFetch = globalThis.fetch;
  const json = (data) => new Response(JSON.stringify(data), { status: 200, headers: { 'content-type': 'application/json' } });
  const nextCalls = [];
  globalThis.fetch = async (url, init = {}) => {
    const u = String(url);
    if (u.startsWith('https://www.youtube.com/youtubei/v1/next') && init.method === 'POST') {
      const body = JSON.parse(init.body);
      nextCalls.push(body);
      assert.equal(body.context.client.clientName, 'WEB');
      if (body.videoId === 'dQw4w9WgXcQ' && !body.continuation) {
        return json({
          engagementPanels: [{
            engagementPanelSectionListRenderer: {
              panelIdentifier: 'engagement-panel-comments-section',
              header: { engagementPanelTitleHeaderRenderer: { contextualInfo: { runs: [{ text: '2.4M' }] } } },
              content: { sectionListRenderer: { contents: [{ itemSectionRenderer: { contents: [{ continuationItemRenderer: { continuationEndpoint: { continuationCommand: { token: 'INITIAL_TOKEN' } } } }] } }] } },
            },
          }],
        });
      }
      if (body.continuation === 'INITIAL_TOKEN') {
        return json({
          onResponseReceivedEndpoints: [{
            reloadContinuationItemsCommand: {
              continuationItems: [
                { commentsHeaderRenderer: { countText: { runs: [{ text: '42 Comments' }] } } },
                {
                  commentThreadRenderer: {
                    commentViewModel: { commentViewModel: { commentKey: 'KEY1', commentId: 'c1' } },
                    replies: {
                      commentRepliesRenderer: {
                        contents: [{ continuationItemRenderer: { continuationEndpoint: { continuationCommand: { token: 'REPLY_TOKEN' } } } }],
                        viewReplies: { buttonRenderer: { text: { runs: [{ text: '2 replies' }] } } },
                      },
                    },
                  },
                },
                { continuationItemRenderer: { button: { buttonRenderer: { command: { continuationCommand: { token: 'MORE_TOKEN' } } } } } },
              ],
            },
          }],
          frameworkUpdates: {
            entityBatchUpdate: {
              mutations: [{
                payload: {
                  commentEntityPayload: {
                    key: 'KEY1',
                    properties: { content: { content: 'Hello <script>alert(1)</script> & "quoted"' }, publishedTime: '2 days ago', commentId: 'c1', replyLevel: 0 },
                    author: { displayName: '@alice', avatarThumbnailUrl: 'https://yt3.ggpht.com/a.jpg', isCreator: true, isVerified: true },
                    toolbar: { likeCountLiked: '113K', replyCount: '2' },
                  },
                },
              }],
            },
          },
        });
      }
      if (body.continuation === 'REPLY_TOKEN') {
        return json({
          onResponseReceivedEndpoints: [{
            appendContinuationItemsAction: {
              continuationItems: [
                { commentViewModel: { commentViewModel: { commentKey: 'RKEY', commentId: 'r1' } } },
                { continuationItemRenderer: { button: { buttonRenderer: { command: { continuationCommand: { token: 'MORE_REPLIES' } } } } } },
              ],
            },
          }],
          frameworkUpdates: {
            entityBatchUpdate: {
              mutations: [{
                payload: {
                  commentEntityPayload: {
                    key: 'RKEY',
                    properties: { content: { content: 'Nice comment' }, publishedTime: '1 day ago', commentId: 'r1', replyLevel: 1 },
                    author: { displayName: '@bob', avatarThumbnailUrl: '' },
                    toolbar: { likeCountLiked: '5' },
                  },
                },
              }],
            },
          },
        });
      }
      if (body.continuation === 'MORE_TOKEN') {
        return json({
          onResponseReceivedEndpoints: [{
            appendContinuationItemsAction: {
              continuationItems: [{ commentViewModel: { commentViewModel: { commentKey: 'KEY2', commentId: 'c2' } } }],
            },
          }],
          frameworkUpdates: {
            entityBatchUpdate: {
              mutations: [{
                payload: {
                  commentEntityPayload: {
                    key: 'KEY2',
                    properties: { content: { content: 'Second page' }, publishedTime: '3 days ago', commentId: 'c2', replyLevel: 0 },
                    author: { displayName: '@carol', avatarThumbnailUrl: '' },
                    toolbar: {},
                  },
                },
              }],
            },
          },
        });
      }
      throw new Error('unexpected next payload ' + JSON.stringify(body));
    }
    throw new TypeError('unexpected fetch: ' + u);
  };
  try {
    const res = await handleRequest(
      new Request('https://proxy.example/p/__cynthia/yt-comments?video=dQw4w9WgXcQ', { headers: { accept: 'application/json' } }),
      { runtime: 'Test' }
    );
    assert.equal(res.status, 200);
    const data = await res.json();
    assert.equal(data.ok, true);
    assert.equal(data.available, true);
    assert.equal(data.nextToken, 'MORE_TOKEN');
    assert.match(data.html, /Comments<\/h2><span>2\.4M<\/span>/);
    assert.match(data.html, /data-comment-id="c1"/);
    assert.match(data.html, /@alice/);
    assert.match(data.html, /Creator/);
    assert.match(data.html, /2 replies/);
    assert.match(data.html, /data-yt-token="REPLY_TOKEN"/);
    assert.match(data.html, /yt-more-comments-btn/);
    assert.match(data.html, /src="\/p\/https:\/\/yt3\.ggpht\.com\/a\.jpg"/);
    assert.match(data.html, /Hello &lt;script&gt;alert\(1\)&lt;\/script&gt; &amp;/);
    assert.doesNotMatch(data.html, /<script>alert\(1\)<\/script>/);

    const replies = await handleRequest(
      new Request('https://proxy.example/p/__cynthia/yt-comments?continuation=REPLY_TOKEN', { headers: { accept: 'application/json' } }),
      { runtime: 'Test' }
    );
    assert.equal(replies.status, 200);
    const replyData = await replies.json();
    assert.equal(replyData.ok, true);
    assert.equal(replyData.nextToken, 'MORE_REPLIES');
    assert.match(replyData.html, /yt-comment-reply/);
    assert.match(replyData.html, /Nice comment/);
    assert.doesNotMatch(replyData.html, /yt-replies-btn/);

    const more = await handleRequest(
      new Request('https://proxy.example/p/__cynthia/yt-comments?continuation=MORE_TOKEN', { headers: { accept: 'application/json' } }),
      { runtime: 'Test' }
    );
    assert.equal(more.status, 200);
    const moreData = await more.json();
    assert.equal(moreData.ok, true);
    assert.equal(moreData.nextToken, '');
    assert.match(moreData.html, /Second page/);
    assert.match(moreData.html, /@carol/);
    assert.ok(nextCalls.some((c) => c.continuation === 'MORE_TOKEN'));
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test('YouTube player pages include comments UI and comments API handles disabled or failed loads', async () => {
  const originalFetch = globalThis.fetch;
  const json = (data) => new Response(JSON.stringify(data), { status: 200, headers: { 'content-type': 'application/json' } });
  globalThis.fetch = async (url, init = {}) => {
    const u = String(url);
    if (u.startsWith('https://www.youtube.com/youtubei/v1/player') && init.method === 'POST') {
      return json({
        playabilityStatus: { status: 'OK' },
        videoDetails: { title: 'Comments Test', author: 'Tester', lengthSeconds: '10', viewCount: '1' },
        streamingData: { formats: [{ itag: 18, mimeType: 'video/mp4; codecs="avc1.42001E, mp4a.40.2"', bitrate: 400000, url: 'https://rr1---sn-test.googlevideo.com/videoplayback?expire=1&ip=203.0.113.1&itag=18' }] },
      });
    }
    if (u.startsWith('https://www.youtube.com/youtubei/v1/next')) {
      throw new TypeError('next unavailable');
    }
    throw new TypeError('unexpected fetch: ' + u);
  };
  try {
    const page = await handleRequest(
      new Request('https://proxy.example/p/https://www.youtube.com/watch?v=abcdefghijk', { headers: { accept: 'text/html' } }),
      { runtime: 'Test' }
    );
    assert.equal(page.status, 200);
    const html = await page.text();
    assert.match(html, /id="yt-comments"/);
    assert.match(html, /\/p\/__cynthia\/yt-comments/);
    assert.match(html, /Loading comments/);

    const failed = await handleRequest(
      new Request('https://proxy.example/p/__cynthia/yt-comments?video=abcdefghijk', { headers: { accept: 'application/json' } }),
      { runtime: 'Test' }
    );
    assert.equal(failed.status, 200);
    const failedData = await failed.json();
    assert.equal(failedData.ok, true);
    assert.match(failedData.html, /Comments could not load right now/);
    assert.match(failedData.html, /data-yt-retry="1"/);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test('proxy forwards browser headers and normalizes Google source-path', async () => {
  const originalFetch = globalThis.fetch;
  let captured = null;
  globalThis.fetch = async (url, init = {}) => {
    captured = {
      url: String(url),
      method: init.method,
      headers: init.headers ? Object.fromEntries(init.headers) : {},
    };
    return new Response(")]}'\n[]", { status: 200, headers: { 'content-type': 'application/json' } });
  };
  try {
    const res = await handleRequest(
      new Request(
        'https://proxy.example/p/https://accounts.google.com/v3/signin/_/AccountsSignInUi/data/batchexecute?rpcids=MI613e&source-path=%2Fp%2Fhttps%3A%2F%2Faccounts.google.com%2Fv3%2Fsignin%2Fidentifier',
        {
          method: 'POST',
          headers: {
            'content-type': 'application/x-www-form-urlencoded;charset=utf-8',
            'x-same-domain': '1',
            'x-goog-ext-278367001-jspb': '["GlifWebSignIn"]',
            'sec-ch-ua': '"Chromium";v="131"',
            'sec-fetch-site': 'same-origin',
            'accept-encoding': 'gzip, deflate, br, zstd',
          },
          body: 'f.req=test',
        }
      ),
      { runtime: 'Test' }
    );
    assert.equal(res.status, 200);
    assert.ok(captured);
    assert.match(captured.url, /source-path=%2Fv3%2Fsignin%2Fidentifier/);
    assert.equal(captured.headers['x-same-domain'], '1');
    assert.equal(captured.headers['x-goog-ext-278367001-jspb'], '["GlifWebSignIn"]');
    assert.equal(captured.headers['sec-ch-ua'], '"Chromium";v="131"');
    assert.equal(captured.headers['sec-fetch-site'], 'same-origin');
    assert.equal(captured.headers['accept-encoding'], undefined);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test('cookie prefixes share auth cookies across Google-owned hosts without leaking elsewhere', () => {
  assert.equal(cookiePrefixFor('https://accounts.google.com/'), cookiePrefixFor('https://www.google.com/'));
  assert.equal(cookiePrefixFor('https://accounts.youtube.com/'), cookiePrefixFor('https://www.youtube.com/'));
  assert.notEqual(cookiePrefixFor('https://accounts.google.com/'), cookiePrefixFor('https://example.com/'));
  assert.notEqual(cookiePrefixFor('https://example.com/'), cookiePrefixFor('https://site-b.example/'));
});

test('isBlockedTarget blocks local and private addresses', () => {
  for (const url of [
    'http://localhost:3000/',
    'http://127.0.0.1/',
    'http://10.0.0.5/',
    'http://172.16.0.1/',
    'http://172.31.255.255/',
    'http://192.168.1.1/',
    'http://169.254.169.254/latest/meta-data/',
    'http://[::1]/',
    'http://[fd00::1]/',
    'http://2130706433/',
    'http://0x7f000001/',
    'http://foo.local/',
    'ftp://example.com/',
  ]) {
    assert.equal(isBlockedTarget(url), true, url);
  }
  for (const url of ['https://example.com/', 'http://8.8.8.8/', 'https://172.32.0.1/', 'https://[2606:4700::1]/']) {
    assert.equal(isBlockedTarget(url), false, url);
  }
});

test('decodeHtmlEntities handles named and numeric entities', () => {
  assert.equal(decodeHtmlEntities('a &amp; b &#39;c&#x27; &lt;d&gt;'), "a & b 'c' <d>");
  assert.equal(decodeHtmlEntities('&nbsp;x&hellip;'), ' x…');
});

test('rewriteCss proxies url() and @import while leaving data URIs alone', () => {
  const css = `
    @import "theme.css";
    @import url('/base.css');
    body { background: url(../img/bg.png); }
    .a { background: url("https://cdn.example.com/x.png"); }
    .b { background: url(data:image/png;base64,AAAA); }
    .c { mask: url(#m); }
  `;
  const out = rewriteCss(css, 'https://example.com/css/site/main.css');
  assert.match(out, /@import "\/p\/https:\/\/example\.com\/css\/site\/theme\.css"/);
  assert.match(out, /url\("\/p\/https:\/\/example\.com\/base\.css"\)/);
  assert.match(out, /url\("\/p\/https:\/\/example\.com\/css\/img\/bg\.png"\)/);
  assert.match(out, /url\("\/p\/https:\/\/cdn\.example\.com\/x\.png"\)/);
  assert.match(out, /url\(data:image\/png;base64,AAAA\)/);
  assert.match(out, /url\(#m\)/);
});

test('rewriteHtml preserves commas inside srcset image URLs', () => {
  const html =
    '<img srcset="https://img.example.com/cdn-cgi/image/q=78,width=400/https://cdn.example.com/a.png 400w, https://img.example.com/cdn-cgi/image/q=78,width=800/https://cdn.example.com/a.png 800w">';
  const out = rewriteHtml(html, 'https://example.com/', { injectChrome: false });
  assert.match(
    out,
    /srcset="\/p\/https:\/\/img\.example\.com\/cdn-cgi\/image\/q=78,width=400\/https:\/\/cdn\.example\.com\/a\.png 400w, \/p\/https:\/\/img\.example\.com\/cdn-cgi\/image\/q=78,width=800\/https:\/\/cdn\.example\.com\/a\.png 800w"/
  );
});

test('rewriteHtml rewrites links, assets, forms, srcset, inline styles and SVG', () => {
  const html = `<!doctype html>
<html><head>
  <base href="https://example.com/dir/">
  <meta http-equiv="Content-Security-Policy" content="default-src 'self'">
  <link rel="stylesheet" href="/style.css" integrity="sha384-abc" crossorigin="anonymous">
  <style>.hero { background: url(../img/hero.png); }</style>
  <script src="app.js" integrity="sha256-xyz"></script>
  <script type="importmap">{"imports":{"lib":"https://cdn.example.com/lib.js"}}</script>
</head><body>
  <a href="page2.html?x=1&amp;y=2">next</a>
  <a href="#top">top</a>
  <a href="javascript:void(0)">js</a>
  <a href="mailto:hi@example.com">mail</a>
  <a href="https://other.com/a?b=1&amp;c=2">other</a>
  <img src="//cdn.example.com/pic.png" srcset="small.png 1x, https://cdn.example.com/big.png 2x, data:image/png;base64,AAAA 3x" alt="">
  <form action="/search" method="get"><input name="q"></form>
  <div style="background-image:url('/bg.png')">hi</div>
  <svg viewBox="0 0 10 10"><path d="M0 0h10v10z"/><circle cx="5" cy="5" r="4"/></svg>
  <meta http-equiv="refresh" content="5; url=/next">
  <iframe src="https://embed.example.com/widget"></iframe>
</body></html>`;
  const out = rewriteHtml(html, 'https://example.com/dir/page.html', { cookiePrefix: cookiePrefixFor('https://example.com') });

  assert.match(out, /<base href="\/p\/https:\/\/example\.com\/dir\/">/);
  assert.doesNotMatch(out, /Content-Security-Policy/);
  assert.match(out, /<link rel="stylesheet" href="\/p\/https:\/\/example\.com\/style\.css">/);
  assert.doesNotMatch(out, /integrity=|crossorigin=/);
  assert.match(out, /\.hero \{ background: url\("\/p\/https:\/\/example\.com\/img\/hero\.png"\); \}/);
  assert.match(out, /<script src="\/p\/https:\/\/example\.com\/dir\/app\.js"><\/script>/);
  assert.match(out, /"lib":"\/p\/https:\/\/cdn\.example\.com\/lib\.js"/);
  assert.match(out, /<a href="\/p\/https:\/\/example\.com\/dir\/page2\.html\?x=1&amp;y=2">next<\/a>/);
  assert.match(out, /<a href="#top">top<\/a>/);
  assert.match(out, /<a href="javascript:void\(0\)">js<\/a>/);
  assert.match(out, /<a href="mailto:hi@example\.com">mail<\/a>/);
  assert.match(out, /<a href="\/p\/https:\/\/other\.com\/a\?b=1&amp;c=2">other<\/a>/);
  assert.match(out, /src="\/p\/https:\/\/cdn\.example\.com\/pic\.png"/);
  assert.match(out, /srcset="\/p\/https:\/\/example\.com\/dir\/small\.png 1x, \/p\/https:\/\/cdn\.example\.com\/big\.png 2x, data:image\/png;base64,AAAA 3x"/);
  assert.match(out, /<form action="\/p\/https:\/\/example\.com\/search" method="get">/);
  assert.match(out, /style="background-image:url\(&quot;\/p\/https:\/\/example\.com\/bg\.png&quot;\)"/);
  assert.match(out, /<path d="M0 0h10v10z" \/><circle cx="5" cy="5" r="4" \/>/);
  assert.match(out, /content="5; url=\/p\/https:\/\/example\.com\/next"/);
  assert.match(out, /<iframe src="\/p\/https:\/\/embed\.example\.com\/widget">/);
  assert.match(out, /window\.__PROXY_CONFIG__=/);
  assert.match(out, /"t":"https:\/\/example\.com\/dir\/page\.html"/);
  assert.match(out, /<script data-proxy="runtime" src="\/assets\/cynthia-runtime\.[0-9a-f]{8,12}\.js"><\/script>/);
  assert.match(out, /<script data-proxy="toolbar" src="\/assets\/cynthia-toolbar\.[0-9a-f]{8,12}\.js"><\/script>/);
  assert.ok(out.indexOf('data-proxy="runtime"') < out.indexOf('app.js'));
});

test('rewriteHtml does not inject the toolbar when asked not to', () => {
  const out = rewriteHtml('<html><head><title>x</title></head><body><a href="/a">a</a></body></html>', 'https://example.com/', {
    injectChrome: false,
  });
  assert.match(out, /data-proxy="runtime"/);
  assert.doesNotMatch(out, /data-proxy="toolbar"/);
});

test('rewriteHtml handles markup without a head or body', () => {
  const out = rewriteHtml('<a href="/x">x</a>', 'https://example.com/dir/');
  assert.match(out, /^<script data-proxy="config">/);
  assert.match(out, /data-proxy="runtime"/);
  assert.match(out, /href="\/p\/https:\/\/example\.com\/x"/);
  assert.match(out, /data-proxy="toolbar"/);
});

test('external runtime and toolbar assets are emitted as immutable build assets', async () => {
  const out = rewriteHtml('<html><head><title>x</title></head><body>ok</body></html>', 'https://example.com/');
  const manifest = JSON.parse(readFileSync(new URL('../public/assets/build-manifest.json', import.meta.url), 'utf8'));
  const toolbarMatch = out.match(/src="(\/assets\/cynthia-toolbar\.[0-9a-f]{8,12}\.js)"/);
  const runtimeMatch = out.match(/src="(\/assets\/cynthia-runtime\.[0-9a-f]{8,12}\.js)"/);
  assert.ok(toolbarMatch);
  assert.ok(runtimeMatch);
  assert.equal(toolbarMatch[1], '/assets/' + manifest.assets.toolbarJs.hashed);
  assert.equal(runtimeMatch[1], '/assets/' + manifest.assets.runtimeJs.hashed);
  const toolbar = readFileSync(new URL('../public' + toolbarMatch[1], import.meta.url), 'utf8');
  const runtime = readFileSync(new URL('../public' + runtimeMatch[1], import.meta.url), 'utf8');
  assert.match(toolbar, /__proxy_bar__/);
  assert.match(runtime, /__PROXY_CONFIG__/);
  assert.match(runtime, /__cynthiaRuntimeText/);
  assert.match(manifest.assets.toolbarJs.cspHash, /^'sha256-/);
});

test('parseBingResults decodes Bing redirect links and extracts snippets', () => {
  const target = 'https://example.com/page?a=1&b=2';
  const encoded = 'a1' + Buffer.from(target, 'utf8').toString('base64url');
  const html = `
    <ol id="b_results">
      <li class="b_algo" data-id><h2><a target="_blank" href="https://www.bing.com/ck/a?!&amp;&amp;p=abc&amp;u=${encoded}&amp;ntb=1"><strong>Example</strong> Title</a></h2><div class="b_caption"><p class="b_lineclamp2">A snippet &amp; more <a class="b_algoReadMore" href="#">Read more</a></p></div></li>
      <li class="b_algo"><h2><a href="https://direct.example.org/docs">Direct <em>result</em></a></h2><p>A second snippet.</p></li>
      <li class="b_algo"><h2><a href="https://www.bing.com/images/search?q=x">Bing internal</a></h2></li>
      <li class="b_algo"><h2><a href="https://direct.example.org/docs">Duplicate</a></h2></li>
    </ol>`;
  const results = parseBingResults(html);
  assert.equal(results.length, 2);
  assert.deepEqual(results[0], {
    title: 'Example Title',
    url: target,
    snippet: 'A snippet & more',
  });
  assert.deepEqual(results[1], {
    title: 'Direct result',
    url: 'https://direct.example.org/docs',
    snippet: 'A second snippet.',
  });
});

test('handleRequest serves the home page and routes requests', async () => {
  const home = await handleRequest(new Request('https://proxy.example/'), { runtime: 'Test' });
  assert.equal(home.status, 200);
  const html = await home.text();
  assert.match(html, /Search the web/);
  assert.match(html, /Cynthia Browser · Test/);
  assert.match(html, /id="ip-chip" hidden/);
  assert.doesNotMatch(html, /Your browser, one hop removed/);
  assert.match(html, /id="browser-tabs"/);
  assert.match(html, /id="b-omnibox"/);
  assert.match(html, /id="b-newtab"/);
  assert.match(html, /class="browser-panes"/);
  const assetManifest = JSON.parse(readFileSync(new URL('../public/assets/build-manifest.json', import.meta.url), 'utf8'));
  assert.match(html, new RegExp('/assets/' + assetManifest.assets.shellCss.hashed.replace(/\./g, '\\.')));
  assert.match(html, new RegExp('/assets/' + assetManifest.assets.shellJs.hashed.replace(/\./g, '\\.')));
  assert.match(html, new RegExp('/assets/' + assetManifest.assets.shellBrowserJs.hashed.replace(/\./g, '\\.')));
  assert.ok(html.length < 120000, 'shell HTML should stay small after externalizing CSS/JS');
  const shellBrowserJs = readFileSync(new URL('../public/assets/' + assetManifest.assets.shellBrowserJs.hashed, import.meta.url), 'utf8');
  assert.match(shellBrowserJs, /px_browser_tabs_v1/);
  assert.match(html, /id="b-omni-wrap"/);
  assert.match(html, /id="b-suggest"/);
  assert.match(html, /id="b-find"/);
  assert.match(html, /id="b-menu"/);
  assert.match(html, /id="b-overview"/);
  assert.match(html, /id="b-sum-drawer"/);
  assert.match(html, /id="b-restore"/);
  assert.match(shellBrowserJs, /px_reading_queue_v1/);
  assert.match(shellBrowserJs, /Keyboard shortcuts/);
  assert.doesNotMatch(html, /class="mobile-dock"/);

  const redirect = await handleRequest(new Request('https://proxy.example/search?q=example.com'), { runtime: 'Test' });
  assert.equal(redirect.status, 302);
  assert.equal(redirect.headers.get('location'), '/p/https://example.com/');

  const blocked = await handleRequest(new Request('https://proxy.example/p/http://127.0.0.1/'), { runtime: 'Test' });
  assert.equal(blocked.status, 400);
  assert.match(await blocked.text(), /off-limits/);

  const loop = await handleRequest(new Request('https://proxy.example/p/https://proxy.example/'), { runtime: 'Test' });
  assert.equal(loop.status, 400);

  const icon = await handleRequest(new Request('https://proxy.example/icon.svg'), { runtime: 'Test' });
  assert.equal(icon.status, 200);
  assert.match(icon.headers.get('content-type'), /image\/svg\+xml/);

  const health = await handleRequest(new Request('https://proxy.example/healthz'), { runtime: 'Test' });
  assert.deepEqual(await health.json(), { ok: true, runtime: 'Test' });

  const asset = await handleRequest(new Request('https://proxy.example/manifest.webmanifest'), {
    runtime: 'Test',
    env: {
      ASSETS: {
        fetch: async () => new Response('{"name":"asset-test"}', { status: 200, headers: { 'content-type': 'application/manifest+json' } }),
      },
    },
  });
  assert.equal(asset.status, 200);
  assert.match(await asset.text(), /asset-test/);

  const fallback = await handleRequest(
    new Request('https://proxy.example/some/relative/path?x=1', {
      headers: { referer: 'https://proxy.example/p/https://example.com/dir/page' },
    }),
    { runtime: 'Test' }
  );
  assert.equal(fallback.status, 302);
  assert.equal(fallback.headers.get('location'), '/p/https://example.com/some/relative/path?x=1');
});

test('shell route switcher only exposes real Render egress regions', () => {
  const assetManifest = JSON.parse(readFileSync(new URL('../public/assets/build-manifest.json', import.meta.url), 'utf8'));
  const shellBrowserJs = readFileSync(new URL('../public/assets/' + assetManifest.assets.shellBrowserJs.hashed, import.meta.url), 'utf8');
  assert.match(shellBrowserJs, /Boardman, Oregon, US/);
  assert.match(shellBrowserJs, /Columbus, Ohio, US/);
  assert.match(shellBrowserJs, /Washington, D\.C\., US/);
  assert.match(shellBrowserJs, /endpoints:\["oregon","losangeles","seattle","sandiego"\]/);
  assert.match(shellBrowserJs, /endpoints:\["frankfurt","london","amsterdam","paris"\]/);
  assert.match(shellBrowserJs, /endpoints:\["singapore","tokyo","sydney","seoul"\]/);
  for (const fake of ['Render · Los Angeles', 'Render · Seattle', 'Render · London', 'Render · Tokyo', 'Render · Sydney']) {
    assert.equal(shellBrowserJs.includes(fake), false, 'fake region node should not be user-facing: ' + fake);
  }
});

test('handleRequest proxies HTML/CSS and isolates cookies per target host', async () => {
  const originalFetch = globalThis.fetch;
  const calls = [];
  globalThis.fetch = async (url, init = {}) => {
    calls.push({ url: String(url), init });
    const target = String(url);
    if (target === 'https://site-a.example/app.css') {
      return new Response('body { background: url(/bg.png); }', {
        headers: { 'content-type': 'text/css' },
      });
    }
    if (target.startsWith('https://site-a.example/')) {
      const headers = new Headers({
        'content-type': 'text/html; charset=utf-8',
        'content-security-policy': "default-src 'none'",
        'service-worker-allowed': '/p/',
        'set-cookie': 'session=abc; Domain=site-a.example; Path=/; HttpOnly',
      });
      headers.append('set-cookie', 'theme=dark; Path=/; SameSite=Lax');
      return new Response(
        '<html><head><link rel="stylesheet" href="/app.css"></head><body><a href="/next">next</a><script>fetch("/api")</script></body></html>',
        { status: 200, headers }
      );
    }
    if (target === 'https://site-b.example/') {
      return new Response('<html><body>B</body></html>', { headers: { 'content-type': 'text/html' } });
    }
    if (target === 'https://redir.example/old') {
      return new Response(null, { status: 302, headers: { location: '/new?x=1' } });
    }
    if (target === 'https://bin.example/data.bin') {
      return new Response(new Uint8Array([1, 2, 3, 4]), {
        headers: { 'content-type': 'application/octet-stream', 'content-encoding': 'gzip', 'content-length': '4' },
      });
    }
    if (target.startsWith('https://www.bing.com/search')) {
      const u = 'a1' + Buffer.from('https://result.example/page', 'utf8').toString('base64url');
      return new Response(
        `<html><body><ol><li class="b_algo"><h2><a href="https://www.bing.com/ck/a?u=${u}">Result title</a></h2><p class="b_lineclamp2">Snippet here</p></li></ol></body></html>`,
        { headers: { 'content-type': 'text/html' } }
      );
    }
    throw new TypeError('unexpected fetch: ' + target);
  };

  try {
    const prefixA = cookiePrefixFor('https://site-a.example/');
    const prefixB = cookiePrefixFor('https://site-b.example/');
    assert.notEqual(prefixA, prefixB);

    const res = await handleRequest(
      new Request('https://proxy.example/p/https://site-a.example/', {
        headers: {
          cookie: `${prefixA}session=abc; ${prefixB}session=evil; unrelated=1`,
          referer: 'https://proxy.example/p/https://site-a.example/prev',
          accept: 'text/html',
        },
      }),
      { runtime: 'Test' }
    );
    assert.equal(res.status, 200);
    assert.equal(res.headers.get('x-proxied-by'), 'Cynthia Browser');
    const proxyCsp = res.headers.get('content-security-policy');
    assert.match(proxyCsp, /default-src 'self'/);
    assert.doesNotMatch(proxyCsp, /default-src 'none'/);
    assert.equal(res.headers.get('content-encoding'), null);
    assert.equal(res.headers.get('service-worker-allowed'), null);
    const cookies = res.headers.getSetCookie();
    assert.equal(cookies.length, 2);
    assert.equal(cookies[0], `${prefixA}session=abc; HttpOnly; Path=/`);
    assert.equal(cookies[1], `${prefixA}theme=dark; SameSite=Lax; Path=/`);
    const body = await res.text();
    assert.match(body, /href="\/p\/https:\/\/site-a\.example\/next"/);
    assert.match(body, /window\.__PROXY_CONFIG__=/);

    const upstreamCall = calls.find((c) => c.url === 'https://site-a.example/');
    const sentCookie = upstreamCall.init.headers.get('cookie');
    assert.equal(sentCookie, 'session=abc');
    assert.equal(upstreamCall.init.headers.get('referer'), 'https://site-a.example/prev');
    assert.equal(upstreamCall.init.headers.get('authorization'), null);
    assert.equal(upstreamCall.init.redirect, 'manual');

    const cssRes = await handleRequest(new Request('https://proxy.example/p/https://site-a.example/app.css'), { runtime: 'Test' });
    assert.equal(cssRes.headers.get('content-type'), 'text/css');
    assert.match(await cssRes.text(), /url\("\/p\/https:\/\/site-a\.example\/bg\.png"\)/);

    const redir = await handleRequest(new Request('https://proxy.example/p/https://redir.example/old'), { runtime: 'Test' });
    assert.equal(redir.status, 302);
    assert.equal(redir.headers.get('location'), '/p/https://redir.example/new?x=1');

    const bin = await handleRequest(new Request('https://proxy.example/p/https://bin.example/data.bin'), { runtime: 'Test' });
    assert.equal(bin.status, 200);
    assert.equal(bin.headers.get('content-encoding'), null);
    assert.equal(bin.headers.get('content-length'), null);
    assert.deepEqual([...new Uint8Array(await bin.arrayBuffer())], [1, 2, 3, 4]);

    const search = await handleRequest(new Request('https://proxy.example/search?q=hello+world'), { runtime: 'Test' });
    assert.equal(search.status, 200);
    const searchHtml = await search.text();
    assert.match(searchHtml, /Result title/);
    assert.match(searchHtml, /href="\/p\/https:\/\/result\.example\/page"/);

    const api = await handleRequest(new Request('https://proxy.example/api/search?q=hello'), { runtime: 'Test' });
    const data = await api.json();
    assert.equal(data.results[0].url, 'https://result.example/page');

    const partial = new Request('https://proxy.example/p/https://site-a.example/', {
      headers: { 'sec-fetch-dest': 'iframe' },
    });
    const framed = await handleRequest(partial, { runtime: 'Test' });
    assert.doesNotMatch(await framed.text(), /data-proxy="toolbar"/);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test('handleRequest unwraps referers even when TLS terminates in front of the proxy', async () => {
  const originalFetch = globalThis.fetch;
  let captured;
  globalThis.fetch = async (url, init = {}) => {
    captured = { url: String(url), init };
    return new Response('<html><body>ok</body></html>', { headers: { 'content-type': 'text/html' } });
  };
  try {
    const res = await handleRequest(
      new Request('http://proxy.example/p/https://site.example/next', {
        headers: { referer: 'https://proxy.example/p/https://site.example/prev' },
      }),
      { runtime: 'Test' }
    );
    assert.equal(res.status, 200);
    assert.equal(captured.init.headers.get('referer'), 'https://site.example/prev');
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test('handleRequest renders a friendly error when the upstream is unreachable', async () => {
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async () => {
    throw new TypeError('fetch failed');
  };
  try {
    const res = await handleRequest(new Request('https://proxy.example/p/https://down.example/'), { runtime: 'Test' });
    assert.equal(res.status, 502);
    const html = await res.text();
    assert.match(html, /The site did not answer/);
    assert.match(html, /Try again/);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test('handleRequest turns Cloudflare 52x edge errors into a friendly page', async () => {
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async () =>
    new Response('error code: 1016\n', {
      status: 530,
      headers: { 'content-type': 'text/plain; charset=UTF-8' },
    });
  try {
    const res = await handleRequest(new Request('https://proxy.example/p/https://nowhere.example/'), { runtime: 'Test' });
    assert.equal(res.status, 502);
    const html = await res.text();
    assert.match(html, /The site did not answer/);
    assert.match(html, /Cloudflare edge: error code: 1016/);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test('handleRequest supports POST bodies and numeric page params', async () => {
  const originalFetch = globalThis.fetch;
  let captured;
  globalThis.fetch = async (url, init = {}) => {
    captured = { url: String(url), init };
    if (String(url).startsWith('https://www.bing.com/search')) {
      return new Response('<html><body></body></html>', { headers: { 'content-type': 'text/html' } });
    }
    return new Response('ok', { headers: { 'content-type': 'text/plain' } });
  };
  try {
    const res = await handleRequest(
      new Request('https://proxy.example/p/https://post.example/submit', {
        method: 'POST',
        headers: { 'content-type': 'application/x-www-form-urlencoded' },
        body: 'a=1&b=two',
      }),
      { runtime: 'Test' }
    );
    assert.equal(res.status, 200);
    assert.equal(await res.text(), 'ok');
    assert.equal(captured.init.method, 'POST');
    assert.equal(captured.init.headers.get('content-type'), 'application/x-www-form-urlencoded');
    assert.equal(new TextDecoder().decode(captured.init.body), 'a=1&b=two');

    const pageRes = await handleRequest(new Request('https://proxy.example/search?q=hello&page=999'), { runtime: 'Test' });
    assert.equal(pageRes.status, 200);
    assert.match(captured.url, /first=191/);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

function testHeaders(n, extra = {}) {
  return { 'x-forwarded-for': `198.51.100.${n}`, ...extra };
}

function stripInjectedScripts(html) {
  return String(html).replace(/<script\b[^>]*data-proxy="(?:config|runtime|toolbar)"[^>]*>[\s\S]*?<\/script>/gi, '');
}

test('rewriteHtml blocks trackers, strips upstream CSP, and supports text-only mode', () => {
  const html = `<!doctype html><html><head>
    <meta http-equiv="Content-Security-Policy" content="default-src 'none'">
    <script src="https://www.googletagmanager.com/gtm.js"></script>
  </head><body>
    <img src="https://www.google-analytics.com/collect?v=1">
    <img src="/pic.png" alt="pic">
    <video src="/clip.mp4">clip fallback</video>
    <a href="/next">Next page</a>
    <script>window.siteScript = 1;</script>
  </body></html>`;
  const out = rewriteHtml(html, 'https://example.com/', { cookiePrefix: cookiePrefixFor('https://example.com') });
  assert.match(out, /"blocked":2/);
  assert.doesNotMatch(stripInjectedScripts(out), /Content-Security-Policy/);
  const visible = stripInjectedScripts(out);
  assert.doesNotMatch(visible, /googletagmanager|google-analytics/);
  assert.match(visible, /<img src="\/p\/https:\/\/example\.com\/pic\.png"/);
  assert.match(visible, /<a href="\/p\/https:\/\/example\.com\/next">Next page<\/a>/);
  assert.match(visible, /window\.siteScript = 1/);

  const textOut = rewriteHtml(html, 'https://example.com/', { textOnly: true, injectChrome: false });
  assert.match(textOut, /data-proxy="text-only"/);
  const textVisible = textOut
    .replace(/<script\b[\s\S]*?<\/script>/gi, '')
    .replace(/<style data-proxy="text-only">[\s\S]*?<\/style>/gi, '');
  assert.doesNotMatch(textVisible, /<img\b|<video\b|<link\b|<style\b/i);
  assert.match(textVisible, /<a href="\/text\/https:\/\/example\.com\/next">Next page<\/a>/);
  assert.doesNotMatch(textVisible, /clip fallback/);
});

test('Bing vertical parsers extract images, news and videos', () => {
  const imageHtml = `<a class="iusc" m="{&quot;murl&quot;:&quot;https://img.example/a.jpg&quot;,&quot;turl&quot;:&quot;https://th.example/a.jpg&quot;,&quot;purl&quot;:&quot;https://site.example/page&quot;,&quot;t&quot;:&quot;Image One&quot;,&quot;desc&quot;:&quot;A sample image&quot;}"></a>
    <a class="iusc" m="{&quot;murl&quot;:&quot;https://img.example/a.jpg&quot;,&quot;purl&quot;:&quot;https://site.example/dup&quot;,&quot;t&quot;:&quot;Duplicate&quot;}"></a>`;
  const images = parseBingImages(imageHtml);
  assert.equal(images.length, 1);
  assert.equal(images[0].title, 'Image One');
  assert.equal(images[0].url, 'https://site.example/page');
  assert.equal(images[0].image, 'https://img.example/a.jpg');
  assert.equal(images[0].thumbnail, 'https://th.example/a.jpg');
  assert.equal(images[0].kind, 'image');

  const newsHtml = `<div class="news-card newsitem cardcommon nosnip" url="https://msn.example/fallback" data-url="https://news.example/story" data-title="Big Story" data-author="Example News">
      <div class="news-card-body"><a class="imagelink" href="https://news.example/story"><img src="https://img.example/n.jpg"></a>
      <div class="snippet">Something happened &amp; more</div><div class="ns_sc_tm">2 hours ago</div></div></div>
    <div class="news-card newsitem cardcommon" data-url="https://news.example/story" data-title="Duplicate story"></div>`;
  const news = parseBingNews(newsHtml);
  assert.equal(news.length, 1);
  assert.equal(news[0].title, 'Big Story');
  assert.equal(news[0].url, 'https://news.example/story');
  assert.equal(news[0].snippet, 'Something happened & more');
  assert.equal(news[0].source, 'Example News');
  assert.equal(news[0].published, '2 hours ago');
  assert.equal(news[0].image, 'https://img.example/n.jpg');
  assert.equal(news[0].kind, 'news');

  const videoHtml = `<div class="mc_vtvc" mmeta="{&quot;pgurl&quot;:&quot;https://video.example/watch?v=1&quot;,&quot;murl&quot;:&quot;https://video.example/watch?v=1&quot;,&quot;turl&quot;:&quot;https://th.example/v.jpg&quot;}">
      <a class="mc_vtvc_link" aria-label="Video Title from Example · Duration: 3:21 · 100 views · uploaded on Jan 1, 2026 ·"></a>
      <div class="mc_bc_rc items">3:21</div></div>`;
  const videos = parseBingVideos(videoHtml);
  assert.equal(videos.length, 1);
  assert.equal(videos[0].title, 'Video Title');
  assert.equal(videos[0].url, 'https://video.example/watch?v=1');
  assert.equal(videos[0].source, 'Example');
  assert.equal(videos[0].duration, '3:21');
  assert.equal(videos[0].published, 'Jan 1, 2026');
  assert.match(videos[0].snippet, /3:21/);
  assert.match(videos[0].snippet, /100 views/);
  assert.equal(videos[0].thumbnail, 'https://th.example/v.jpg');
  assert.equal(videos[0].kind, 'video');
});

test('peek, article extraction, reader page and summary endpoints work with mocked content', async () => {
  const originalFetch = globalThis.fetch;
  const articleHtml = `<!doctype html><html><head>
    <title>Test Article — Example News</title>
    <meta name="description" content="A short description of the test article.">
    <meta property="og:site_name" content="Example News">
  </head><body><article>
    <h1>Test Article</h1>
    <p>First paragraph has enough words to count as real article content for the reader.</p>
    <p>Second paragraph explains the example domain and why documentation matters to everyone.</p>
  </article></body></html>`;
  globalThis.fetch = async (url, init = {}) => {
    const target = String(url);
    if (target === 'https://news.example/story') {
      return new Response(articleHtml, { headers: { 'content-type': 'text/html; charset=utf-8' } });
    }
    throw new TypeError('unexpected fetch: ' + target);
  };
  try {
    const peekRes = await handleRequest(
      new Request('https://proxy.example/api/peek?url=' + encodeURIComponent('https://news.example/story'), { headers: testHeaders(41) }),
      { runtime: 'Test' }
    );
    assert.equal(peekRes.status, 200);
    const peek = await peekRes.json();
    assert.equal(peek.ok, true);
    assert.match(peek.preview.title, /Test Article/);
    assert.equal(peek.preview.url, 'https://news.example/story');
    assert.match(peek.preview.excerpt || peek.preview.description, /First paragraph/);

    const articleRes = await handleRequest(
      new Request('https://proxy.example/api/article?url=' + encodeURIComponent('https://news.example/story'), { headers: testHeaders(41) }),
      { runtime: 'Test' }
    );
    assert.equal(articleRes.status, 200);
    const articleData = await articleRes.json();
    assert.equal(articleData.ok, true);
    assert.match(articleData.article.title, /Test Article/);
    assert.match(articleData.article.contentHtml, /<p>/);
    assert.match(articleData.article.text, /First paragraph/);
    assert.ok(articleData.article.wordCount >= 10);

    const readerRes = await handleRequest(
      new Request('https://proxy.example/read/https://news.example/story', { headers: testHeaders(41) }),
      { runtime: 'Test' }
    );
    assert.equal(readerRes.status, 200);
    const readerHtml = await readerRes.text();
    assert.match(readerHtml, /Test Article/);
    assert.match(readerHtml, /reader-body/);
    assert.match(readerHtml, /data-save-offline/);
    assert.match(readerHtml, /__PX_READER__/);

    const extractiveRes = await handleRequest(
      new Request('https://proxy.example/api/summarize', {
        method: 'POST',
        headers: testHeaders(42, { 'content-type': 'application/json' }),
        body: JSON.stringify({
          action: 'summarize',
          text: 'Example Domain is for documentation. It is not a real service. Avoid using it for testing.',
        }),
      }),
      { runtime: 'Test' }
    );
    assert.equal(extractiveRes.status, 200);
    const extractive = await extractiveRes.json();
    assert.equal(extractive.ok, true);
    assert.equal(extractive.mode, 'extractive');
    assert.match(extractive.summary, /Example Domain/);

    const summarizeRes = await handleRequest(
      new Request('https://proxy.example/api/summarize', {
        method: 'POST',
        headers: testHeaders(43, { 'content-type': 'application/json' }),
        body: JSON.stringify({ action: 'summarize', url: 'https://news.example/story' }),
      }),
      { runtime: 'Test' }
    );
    assert.equal(summarizeRes.status, 200);
    const summary = await summarizeRes.json();
    assert.equal(summary.ok, true);
    assert.equal(summary.mode, 'extractive');
    assert.ok(summary.summary.length > 0);
    assert.ok(Array.isArray(summary.bullets));

    const askRes = await handleRequest(
      new Request('https://proxy.example/api/summarize', {
        method: 'POST',
        headers: testHeaders(44, { 'content-type': 'application/json' }),
        body: JSON.stringify({ action: 'ask', url: 'https://news.example/story', question: 'What is this page for?' }),
      }),
      { runtime: 'Test' }
    );
    assert.equal(askRes.status, 200);
    const ask = await askRes.json();
    assert.equal(ask.ok, true);
    assert.equal(ask.mode, 'extractive');
    assert.match(ask.answer, /passages/);
    assert.ok(Array.isArray(ask.citations));

    const askMissing = await handleRequest(
      new Request('https://proxy.example/api/summarize', {
        method: 'POST',
        headers: testHeaders(45, { 'content-type': 'application/json' }),
        body: JSON.stringify({ action: 'ask', text: 'Some text here.' }),
      }),
      { runtime: 'Test' }
    );
    assert.equal(askMissing.status, 400);
    assert.match((await askMissing.json()).error, /Ask a question/);

    const wrongMethod = await handleRequest(
      new Request('https://proxy.example/api/summarize', { headers: testHeaders(46) }),
      { runtime: 'Test' }
    );
    assert.equal(wrongMethod.status, 405);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test('PDF, QR, share cards, screenshots and downloads work end to end', async () => {
  __resetStores();
  const originalFetch = globalThis.fetch;
  let shotFail = false;
  const articleHtml = `<!doctype html><html><head><title>Test Article — Example News</title></head><body><article><h1>Test Article</h1><p>First paragraph has enough words to count as real article content for the reader.</p><p>Second paragraph explains the example domain and why documentation matters to everyone.</p></article></body></html>`;
  globalThis.fetch = async (url, init = {}) => {
    const target = String(url);
    if (target === 'https://news.example/story') {
      return new Response(articleHtml, { headers: { 'content-type': 'text/html; charset=utf-8' } });
    }
    if (target.startsWith('https://image.thum.io/')) {
      if (shotFail) return new Response('upstream unavailable', { status: 503 });
      return new Response(new Uint8Array([0x89, 0x50, 0x4e, 0x47, 1, 2, 3]), {
        headers: { 'content-type': 'image/png' },
      });
    }
    if (target === 'https://files.example/report.pdf') {
      return new Response(new Uint8Array([37, 80, 68, 70, 45, 49, 46, 52]), {
        headers: {
          'content-type': 'application/pdf',
          'content-disposition': 'attachment; filename="report final.pdf"',
          'content-length': '8',
        },
      });
    }
    if (target === 'https://files.example/photo%20one.png') {
      return new Response(new Uint8Array([1, 2, 3]), { headers: { 'content-type': 'image/png' } });
    }
    throw new TypeError('unexpected fetch: ' + target);
  };
  try {
    const pdfRes = await handleRequest(
      new Request('https://proxy.example/api/pdf?url=' + encodeURIComponent('https://news.example/story'), { headers: testHeaders(51) }),
      { runtime: 'Test' }
    );
    assert.equal(pdfRes.status, 200);
    assert.match(pdfRes.headers.get('content-type'), /application\/pdf/);
    assert.match(pdfRes.headers.get('content-disposition'), /^attachment; filename="[^"]+\.pdf"$/);
    const pdfBytes = new Uint8Array(await pdfRes.arrayBuffer());
    const pdfText = new TextDecoder('latin1').decode(pdfBytes);
    assert.equal(pdfText.slice(0, 8), '%PDF-1.4');
    assert.match(pdfText, /startxref\s+\d+\s+%%EOF\s*$/);
    assert.match(pdfText, /Test Article/);

    const inlinePdf = await handleRequest(
      new Request('https://proxy.example/api/pdf?url=' + encodeURIComponent('https://news.example/story') + '&inline=1', {
        headers: testHeaders(51),
      }),
      { runtime: 'Test' }
    );
    assert.match(inlinePdf.headers.get('content-disposition'), /^inline; /);

    const qrRes = await handleRequest(
      new Request('https://proxy.example/api/qr?text=' + encodeURIComponent('https://example.com/share/abc'), {
        headers: testHeaders(52),
      }),
      { runtime: 'Test' }
    );
    assert.equal(qrRes.status, 200);
    assert.match(qrRes.headers.get('content-type'), /image\/svg\+xml/);
    const qrSvg = await qrRes.text();
    assert.match(qrSvg, /<svg/);
    assert.match(qrSvg, /<path d="M/);
    const qrMissing = await handleRequest(
      new Request('https://proxy.example/api/qr', { headers: testHeaders(52) }),
      { runtime: 'Test' }
    );
    assert.equal(qrMissing.status, 400);
    assert.match((await qrMissing.json()).error, /Missing text/);

    const kv = new Map();
    const env = {
      PROXY_KV: {
        async get(key, type) {
          const v = kv.get(key);
          if (v == null) return null;
          return type === 'json' ? JSON.parse(v) : v;
        },
        async put(key, value) {
          kv.set(key, value);
        },
      },
    };
    const shareRes = await handleRequest(
      new Request('https://proxy.example/api/share', {
        method: 'POST',
        headers: testHeaders(53, { 'content-type': 'application/json' }),
        body: JSON.stringify({ url: 'https://example.com/', title: 'Example Domain', description: 'A test card' }),
      }),
      { runtime: 'Test', env }
    );
    assert.equal(shareRes.status, 200);
    const share = await shareRes.json();
    assert.equal(share.ok, true);
    assert.equal(share.persisted, true);
    assert.equal(share.store, 'kv');
    assert.match(share.id, /^[A-Za-z0-9]{10}$/);
    assert.equal(share.path, '/s/' + share.id);
    assert.equal(share.url, 'https://proxy.example/s/' + share.id);
    assert.ok(kv.has('share:' + share.id));

    const cardRes = await handleRequest(
      new Request('https://proxy.example' + share.path, { headers: testHeaders(54) }),
      { runtime: 'Test', env }
    );
    assert.equal(cardRes.status, 200);
    const card = await cardRes.text();
    assert.match(card, /Example Domain/);
    assert.match(card, /property="og:image" content="https:\/\/proxy\.example\/api\/shot\?url=/);
    assert.match(card, /\/api\/qr\?text=/);
    assert.match(card, /\/p\/https:\/\/example\.com\//);

    const newRes = await handleRequest(
      new Request('https://proxy.example/s/new?url=' + encodeURIComponent('https://example.com/') + '&title=Quick+Card', {
        headers: testHeaders(55),
      }),
      { runtime: 'Test', env }
    );
    assert.equal(newRes.status, 302);
    const location = newRes.headers.get('location');
    assert.match(location, /^\/s\/[A-Za-z0-9]{10}$/);
    const quickRes = await handleRequest(
      new Request('https://proxy.example' + location, { headers: testHeaders(56) }),
      { runtime: 'Test', env }
    );
    assert.match(await quickRes.text(), /Quick Card/);

    const badShare = await handleRequest(
      new Request('https://proxy.example' + share.path.replace(/[A-Za-z0-9]{10}$/, 'bad!!'), { headers: testHeaders(57) }),
      { runtime: 'Test', env }
    );
    assert.equal(badShare.status, 404);

    const shotRes = await handleRequest(
      new Request('https://proxy.example/api/shot?url=' + encodeURIComponent('https://example.com/'), {
        headers: testHeaders(58),
      }),
      { runtime: 'Test' }
    );
    assert.equal(shotRes.status, 200);
    assert.equal(shotRes.headers.get('content-type'), 'image/png');
    assert.equal(shotRes.headers.get('x-screenshot-provider'), 'thum.io');
    assert.match(shotRes.headers.get('content-disposition'), /^inline; filename="screenshot\.png"$/);
    assert.deepEqual([...new Uint8Array(await shotRes.arrayBuffer())], [0x89, 0x50, 0x4e, 0x47, 1, 2, 3]);

    const dlShot = await handleRequest(
      new Request('https://proxy.example/api/shot?url=' + encodeURIComponent('https://example.com/') + '&download=1', {
        headers: testHeaders(58),
      }),
      { runtime: 'Test' }
    );
    assert.match(dlShot.headers.get('content-disposition'), /^attachment; filename="screenshot\.png"$/);

    const shotBad = await handleRequest(
      new Request('https://proxy.example/api/shot?url=' + encodeURIComponent('http://127.0.0.1/'), {
        headers: testHeaders(59, { accept: 'application/json' }),
      }),
      { runtime: 'Test' }
    );
    assert.equal(shotBad.status, 400);
    assert.equal((await shotBad.json()).ok, false);

    shotFail = true;
    const shotFailed = await handleRequest(
      new Request('https://proxy.example/api/shot?url=' + encodeURIComponent('https://example.com/fail'), {
        headers: testHeaders(60, { accept: 'application/json' }),
      }),
      { runtime: 'Test' }
    );
    assert.equal(shotFailed.status, 502);
    assert.match((await shotFailed.json()).error, /Screenshot provider/);
    shotFail = false;

    const dlRes = await handleRequest(
      new Request('https://proxy.example/download?url=' + encodeURIComponent('https://files.example/report.pdf'), {
        headers: testHeaders(61),
      }),
      { runtime: 'Test' }
    );
    assert.equal(dlRes.status, 200);
    assert.equal(dlRes.headers.get('content-type'), 'application/pdf');
    assert.equal(dlRes.headers.get('content-disposition'), `attachment; filename="report final.pdf"; filename*=UTF-8''report%20final.pdf`);
    assert.equal(dlRes.headers.get('content-length'), '8');
    assert.deepEqual([...new Uint8Array(await dlRes.arrayBuffer())], [37, 80, 68, 70, 45, 49, 46, 52]);

    const dlName = await handleRequest(
      new Request('https://proxy.example/download?url=' + encodeURIComponent('https://files.example/photo%20one.png'), {
        headers: testHeaders(61),
      }),
      { runtime: 'Test' }
    );
    assert.equal(dlName.headers.get('content-disposition'), `attachment; filename="photo one.png"; filename*=UTF-8''photo%20one.png`);

    const badShareMethod = await handleRequest(
      new Request('https://proxy.example/api/share', { headers: testHeaders(62) }),
      { runtime: 'Test', env }
    );
    assert.equal(badShareMethod.status, 405);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test('ACCESS_KEY gate redirects pages, rejects APIs, and unlocks with a cookie', async () => {
  const env = { ACCESS_KEY: 'open-sesame' };
  const lockedPage = await handleRequest(new Request('https://proxy.example/library', { headers: testHeaders(71) }), {
    runtime: 'Test',
    env,
  });
  assert.equal(lockedPage.status, 302);
  assert.equal(lockedPage.headers.get('location'), '/unlock?next=%2Flibrary');

  const lockedApi = await handleRequest(new Request('https://proxy.example/api/qr?text=hi', { headers: testHeaders(72) }), {
    runtime: 'Test',
    env,
  });
  assert.equal(lockedApi.status, 401);
  assert.equal((await lockedApi.json()).error, 'locked');

  const health = await handleRequest(new Request('https://proxy.example/healthz', { headers: testHeaders(73) }), {
    runtime: 'Test',
    env,
  });
  assert.equal(health.status, 200);
  assert.deepEqual(await health.json(), { ok: true, runtime: 'Test' });

  const icon = await handleRequest(new Request('https://proxy.example/icon.svg', { headers: testHeaders(73) }), {
    runtime: 'Test',
    env,
  });
  assert.equal(icon.status, 200);

  const unlockPage = await handleRequest(new Request('https://proxy.example/unlock', { headers: testHeaders(74) }), {
    runtime: 'Test',
    env,
  });
  assert.equal(unlockPage.status, 200);
  const unlockHtml = await unlockPage.text();
  assert.match(unlockHtml, /<form method="post" action="\/unlock"/);
  assert.match(unlockHtml, /name="key"/);

  const wrongKey = await handleRequest(
    new Request('https://proxy.example/unlock', {
      method: 'POST',
      headers: testHeaders(75, { 'content-type': 'application/x-www-form-urlencoded' }),
      body: 'key=nope&next=%2Flibrary',
    }),
    { runtime: 'Test', env }
  );
  assert.equal(wrongKey.status, 401);
  assert.equal(wrongKey.headers.get('set-cookie'), null);

  const rightKey = await handleRequest(
    new Request('https://proxy.example/unlock', {
      method: 'POST',
      headers: testHeaders(76, { 'content-type': 'application/x-www-form-urlencoded' }),
      body: 'key=open-sesame&next=%2Flibrary',
    }),
    { runtime: 'Test', env }
  );
  assert.equal(rightKey.status, 302);
  assert.equal(rightKey.headers.get('location'), '/library');
  const setCookie = rightKey.headers.getSetCookie();
  assert.equal(setCookie.length, 1);
  assert.match(setCookie[0], /^proxy_access=[0-9a-f]{64}; Path=\/; HttpOnly; SameSite=Lax; Max-Age=\d+; Secure$/);
  const cookiePair = setCookie[0].split(';')[0];

  const unlocked = await handleRequest(
    new Request('https://proxy.example/library', { headers: testHeaders(77, { cookie: cookiePair }) }),
    { runtime: 'Test', env }
  );
  assert.equal(unlocked.status, 200);

  const skipNext = await handleRequest(
    new Request('https://proxy.example/unlock?next=%2F%2Fevil.example', {
      method: 'POST',
      headers: testHeaders(78, { 'content-type': 'application/json' }),
      body: JSON.stringify({ key: 'open-sesame', next: '//evil.example' }),
    }),
    { runtime: 'Test', env }
  );
  assert.equal(skipNext.status, 302);
  assert.equal(skipNext.headers.get('location'), '/');

  const loggedOut = await handleRequest(new Request('https://proxy.example/logout', { headers: testHeaders(79) }), {
    runtime: 'Test',
    env,
  });
  assert.equal(loggedOut.status, 302);
  assert.match(loggedOut.headers.get('set-cookie'), /Max-Age=0/);
});

test('rate limiting returns 429 with retry-after and isolates buckets per IP', async () => {
  __resetStores();
  const body = JSON.stringify({ action: 'summarize', text: 'Alpha beta gamma. Delta epsilon zeta.' });
  const makeReq = (ip, n) =>
    new Request('https://proxy.example/api/summarize', {
      method: 'POST',
      headers: testHeaders(ip, { 'content-type': 'application/json' }),
      body,
    });
  for (let i = 0; i < 20; i++) {
    const res = await handleRequest(makeReq(91, i), { runtime: 'Test' });
    assert.equal(res.status, 200, `request ${i + 1} should pass`);
  }
  const limited = await handleRequest(makeReq(91, 21), { runtime: 'Test' });
  assert.equal(limited.status, 429);
  assert.match(limited.headers.get('content-type'), /text\/html/);
  assert.ok(Number(limited.headers.get('retry-after')) >= 1);
  assert.match(await limited.text(), /Slow down/);

  const otherIp = await handleRequest(makeReq(92, 1), { runtime: 'Test' });
  assert.equal(otherIp.status, 200);
  __resetStores();
});

test('blocked sites transparently use the raw Wayback copy', async () => {
  const originalFetch = globalThis.fetch;
  let archived = true;
  const calls = [];
  globalThis.fetch = async (url, init = {}) => {
    const target = String(url);
    calls.push(target);
    if (target === 'https://gone.example/page') {
      return new Response('<html><body>Forbidden</body></html>', {
        status: 403,
        headers: { 'content-type': 'text/html' },
      });
    }
    if (target === 'https://web.archive.org/web/2id_/https://gone.example/page') {
      if (!archived) return new Response('missing', { status: 404, headers: { 'content-type': 'text/html' } });
      return new Response(
        '<!doctype html><html><head><title>Archived</title></head><body><script src="/app.js"></script><a href="/next">Next</a></body></html>',
        { status: 200, headers: { 'content-type': 'text/html; charset=utf-8' } }
      );
    }
    throw new TypeError('unexpected fetch: ' + target);
  };
  try {
    const res = await handleRequest(
      new Request('https://proxy.example/p/https://gone.example/page', {
        headers: testHeaders(81, { accept: 'text/html' }),
      }),
      { runtime: 'Test' }
    );
    assert.equal(res.status, 200);
    assert.equal(res.headers.get('x-cynthia-archive'), 'wayback');
    assert.equal(res.headers.get('location'), null);
    const html = await res.text();
    assert.match(html, /Archived/);
    assert.match(html, /\/p\/https:\/\/gone\.example\/app\.js/);
    assert.match(html, /\/p\/https:\/\/gone\.example\/next/);
    assert.ok(calls.includes('https://web.archive.org/web/2id_/https://gone.example/page'));

    archived = false;
    const blocked = await handleRequest(
      new Request('https://proxy.example/p/https://gone.example/page', {
        headers: testHeaders(82, { accept: 'text/html', cookie: '__p_any=1' }),
      }),
      { runtime: 'Test' }
    );
    // With no archived copy available, the site's own 403 response is passed through.
    assert.equal(blocked.status, 403);
    assert.match(await blocked.text(), /Forbidden/);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test('v6 shell references external cached assets, supports ETag/304 and edge caching', async () => {
  const res = await handleRequest(
    new Request('https://proxy.example/', { headers: testHeaders(91, { accept: 'text/html' }) }),
    { runtime: 'Test' }
  );
  assert.equal(res.status, 200);
  const html = await res.text();
  assert.match(html, /\/assets\/cynthia-v6\.[0-9a-f]+\.css\?v=6\.0\.0-/);
  assert.match(html, /\/assets\/cynthia-v6\.[0-9a-f]+\.js\?v=6\.0\.0-/);
  assert.match(html, /rel="preload"/);
  assert.match(res.headers.get('cache-control') || '', /public, max-age=30/);
  const etag = res.headers.get('etag');
  assert.ok(etag && etag.startsWith('"'));
  const notModified = await handleRequest(
    new Request('https://proxy.example/', { headers: testHeaders(92, { accept: 'text/html', 'if-none-match': etag }) }),
    { runtime: 'Test' }
  );
  assert.equal(notModified.status, 304);
  assert.equal(notModified.headers.get('etag'), etag);
});

test('v6 proxy cache serves repeat HTML requests and bypasses cookies', async () => {
  const originalFetch = globalThis.fetch;
  let calls = 0;
  globalThis.fetch = async () => {
    calls += 1;
    return new Response('<html><head><title>Cached</title></head><body><a href="/next">next</a></body></html>', {
      headers: { 'content-type': 'text/html; charset=utf-8', etag: '"upstream-1"', 'last-modified': 'Wed, 01 Jan 2025 00:00:00 GMT' },
    });
  };
  try {
    const target = 'https://cache-test.example/page';
    const first = await handleRequest(
      new Request('https://proxy.example/p/' + target, { headers: testHeaders(93, { accept: 'text/html' }) }),
      { runtime: 'Test' }
    );
    assert.equal(first.status, 200);
    assert.equal(first.headers.get('x-cynthia-cache'), 'MISS');
    assert.ok(first.headers.get('etag'));
    assert.equal(calls, 1);
    const second = await handleRequest(
      new Request('https://proxy.example/p/' + target, { headers: testHeaders(94, { accept: 'text/html' }) }),
      { runtime: 'Test' }
    );
    assert.equal(second.status, 200);
    assert.equal(second.headers.get('x-cynthia-cache'), 'HIT');
    assert.equal(calls, 1);
    const withCookie = await handleRequest(
      new Request('https://proxy.example/p/' + target, {
        headers: testHeaders(95, { accept: 'text/html', cookie: '__p_cache-test.example.session=abc' }),
      }),
      { runtime: 'Test' }
    );
    assert.equal(withCookie.status, 200);
    assert.equal(calls, 2);
    assert.equal(withCookie.headers.get('x-cynthia-cache'), null);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test('v6 telemetry endpoints and generated QR cache work', async () => {
  const vitalRes = await handleRequest(
    new Request('https://proxy.example/api/vitals', {
      method: 'POST',
      headers: { ...testHeaders(96), 'content-type': 'application/json' },
      body: JSON.stringify({ lcp: 1200, cls: 0.02, inp: 80, fcp: 500, ttfb: 120 }),
    }),
    { runtime: 'Test' }
  );
  assert.equal(vitalRes.status, 200);
  const errRes = await handleRequest(
    new Request('https://proxy.example/api/client-error', {
      method: 'POST',
      headers: { ...testHeaders(97), 'content-type': 'application/json' },
      body: JSON.stringify({ message: 'boom', source: 'test', line: 1 }),
    }),
    { runtime: 'Test' }
  );
  assert.equal(errRes.status, 200);
  const stats = await handleRequest(
    new Request('https://proxy.example/api/stats', { headers: testHeaders(98) }),
    { runtime: 'Test' }
  );
  const body = await stats.json();
  assert.equal(body.version, '6.0.0');
  assert.ok(body.vitals.samples >= 1);
  assert.ok(body.clientErrors >= 1);
  assert.equal(stats.headers.get('cache-control'), 'no-store');

  const qrUrl = 'https://proxy.example/api/qr?text=' + encodeURIComponent('cynthia-v6-qr-cache-unique');
  const qr1 = await handleRequest(new Request(qrUrl, { headers: testHeaders(99) }), { runtime: 'Test' });
  assert.equal(qr1.status, 200);
  assert.equal(qr1.headers.get('cache-control'), 'public, max-age=86400, immutable');
  assert.ok(qr1.headers.get('x-cynthia-cache'));
  const qr2 = await handleRequest(new Request(qrUrl, { headers: testHeaders(100) }), { runtime: 'Test' });
  assert.equal(qr2.headers.get('x-cynthia-cache'), 'HIT');
});

test('site-wide accounts register, login on another device, sync profile, logout and delete', async () => {
  const suffix = Math.random().toString(36).slice(2, 8);
  const username = 'site' + suffix;
  const handle = 'h' + suffix;
  const password = 'correct-horse-battery';
  const base = 'https://proxy.example';
  const reg = await handleRequest(
    new Request(base + '/api/auth/register', {
      method: 'POST',
      headers: { ...testHeaders(110), 'content-type': 'application/json' },
      body: JSON.stringify({ username, handle, password, stats: { minutes: 12.5, games: 3, quests: 2 }, joined: true }),
    }),
    { runtime: 'Test' }
  );
  assert.equal(reg.status, 200);
  const regBody = await reg.json();
  assert.equal(regBody.ok, true);
  assert.equal(regBody.user.username, username);
  assert.equal(regBody.user.handle, handle);
  assert.equal(regBody.user.joined, true);
  assert.equal(regBody.user.stats.minutes, 12.5);
  const regCookie = reg.headers.get('set-cookie');
  assert.ok(regCookie && regCookie.includes('cynthia_session='));
  assert.ok(regCookie.includes('HttpOnly'));

  const dup = await handleRequest(
    new Request(base + '/api/auth/register', {
      method: 'POST',
      headers: { ...testHeaders(111), 'content-type': 'application/json' },
      body: JSON.stringify({ username, handle: 'other' + suffix, password }),
    }),
    { runtime: 'Test' }
  );
  assert.equal(dup.status, 409);

  const wrong = await handleRequest(
    new Request(base + '/api/auth/login', {
      method: 'POST',
      headers: { ...testHeaders(112), 'content-type': 'application/json' },
      body: JSON.stringify({ username, password: 'wrong-password-123' }),
    }),
    { runtime: 'Test' }
  );
  assert.equal(wrong.status, 401);

  const login2 = await handleRequest(
    new Request(base + '/api/auth/login', {
      method: 'POST',
      headers: { ...testHeaders(113), 'content-type': 'application/json' },
      body: JSON.stringify({ username: '@' + handle, password }),
    }),
    { runtime: 'Test' }
  );
  assert.equal(login2.status, 200);
  const cookie2 = login2.headers.get('set-cookie').split(';')[0];
  assert.ok(cookie2.startsWith('cynthia_session='));

  const me = await handleRequest(
    new Request(base + '/api/auth/me', { headers: { ...testHeaders(114), cookie: cookie2 } }),
    { runtime: 'Test' }
  );
  const meBody = await me.json();
  assert.equal(meBody.authenticated, true);
  assert.equal(meBody.user.username, username);
  assert.equal(meBody.user.stats.minutes, 12.5);

  const profile = await handleRequest(
    new Request(base + '/api/auth/profile', {
      method: 'POST',
      headers: { ...testHeaders(115), cookie: cookie2, 'content-type': 'application/json' },
      body: JSON.stringify({ stats: { minutes: 20, games: 1, quests: 4 }, joined: false }),
    }),
    { runtime: 'Test' }
  );
  assert.equal(profile.status, 200);
  const profileBody = await profile.json();
  assert.equal(profileBody.user.stats.minutes, 20);
  assert.equal(profileBody.user.stats.games, 3);
  assert.equal(profileBody.user.stats.quests, 4);
  assert.equal(profileBody.user.joined, false);

  const logout = await handleRequest(
    new Request(base + '/api/auth/logout', { method: 'POST', headers: { ...testHeaders(116), cookie: cookie2 } }),
    { runtime: 'Test' }
  );
  assert.equal(logout.status, 200);
  const afterLogout = await handleRequest(
    new Request(base + '/api/auth/me', { headers: { ...testHeaders(117), cookie: cookie2 } }),
    { runtime: 'Test' }
  );
  const afterLogoutBody = await afterLogout.json();
  assert.equal(afterLogoutBody.authenticated, false);

  const login3 = await handleRequest(
    new Request(base + '/api/auth/login', {
      method: 'POST',
      headers: { ...testHeaders(118), 'content-type': 'application/json' },
      body: JSON.stringify({ username, password }),
    }),
    { runtime: 'Test' }
  );
  assert.equal(login3.status, 200);
  const cookie3 = login3.headers.get('set-cookie').split(';')[0];
  const del = await handleRequest(
    new Request(base + '/api/auth/delete', { method: 'POST', headers: { ...testHeaders(119), cookie: cookie3 } }),
    { runtime: 'Test' }
  );
  assert.equal(del.status, 200);
  const gone = await handleRequest(
    new Request(base + '/api/auth/login', {
      method: 'POST',
      headers: { ...testHeaders(120), 'content-type': 'application/json' },
      body: JSON.stringify({ username, password }),
    }),
    { runtime: 'Test' }
  );
  assert.equal(gone.status, 404);
  assert.ok(regCookie);
});

test('sessions, device revoke, password change, recovery and cloud sync work', async () => {
  const base = 'https://cynthia.test';
  const username = 'cl' + Date.now().toString(36);
  const handle = username;
  const password = 'cloud-password-123';
  const headers = (ip, cookie, extra) => ({
    'cf-connecting-ip': '10.9.' + Math.floor(ip / 250) + '.' + (ip % 250),
    cookie,
    ...extra,
  });
  const reg = await handleRequest(
    new Request(base + '/api/auth/register', {
      method: 'POST',
      headers: headers(130, '', { 'content-type': 'application/json' }),
      body: JSON.stringify({ username, handle, password }),
    }),
    { runtime: 'Test' }
  );
  assert.equal(reg.status, 200);
  const cookie1 = reg.headers.get('set-cookie').split(';')[0];

  const login2 = await handleRequest(
    new Request(base + '/api/auth/login', {
      method: 'POST',
      headers: headers(131, '', { 'content-type': 'application/json' }),
      body: JSON.stringify({ username, password }),
    }),
    { runtime: 'Test' }
  );
  assert.equal(login2.status, 200);
  const cookie2 = login2.headers.get('set-cookie').split(';')[0];

  const sessions = await handleRequest(
    new Request(base + '/api/auth/sessions', { headers: headers(132, cookie1) }),
    { runtime: 'Test' }
  );
  assert.equal(sessions.status, 200);
  const sessBody = await sessions.json();
  assert.ok(sessBody.syncCode && sessBody.syncCode.startsWith('CYN-'));
  assert.equal(sessBody.sessions.length, 2);
  assert.equal(sessBody.sessions.filter((s) => s.current).length, 1);

  const revoke = await handleRequest(
    new Request(base + '/api/auth/sessions/revoke', {
      method: 'POST',
      headers: headers(133, cookie1, { 'content-type': 'application/json' }),
      body: JSON.stringify({ others: true }),
    }),
    { runtime: 'Test' }
  );
  assert.equal(revoke.status, 200);
  assert.equal((await revoke.json()).revoked, 1);
  const me2 = await handleRequest(
    new Request(base + '/api/auth/me', { headers: headers(134, cookie2) }),
    { runtime: 'Test' }
  );
  assert.equal((await me2.json()).authenticated, false);

  const syncPost = await handleRequest(
    new Request(base + '/api/sync', {
      method: 'POST',
      headers: headers(135, cookie1, { 'content-type': 'application/json' }),
      body: JSON.stringify({ data: { px_bookmarks: '[{"url":"https://example.com","title":"Ex"}]', px_theme: 'aurora' } }),
    }),
    { runtime: 'Test' }
  );
  assert.equal(syncPost.status, 200);
  const syncGet = await handleRequest(
    new Request(base + '/api/sync', { headers: headers(136, cookie1) }),
    { runtime: 'Test' }
  );
  const syncData = await syncGet.json();
  assert.equal(syncData.data.px_theme, 'aurora');
  assert.ok(syncData.data.px_bookmarks.includes('example.com'));

  const badPw = await handleRequest(
    new Request(base + '/api/auth/password', {
      method: 'POST',
      headers: headers(137, cookie1, { 'content-type': 'application/json' }),
      body: JSON.stringify({ currentPassword: 'wrong-password-x', newPassword: 'new-password-456' }),
    }),
    { runtime: 'Test' }
  );
  assert.equal(badPw.status, 401);

  const changePw = await handleRequest(
    new Request(base + '/api/auth/password', {
      method: 'POST',
      headers: headers(138, cookie1, { 'content-type': 'application/json' }),
      body: JSON.stringify({ currentPassword: password, newPassword: 'new-password-456' }),
    }),
    { runtime: 'Test' }
  );
  assert.equal(changePw.status, 200);

  const recovery = await handleRequest(
    new Request(base + '/api/auth/recovery', {
      method: 'POST',
      headers: headers(139, cookie1, { 'content-type': 'application/json' }),
      body: JSON.stringify({ password: 'new-password-456' }),
    }),
    { runtime: 'Test' }
  );
  assert.equal(recovery.status, 200);
  const recCode = (await recovery.json()).code;
  assert.ok(/^CYN-[A-Z0-9]{4}-[A-Z0-9]{4}-[A-Z0-9]{4}$/.test(recCode));

  const recover = await handleRequest(
    new Request(base + '/api/auth/recover', {
      method: 'POST',
      headers: headers(140, '', { 'content-type': 'application/json' }),
      body: JSON.stringify({ username, code: recCode, newPassword: 'recovered-password-789' }),
    }),
    { runtime: 'Test' }
  );
  assert.equal(recover.status, 200);
  const afterRecover = await handleRequest(
    new Request(base + '/api/auth/me', { headers: headers(141, cookie1) }),
    { runtime: 'Test' }
  );
  assert.equal((await afterRecover.json()).authenticated, false);

  const loginNew = await handleRequest(
    new Request(base + '/api/auth/login', {
      method: 'POST',
      headers: headers(142, '', { 'content-type': 'application/json' }),
      body: JSON.stringify({ username, password: 'recovered-password-789' }),
    }),
    { runtime: 'Test' }
  );
  assert.equal(loginNew.status, 200);
  const cookie3 = loginNew.headers.get('set-cookie').split(';')[0];

  const reuse = await handleRequest(
    new Request(base + '/api/auth/recover', {
      method: 'POST',
      headers: headers(143, '', { 'content-type': 'application/json' }),
      body: JSON.stringify({ username, code: recCode, newPassword: 'another-password-000' }),
    }),
    { runtime: 'Test' }
  );
  assert.equal(reuse.status, 400);

  const del = await handleRequest(
    new Request(base + '/api/auth/delete', {
      method: 'POST',
      headers: headers(144, cookie3, { 'content-type': 'application/json' }),
      body: '{}',
    }),
    { runtime: 'Test' }
  );
  assert.equal(del.status, 200);
});
