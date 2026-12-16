import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loader } from './sauce-motion.js';

function setup() {
  const listeners = {};
  globalThis.matchMedia = () => ({ matches: false });
  globalThis.document = { documentElement: { dataset: {} }, readyState: 'loading' };
  globalThis.sessionStorage = { getItem: () => null, setItem: () => {} };
  globalThis.addEventListener = (n, f) => { (listeners[n] ||= new Set()).add(f); };
  globalThis.removeEventListener = (n, f) => listeners[n]?.delete(f);
  const el = { dataset: {}, removed: false, remove() { this.removed = true; } };
  return { el, fire: (n) => [...(listeners[n] || [])].forEach((f) => f()), listeners };
}


test('a key or tap skips a shown loader straight to its exit and hands over partway through it', (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const { el, fire, listeners } = setup();
  const order = [];
  loader({ el, ready: new Promise(() => {}), showAfter: 5, minShow: 5000, leaveMs: 60, handover: 0.5, arrive: () => order.push('arrive') });
  t.mock.timers.tick(5);
  assert.equal(el.dataset.state, 'shown');
  fire('keydown');
  t.mock.timers.tick(0);
  assert.equal(el.dataset.state, 'leaving');
  t.mock.timers.tick(29);
  assert.deepEqual(order, []);
  t.mock.timers.tick(1);
  assert.deepEqual(order, ['arrive']);
  t.mock.timers.tick(29);
  assert.equal(el.removed, false);
  t.mock.timers.tick(1);
  assert.equal(el.removed, true);
  assert.equal(listeners.keydown.size, 0);
  assert.equal(listeners.pointerdown.size, 0);
});

test('a fast load never shows the loader and still hands over once', async (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const { el } = setup();
  let arrived = 0;
  await loader({ el, ready: Promise.resolve(), showAfter: 50, arrive: () => arrived++ });
  assert.equal(el.removed, true);
  assert.notEqual(el.dataset.state, 'shown');
  assert.equal(arrived, 1);
});
