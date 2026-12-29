// Open the active tab through the public Cynthia Browser deployment.
// Replace the origin below if you run your own copy of Cynthia Browser.
chrome.action.onClicked.addListener((tab) => {
  if (!tab.url || !/^https?:/i.test(tab.url)) return;
  chrome.tabs.create({
    url: 'https://cynthia-browser.crookshanksgamingyt.workers.dev/p/' + encodeURIComponent(tab.url),
  });
});
