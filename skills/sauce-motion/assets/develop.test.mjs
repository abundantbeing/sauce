import { test } from 'node:test';
import assert from 'node:assert/strict';
import { developed, tone, START } from './develop.js';

test('a print develops shadows first and highlights last, as it does in the tray', () => {
  const early = START * 0.5;
  assert.ok(developed(0.05, early) > 0.4, 'the deep shadows are already up');
  assert.equal(developed(0.95, early), 0, 'the highlights are still bare paper');
  for (let t = 0; t <= 1; t += 0.05) assert.ok(developed(0.1, t) >= developed(0.6, t), `at ${t.toFixed(2)} a dark tone trails a light one`);
});

test('every tone starts as paper and ends at its own value', () => {
  for (const lum of [0, 0.25, 0.5, 0.75, 1]) {
    assert.equal(tone(lum, 0), 1);
    assert.ok(Math.abs(tone(lum, 1) - lum) < 1e-9);
  }
});

test('a tone only ever darkens as the print develops', () => {
  for (const lum of [0, 0.3, 0.7]) {
    let last = 1;
    for (let t = 0; t <= 1.0001; t += 0.02) { const v = tone(lum, t); assert.ok(v <= last + 1e-12); last = v; }
  }
});
