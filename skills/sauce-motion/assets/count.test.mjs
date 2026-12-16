import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { countTo } from './sauce-motion.js';

let frames, observers, clock, reduce;

beforeEach(() => {
  frames = [];
  observers = [];
  clock = 0;
  reduce = false;
  globalThis.window = { IntersectionObserver: true };
  globalThis.matchMedia = () => ({ matches: reduce });
  globalThis.document = { documentElement: { dataset: {} } };
  globalThis.performance = { now: () => clock };
  globalThis.requestAnimationFrame = (f) => { frames.push(f); return frames.length; };
  globalThis.IntersectionObserver = class {
    constructor(cb, opts) { this.cb = cb; this.opts = opts; this.on = true; observers.push(this); }
    observe() {}
    disconnect() { this.on = false; }
  };
});

const enter = (o) => o.on && o.cb([{ isIntersecting: true }]);

function run(ms) {
  clock += ms;
  const due = frames;
  frames = [];
  due.forEach((f) => f(clock));
}

const figure = (text) => ({ textContent: text });

test('the final figure stays in the markup until the figure nears the screen', () => {
  const el = figure('1,240');
  countTo(el, 1240);
  assert.equal(el.textContent, '1,240');
  enter(observers[0]);
  assert.equal(el.textContent, '0');
});

test('the count ends on the figure exactly as written when no value is given', () => {
  const el = figure('98.6%');
  countTo(el, undefined, { decimals: 1 });
  enter(observers[0]);
  enter(observers[1]);
  run(0);
  run(700);
  assert.notEqual(el.textContent, '98.6%');
  run(800);
  assert.equal(el.textContent, '98.6%');
});

test('reduced motion and an empty element both show the final value at once', () => {
  reduce = true;
  const still = figure('');
  countTo(still, 42);
  assert.equal(still.textContent, '42');
  assert.equal(observers.length, 0);
  reduce = false;
  const empty = figure('');
  countTo(empty, 7);
  assert.equal(empty.textContent, '7');
});

test('a figure that cannot be read is left alone', () => {
  const el = figure('soon');
  countTo(el);
  assert.equal(el.textContent, 'soon');
  assert.equal(observers.length, 0);
});
