// A frame's history entry can remain even after the page replaces itself.
const currentTab = chrome.tabs.getCurrent();
let handoverClaimed = false;
async function onChromiumFrameNavigation(details) {
  if (!isDashboardFrameNavigation(details)) return;
  const tab = await currentTab;
  if (!tab || details.tabId !== tab.id || handoverClaimed) return;
  handoverClaimed = true;
  location.replace(details.url);
}
for (const event of DASHBOARD_NAVIGATION_EVENTS) {
  chrome.webNavigation[event].addListener(onChromiumFrameNavigation, { url: [{ schemes: ['http', 'https'] }] });
}
