import { test } from 'node:test';
import assert from 'node:assert/strict';
import { damp, win } from './sauce-motion.js';

const close = (a, b) => assert.ok(Math.abs(a - b) < 1e-9, `${a} is not ${b}`);

test('damp moves the same distance for the same time whatever the frame rate', () => {
  let at60 = 0, at144 = 0;
  for (let i = 0; i < 60; i++) at60 = damp(at60, 100, 0.12, 1 / 60);
  for (let i = 0; i < 144; i++) at144 = damp(at144, 100, 0.12, 1 / 144);
  close(at60, at144);
});

test('damp covers about 63 percent of the gap in one time constant', () => {
  close(damp(0, 1, 0.1, 0.1), 1 - Math.exp(-1));
});

test('damp clamps a long gap so a returning tab does not leap', () => {
  close(damp(0, 1, 0.12, 5), damp(0, 1, 0.12, 0.1));
  assert.equal(damp(3, 9, 0.12, -1), 3);
});

test('damp with no time constant lands on the target', () => {
  assert.equal(damp(0, 7, 0, 1 / 60), 7);
});

test('win maps a progress onto its own window', () => {
  assert.equal(win(0.1, 0.2, 0.6), 0);
  close(win(0.4, 0.2, 0.6), 0.5);
  assert.equal(win(0.9, 0.2, 0.6), 1);
});

test('win with an empty window steps at its end', () => {
  assert.equal(win(0.49, 0.5, 0.5), 0);
  assert.equal(win(0.5, 0.5, 0.5), 1);
});
