import { test } from 'node:test';
import assert from 'node:assert/strict';
import { tally } from './tally.mjs';

test('a run with no FAIL adds nothing to its line', () => {
  assert.equal(tally([]), '');
});

test('a failing run names each rule once, with a count when it repeats', () => {
  assert.equal(tally([{ rule: 'nav-contrast' }, { rule: 'under-rail' }, { rule: 'nav-contrast' }]), ' [nav-contrast x2, under-rail]');
});
