import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { loop, attract } from './sauce-motion.js';

let frames, listeners, observers, clock, reduce;

beforeEach(() => {
  frames = new Map();
  listeners = {};
  observers = [];
  clock = 0;
  reduce = false;
  let id = 0;
  globalThis.window = { IntersectionObserver: true };
  globalThis.matchMedia = () => ({ matches: reduce });
  globalThis.document = {
    hidden: false,
    documentElement: { dataset: {} },
    addEventListener: (t, f) => { (listeners[t] ||= []).push(f); },
    removeEventListener: (t, f) => { listeners[t] = (listeners[t] || []).filter((g) => g !== f); },
  };
  globalThis.performance = { now: () => clock };
  globalThis.requestAnimationFrame = (f) => { frames.set(++id, f); return id; };
  globalThis.cancelAnimationFrame = (i) => frames.delete(i);
  globalThis.setTimeout = () => 0;
  globalThis.clearTimeout = () => {};
  globalThis.IntersectionObserver = class { constructor(cb) { this.cb = cb; observers.push(this); } observe() {} disconnect() {} };
});

function tick(ms) {
  clock += ms;
  const due = [...frames.values()];
  frames.clear();
  due.forEach((f) => f(clock));
}

function element() {
  const on = {};
  return { dataset: {}, addEventListener: (t, f) => { on[t] = f; }, removeEventListener: () => {}, fire: (t) => on[t] && on[t]() };
}

test('under reduced motion a loop stays asleep when its element scrolls in or the tab comes back', () => {
  reduce = true;
  let ran = 0;
  loop(() => { ran++; return true; }, { el: element() });
  observers[0].cb([{ isIntersecting: true }]);
  listeners.visibilitychange.forEach((f) => f());
  tick(20); tick(20); tick(20);
  assert.equal(ran, 0);
});

test('a loop asked to run under reduced motion still wakes when its element scrolls in', () => {
  reduce = true;
  let ran = 0;
  loop(() => { ran++; return false; }, { el: element(), evenWhenReduced: true });
  tick(20);
  observers[0].cb([{ isIntersecting: true }]);
  tick(20); tick(20);
  assert.ok(ran > 0);
});

test('under reduced motion a hero handed back by the visitor does not start playing', () => {
  reduce = true;
  let steps = 0;
  const hero = element();
  const a = attract(hero, () => { steps++; }, { every: 1000 });
  a.take();
  a.release();
  for (let i = 0; i < 10; i++) tick(500);
  assert.equal(steps, 0);
});

test('a stepping hero keeps to the clock when frames are slow', () => {
  let steps = 0;
  attract(element(), () => { steps++; }, { every: 4000 });
  for (let i = 0; i < 20; i++) tick(500);
  assert.equal(steps, 2);
});
