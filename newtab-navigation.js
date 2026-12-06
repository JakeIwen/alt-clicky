// Firefox hands the frame's first navigation to the tab so its URL is visible.
const NEW_TAB_URL = browser.runtime.getURL('newtab.html');

async function onFrameNavigation(details) {
  if (!isDashboardFrameNavigation(details)) return;
  const tab = await browser.tabs.get(details.tabId).catch(() => null);
  if (!tab || tab.url !== NEW_TAB_URL) return;
  // loadReplace drops the blank new tab from history, so Back leaves the tab.
  await browser.tabs.update(details.tabId, { url: details.url, loadReplace: true });
}

for (const event of DASHBOARD_NAVIGATION_EVENTS) {
  browser.webNavigation[event].addListener(onFrameNavigation, { url: [{ schemes: ['http', 'https'] }] });
}
