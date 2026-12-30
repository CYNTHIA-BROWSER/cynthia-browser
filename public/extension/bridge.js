// Content script bridge between Cynthia Browser pages and the companion background.
(function () {
  const VERSION = '1.1.0';
  function sendToPage(payload) {
    try {
      window.postMessage(Object.assign({ source: 'cynthia-extension' }, payload), '*');
    } catch (e) {}
  }
  function announce() {
    sendToPage({ type: 'ready', version: VERSION });
  }
  window.addEventListener('message', function (ev) {
    if (ev.source !== window) return;
    const d = ev.data;
    if (!d || d.source !== 'cynthia-page') return;
    if (d.type === 'ping') {
      announce();
      return;
    }
    if (d.type === 'google-status' || d.type === 'google-sync') {
      const msgType = d.type === 'google-status' ? 'google-status' : 'google-sync';
      try {
        chrome.runtime.sendMessage({ type: msgType }).then(
          function (status) {
            sendToPage({
              type: d.type === 'google-status' ? 'google-status' : 'google-sync-result',
              status: status || { ok: false, extension: true },
              userInitiated: !!d.userInitiated,
            });
          },
          function () {
            sendToPage({ type: d.type === 'google-status' ? 'google-status' : 'google-sync-result', status: { ok: false, extension: true } });
          }
        );
      } catch (e) {
        sendToPage({ type: d.type === 'google-status' ? 'google-status' : 'google-sync-result', status: { ok: false, extension: true } });
      }
      return;
    }
    if (d.type === 'google-login') {
      try {
        chrome.runtime.sendMessage({ type: 'google-login' }).then(
          function (r) {
            sendToPage({ type: 'google-login-opened', ok: !!(r && r.ok) });
          },
          function () {
            sendToPage({ type: 'google-login-opened', ok: false });
          }
        );
      } catch (e) {
        sendToPage({ type: 'google-login-opened', ok: false });
      }
    }
  });
  try {
    chrome.runtime.onMessage.addListener(function (msg) {
      if (msg && msg.type === 'google-synced') {
        sendToPage({ type: 'google-synced', status: msg.status, fresh: !!msg.fresh });
      }
    });
  } catch (e) {}
  announce();
  setTimeout(announce, 200);
})();
