/**
 * Curated tracker / ad host blocklist for Cynthia Browser's built-in blocker.
 * Kept intentionally compact (no EasyList-sized rules) so it fits in a Worker
 * bundle and in the per-page runtime script.
 */
export const TRACKER_HOSTS = [
  // Google ads & analytics
  'doubleclick.net', 'googleadservices.com', 'googlesyndication.com', 'googletagmanager.com',
  'googletagservices.com', 'google-analytics.com', 'analytics.google.com', 'adservice.google.com',
  'pagead2.googlesyndication.com', 'partner.googleadservices.com', 'adclick.g.doubleclick.net',
  'stats.g.doubleclick.net', 'ssl.google-analytics.com', 'app-measurement.com', 'firebaseinstallations.googleapis.com',
  // Meta / Facebook
  'connect.facebook.net', 'pixel.facebook.com', 'an.facebook.com', 'graph.facebook.com',
  // Amazon ads
  'amazon-adsystem.com', 'assoc-amazon.com', 'amazonadserver.com',
  // Ad exchanges, SSPs, DMPs
  'criteo.com', 'criteo.net', 'gum.criteo.com', 'dis.criteo.com', 'taboola.com', 'outbrain.com',
  'outbrainimg.com', 'mgid.com', 'revcontent.com', 'zergnet.com', 'adskeeper.com', 'media.net',
  'contextweb.com', 'pubmatic.com', 'rubiconproject.com', 'openx.net', 'appnexus.com', 'adnxs.com',
  'casalemedia.com', 'indexww.com', 'adsrvr.org', 'thetradedesk.com', 'demdex.net', 'everesttech.net',
  'omtrdc.net', '2o7.net', 'scorecardresearch.com', 'quantserve.com', 'quantcount.com', 'bluekai.com',
  'krxd.net', 'exelator.com', 'bidswitch.net', 'sharethrough.com', 'spotxchange.com', 'teads.tv',
  'smartadserver.com', 'adform.net', '33across.com', 'adroll.com', 'nextroll.com', 'doubleverify.com',
  'adsafeprotected.com', 'moatads.com', 'integralads.com', 'yieldmo.com', 'sovrn.com', 'lijit.com',
  'tremorhub.com', 'telaria.com', 'innovid.com', 'spotx.tv', 'springserve.com', 'freewheel.tv',
  'stickyadstv.com', 'simpli.fi', 'zeotap.com', 'id5-sync.com', 'crwdcntrl.net', 'agkn.com',
  'mathtag.com', 'turn.com', 'tapad.com', 'adsymptotic.com', 'liadm.com', 'rlcdn.com',
  // Analytics, session replay, heatmaps
  'hotjar.com', 'hotjar.io', 'fullstory.com', 'mixpanel.com', 'mxpnl.com', 'segment.com',
  'segment.io', 'amplitude.com', 'heap.io', 'heapanalytics.com', 'statcounter.com', 'clicktale.net',
  'crazyegg.com', 'mouseflow.com', 'luckyorange.com', 'clarity.ms', 'newrelic.com', 'nr-data.net',
  'bugsnag.com', 'loggly.com', 'sumologic.com', 'kissmetrics.com', 'optimizely.com', 'vwo.com',
  'visualwebsiteoptimizer.com', 'bounceexchange.com', 'contentsquare.net', 'decibelinsight.net',
  'quantummetric.com', 'dynatrace.com', 'ruxitagent.com', 'appdynamics.com', 'inspectlet.com',
  // Social pixels
  'ct.pinterest.com', 'analytics.pinterest.com', 'ads-twitter.com', 'static.ads-twitter.com',
  'analytics.twitter.com', 'px.ads.linkedin.com', 'ads.linkedin.com', 'snap.licdn.com',
  'sc-static.net', 'tr.snapchat.com', 'analytics.tiktok.com', 'alb.reddit.com', 'pixel.reddit.com',
  // Other networks & pop-ups
  'adtech.yahooinc.com', 'ads.yahoo.com', 'mc.yandex.ru', 'metrika.yandex.ru', 'top-fwz1.mail.ru',
  'popads.net', 'popcash.net', 'propellerads.com', 'adcash.com', 'onclickads.net', 'clickadu.com',
  'hilltopads.net', 'exoclick.com', 'trafficjunky.com', 'juicyads.com', 'plugrush.com',
  'adnium.com', 'trafficstars.com', 'adsterra.com', 'clickaine.com', 'adspyglass.com',
];

// Hosts owned by major platforms where only a few specific paths are trackers.
export const TRACKER_PATH_RULES = [
  { host: 'facebook.com', path: /^\/tr(\/|\?|$)/i },
  { host: 'www.facebook.com', path: /^\/tr(\/|\?|$)/i },
  { host: 'google.com', path: /^\/(?:pagead|ads|adservice|async\/ads)/i },
  { host: 'www.google.com', path: /^\/(?:pagead|ads|adservice|async\/ads)/i },
  { host: 'youtube.com', path: /^\/(?:pagead|ptracking|api\/stats\/ads)/i },
  { host: 'www.youtube.com', path: /^\/(?:pagead|ptracking|api\/stats\/ads)/i },
  { host: 'linkedin.com', path: /^\/px(\/|\?|$)/i },
  { host: 'www.linkedin.com', path: /^\/px(\/|\?|$)/i },
];

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/** Regex source matched against a bare hostname (subdomains included). */
export const TRACKER_HOST_REGEX_SOURCE = `(?:^|\\.)(?:${TRACKER_HOSTS.map(escapeRegex).join('|')})$`;

export const TRACKER_HOST_REGEX_FLAGS = 'i';

const TRACKER_HOST_SET = new Set(TRACKER_HOSTS.map((h) => h.toLowerCase()));
const TRACKER_PATH_MAP = new Map();
for (const rule of TRACKER_PATH_RULES) {
  const list = TRACKER_PATH_MAP.get(rule.host) || [];
  list.push(rule.path);
  TRACKER_PATH_MAP.set(rule.host, list);
}

/** Suffix walk against a compiled Set: O(labels) instead of a 150-branch regex. */
function hostMatchesTracker(host) {
  let h = host;
  while (h) {
    if (TRACKER_HOST_SET.has(h)) return true;
    const dot = h.indexOf('.');
    if (dot < 0) break;
    h = h.slice(dot + 1);
  }
  return false;
}

export function isTrackerUrl(input) {
  let url;
  try {
    url = input instanceof URL ? input : new URL(String(input));
  } catch {
    return false;
  }
  if (url.protocol !== 'http:' && url.protocol !== 'https:') return false;
  const host = url.hostname.toLowerCase();
  if (hostMatchesTracker(host)) return true;
  const rules = TRACKER_PATH_MAP.get(host);
  if (rules) {
    for (const re of rules) if (re.test(url.pathname)) return true;
  }
  return false;
}
