const assert = require('node:assert/strict');
const test = require('node:test');
const { loadContentScript } = require('./load-content-script');

const REEL_HEIGHT = 800;
const SHORTS_URL = 'https://www.youtube.com/shorts/abc123';
const FRAME_MS = 16; // macOS sends trackpad and Magic Mouse wheel events about once a frame

// Mirrors YouTube's #shorts-container scroll-snap box with one reel inside.
// jsdom has no layout or Element.scrollBy, so height is pinned and scrollBy
// records the programmatic steps.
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

// Dispatches wheel events at explicit timestamps so gesture gaps are
// deterministic: `stream(deltas)` sends one per frame after the last one.
function wheelDriver(window, target) {
  let now = 1000;
  const send = (deltaY, options = {}) => {
    const event = new window.WheelEvent('wheel', { deltaY, bubbles: true, cancelable: true, ...options });
    Object.defineProperty(event, 'timeStamp', { value: now });
    target.dispatchEvent(event);
    return event;
  };
  return {
    send,
    stream(deltas, options) {
      return deltas.map(dy => { now += FRAME_MS; return send(dy, options); });
    },
    pause(ms = 300) { now += ms; },
  };
}

async function loadShorts(t) {
  const { window, document } = await loadContentScript(t, { url: SHORTS_URL });
  const { container, reel } = addShortsContainer(document);
  return { container, wheel: wheelDriver(window, reel) };
}

const repeat = (n, dy) => Array(n).fill(dy);
// A flick: the finger accelerates, lifts, and momentum decays to nothing.
const FLICK = [4, 10, 20, 35, 50, 40, 30, 20, 12, 8, 5, 3, 2, 1, 1, 0.5, 0];

test('A light brush over Shorts is swallowed, and travel resets between gestures', async t => {
  const { container, wheel } = await loadShorts(t);
  assert.ok(wheel.stream(repeat(5, 5)).every(e => e.defaultPrevented));
  wheel.pause();
  wheel.stream(repeat(8, 5));
  assert.deepEqual(container.scrolls, [], '25px then 40px never adds up to a swipe');
});

test('A flick steps exactly one short, in its direction', async t => {
  const { container, wheel } = await loadShorts(t);
  assert.ok(wheel.stream(FLICK).every(e => e.defaultPrevented));
  assert.deepEqual(container.scrolls, [REEL_HEIGHT], 'momentum tail does not skip further');
  wheel.pause();
  wheel.stream(FLICK.map(dy => -dy));
  assert.deepEqual(container.scrolls, [REEL_HEIGHT, -REEL_HEIGHT]);
});

test('A long accelerating stroke still steps only one short', async t => {
  const { container, wheel } = await loadShorts(t);
  wheel.stream([5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55, 60, 40, 20, 10, 5, 2, 1, 0]);
  assert.deepEqual(container.scrolls, [REEL_HEIGHT]);
});

test('Swiping back during momentum steps back without waiting for it to stop', async t => {
  const { container, wheel } = await loadShorts(t);
  wheel.stream([60, ...repeat(40, 1), ...repeat(10, -12)]);
  assert.deepEqual(container.scrolls, [REEL_HEIGHT, -REEL_HEIGHT]);
});

test('A fresh stroke the same way during momentum steps again', async t => {
  const { container, wheel } = await loadShorts(t);
  wheel.stream([60, 40, 30, 20, 10, 5, 3, 2, 6, 12, 20, 30, 40]);
  assert.deepEqual(container.scrolls, [REEL_HEIGHT, REEL_HEIGHT]);
});

test('Line-mode wheels count each line as 16px', async t => {
  const { container, wheel } = await loadShorts(t);
  wheel.send(3, { deltaMode: 1 });
  assert.deepEqual(container.scrolls, []);
  wheel.send(1, { deltaMode: 1 });
  assert.deepEqual(container.scrolls, [REEL_HEIGHT]);
});

test('Wheels outside Shorts, ctrl+wheel zoom, and other sites are left alone', async t => {
  const { window, document, a } = await loadContentScript(t, { url: SHORTS_URL });
  const { container, reel } = addShortsContainer(document);
  assert.equal(wheelDriver(window, a).send(2).defaultPrevented, false);
  assert.equal(wheelDriver(window, reel).send(200, { ctrlKey: true }).defaultPrevented, false);
  assert.deepEqual(container.scrolls, []);

  const other = await loadContentScript(t, { url: 'https://example.com/shorts/abc123' });
  const shorts = addShortsContainer(other.document);
  assert.equal(wheelDriver(other.window, shorts.reel).send(2).defaultPrevented, false);
});
