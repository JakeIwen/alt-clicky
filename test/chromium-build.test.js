const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { execFileSync } = require('node:child_process');
const { chromiumManifest } = require('../scripts/build-chromium');

const ROOT = path.join(__dirname, '..');

test('Chromium build adds the dashboard override and retains its service worker', () => {
  const manifest = JSON.parse(fs.readFileSync(path.join(ROOT, 'manifest.json'), 'utf8'));
  const built = chromiumManifest(manifest);
  assert.equal(built.chrome_url_overrides.newtab, 'newtab.html');
  assert.ok(built.permissions.includes('webNavigation'));
  assert.equal(built.background.service_worker, 'background.js');
  assert.equal(built.background.scripts, undefined);
  assert.equal(manifest.chrome_url_overrides, undefined);
});

test('only the staged Chromium page loads the Chromium handover', () => {
  execFileSync(process.execPath, [path.join(ROOT, 'scripts/build-chromium.js')]);
  const source = fs.readFileSync(path.join(ROOT, 'newtab.html'), 'utf8');
  const staged = fs.readFileSync(path.join(ROOT, 'chromium-dist/newtab.html'), 'utf8');
  assert.doesNotMatch(source, /src="newtab-chromium\.js"/);
  assert.match(staged, /src="newtab-chromium\.js"/);
  assert.ok(staged.indexOf('newtab-navigation-rules.js') < staged.indexOf('newtab-chromium.js'));
  assert.ok(staged.indexOf('newtab-chromium.js') < staged.indexOf('newtab.js'));
});

function loadPage() {
  const listeners = {};
  const calls = [];
  const webNavigation = {};
  for (const name of ['onCommitted', 'onHistoryStateUpdated', 'onReferenceFragmentUpdated']) {
    webNavigation[name] = { addListener: fn => { listeners[name] = fn; } };
  }
  const chrome = { tabs: { getCurrent: async () => ({ id: 1 }) }, webNavigation };
  const context = vm.createContext({ chrome, browser: {}, location: { replace: url => calls.push(url) } });
  for (const file of ['dashboard-url.js', 'newtab-navigation-rules.js', 'newtab-chromium.js']) {
    vm.runInContext(fs.readFileSync(path.join(ROOT, file), 'utf8'), context, { filename: file });
  }
  assert.equal(Object.keys(listeners).length, 3);
  return { listeners, calls };
}

test('each Chromium event hands over only the dashboard frame in the current tab', async () => {
  for (const name of ['onCommitted', 'onHistoryStateUpdated', 'onReferenceFragmentUpdated']) {
    const { listeners, calls } = loadPage();
    const navigate = listeners[name];
    await navigate({ tabId: 1, frameId: 0, parentFrameId: -1, url: 'http://example.com/' });
    await navigate({ tabId: 2, frameId: 7, parentFrameId: 0, url: 'http://example.com/' });
    await navigate({ tabId: 1, frameId: 8, parentFrameId: 7, url: 'http://example.com/' });
    for (const url of ['about:blank', 'http://vanpi:8788/', 'http://vanpi:8788/#']) {
      await navigate({ tabId: 1, frameId: 7, parentFrameId: 0, url });
    }
    await navigate({ tabId: 1, frameId: 7, parentFrameId: 0, url: 'http://vanpi:8788/#backups' });
    assert.deepEqual(calls, ['http://vanpi:8788/#backups']);
  }
});

test('only the first qualifying Chromium event replaces the page', async () => {
  const { listeners, calls } = loadPage();
  await Promise.all([
    listeners.onCommitted({ tabId: 1, frameId: 7, parentFrameId: 0, url: 'http://example.com/first' }),
    listeners.onHistoryStateUpdated({ tabId: 1, frameId: 7, parentFrameId: 0, url: 'http://example.com/second' }),
  ]);
  assert.deepEqual(calls, ['http://example.com/first']);
});
