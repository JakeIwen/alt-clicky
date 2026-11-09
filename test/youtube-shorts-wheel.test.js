const assert = require('node:assert/strict');
const test = require('node:test');
const { loadContentScript } = require('./load-content-script');

const REEL_HEIGHT = 800;
const SHORTS_URL = 'https://www.youtube.com/shorts/abc123';

// Mirrors YouTube's #shorts-container scroll-snap box with one reel inside.
// jsdom has no layout or Element.scrollBy, so height is pinned and scrollBy
// records the programmatic advances.
function addShortsContainer(document) {
  const container = document.createElement('div');
  container.id = 'shorts-container';
  Object.defineProperty(container, 'clientHeight', { value: REEL_HEIGHT });
  container.scrolls = [];
  container.scrollBy = options => container.scrolls.push(options.top);
  const reel = document.createElement('div');
  container.append(reel);
  document.body.append(container);
  return { container, reel };
}

function wheel(window, target, deltaY, options = {}) {
  const event = new window.WheelEvent('wheel', { deltaY, bubbles: true, cancelable: true, ...options });
  target.dispatchEvent(event);
  return event;
}

const endGesture = window => new Promise(resolve => window.setTimeout(resolve, 300));

test('A light brush over Shorts is swallowed without advancing', async t => {
  const { window, document } = await loadContentScript(t, { url: SHORTS_URL });
  const { container, reel } = addShortsContainer(document);
  for (let i = 0; i < 5; i++) assert.ok(wheel(window, reel, 2).defaultPrevented);
  await endGesture(window);
  for (let i = 0; i < 5; i++) wheel(window, reel, 2);
  assert.deepEqual(container.scrolls, [], 'travel resets between gestures');
});

test('A deliberate swipe advances exactly one short per gesture, in its direction', async t => {
  const { window, document } = await loadContentScript(t, { url: SHORTS_URL });
  const { container, reel } = addShortsContainer(document);
  for (let i = 0; i < 20; i++) assert.ok(wheel(window, reel, 10).defaultPrevented);
  assert.deepEqual(container.scrolls, [REEL_HEIGHT], 'momentum tail does not skip further');
  await endGesture(window);
  wheel(window, reel, -100);
  assert.deepEqual(container.scrolls, [REEL_HEIGHT, -REEL_HEIGHT]);
});

test('Line-mode wheels count each line as 16px', async t => {
  const { window, document } = await loadContentScript(t, { url: SHORTS_URL });
  const { container, reel } = addShortsContainer(document);
  wheel(window, reel, 3, { deltaMode: 1 });
  assert.deepEqual(container.scrolls, []);
  wheel(window, reel, 1, { deltaMode: 1 });
  assert.deepEqual(container.scrolls, [REEL_HEIGHT]);
});

test('Wheels outside Shorts, ctrl+wheel zoom, and other sites are left alone', async t => {
  const { window, document, a } = await loadContentScript(t, { url: SHORTS_URL });
  const { container, reel } = addShortsContainer(document);
  assert.equal(wheel(window, a, 2).defaultPrevented, false);
  assert.equal(wheel(window, reel, 200, { ctrlKey: true }).defaultPrevented, false);
  assert.deepEqual(container.scrolls, []);

  const other = await loadContentScript(t, { url: 'https://example.com/shorts/abc123' });
  const shorts = addShortsContainer(other.document);
  assert.equal(wheel(other.window, shorts.reel, 2).defaultPrevented, false);
});
