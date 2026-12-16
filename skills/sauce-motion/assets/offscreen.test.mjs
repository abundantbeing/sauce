import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { offscreen } from './sauce-motion.js';

const HERE = path.dirname(fileURLToPath(import.meta.url));

function el() {
  const attrs = new Set();
  return { attrs, toggleAttribute: (n, on) => (on ? attrs.add(n) : attrs.delete(n)), removeAttribute: (n) => attrs.delete(n) };
}

test('a marquee is marked off screen while out of view and cleared when it returns', () => {
  const m = el();
  let report;
  globalThis.window = { IntersectionObserver: true };
  globalThis.IntersectionObserver = class { constructor(cb) { report = cb; } observe() {} disconnect() {} };
  const stop = offscreen({ querySelectorAll: () => [m] });
  report([{ target: m, isIntersecting: false }]);
  assert.ok(m.attrs.has('data-offscreen'));
  report([{ target: m, isIntersecting: true }]);
  assert.ok(!m.attrs.has('data-offscreen'));
  report([{ target: m, isIntersecting: false }]);
  stop();
  assert.ok(!m.attrs.has('data-offscreen'));
});

test('the stylesheet pauses every animation inside an off-screen element', () => {
  const css = fs.readFileSync(path.join(HERE, 'sauce-motion.css'), 'utf8');
  assert.match(css, /\[data-offscreen\],\s*\[data-offscreen\] \*\s*\{[^}]*animation-play-state:\s*paused/);
});
