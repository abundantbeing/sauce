import test from 'node:test';
import assert from 'node:assert/strict';
import { clockWaits } from './rules/test-clock.mjs';

test('a sleep on the real clock in test code is caught, by timer or by timers/promises', () => {
  assert.deepEqual(clockWaits('const wait = (ms) => new Promise((r) => setTimeout(r, ms));\n'), [1]);
  assert.deepEqual(clockWaits('run();\nsetInterval(tick, 16);\n'), [2]);
  assert.deepEqual(clockWaits("import { setTimeout as sleep } from 'node:timers/promises';\n"), [1]);
  assert.deepEqual(clockWaits("const t = await import('timers/promises');\n"), [1]);
});

test('a mocked clock, a zero delay and timers inside a served page pass', () => {
  assert.deepEqual(clockWaits("t.mock.timers.enable({ apis: ['setTimeout'] });\nsetTimeout(fn, 60);\n"), []);
  assert.deepEqual(clockWaits('setTimeout(fn);\nsetTimeout(fn, 0);\n'), []);
  assert.deepEqual(clockWaits('const page = `<script>setTimeout(() => done(), 200)<\\/script>`;\n'), []);
  assert.deepEqual(clockWaits("const said = 'from \"node:timers/promises\"';\n"), []);
});
