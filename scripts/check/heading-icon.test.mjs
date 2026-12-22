import { test } from 'node:test';
import assert from 'node:assert/strict';
import { looseIcons } from './rules/heading-icon.mjs';

const RESET = 'img, svg { display: block }';
const INLINE = '.arrow { display: inline-block; }';
const HELD = '<h2><a href="x">Eight first <span>questions<svg class="arrow"></svg></span></a></h2>';
const LOOSE = '<h2><a href="x">Eight first questions<svg class="arrow"></svg></a></h2>';

test('an icon that can fall away from the last word of a heading is caught', () => {
  assert.equal(looseIcons(LOOSE, INLINE).length, 1);
  assert.match(looseIcons(LOOSE, INLINE)[0].why, /one span/);
});

test('an icon that a reset turned into a block is caught even beside its word', () => {
  assert.match(looseIcons(HELD, RESET)[0].why, /inline-block/);
});

test('an icon held to its word, a drawn name and a heading with no icon are left alone', () => {
  assert.deepEqual(looseIcons(HELD, `${RESET}\n${INLINE}`), []);
  assert.deepEqual(looseIcons(HELD, INLINE), []);
  assert.deepEqual(looseIcons('<h1><span class="unseen">Drawn, not typed</span><svg class=""></svg></h1>', RESET), []);
  assert.deepEqual(looseIcons('<h3>Plain</h3><svg></svg>', RESET), []);
});
