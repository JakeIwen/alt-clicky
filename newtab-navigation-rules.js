// The frame commits about:blank before its src is set. A bare hash is root.
function isDashboardFrameNavigation(details) {
  return details.frameId !== 0 && details.parentFrameId === 0 && /^https?:/.test(details.url) &&
    details.url.replace(/#$/, '') !== DASHBOARD_URL;
}

const DASHBOARD_NAVIGATION_EVENTS = [
  'onCommitted', 'onHistoryStateUpdated', 'onReferenceFragmentUpdated',
];
