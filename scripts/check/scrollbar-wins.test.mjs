import { test } from 'node:test';
import assert from 'node:assert/strict';
import { overruled } from './rules/scrollbar-wins.mjs';

const said = (css) => overruled(css).map((m) => m[0]);

test('a standard colour in the open switches the drawn bar off', () => {
  assert.deepEqual(said(':root { scrollbar-color: red blue; } ::-webkit-scrollbar { width: 9px; }'), ['scrollbar-color: red blue']);
  assert.deepEqual(said('pre { scrollbar-width: thin; }'), ['scrollbar-width: thin']);
});

test('the same line inside the fallback is left alone', () => {
  assert.deepEqual(said('@supports not selector(::-webkit-scrollbar) { :root { scrollbar-color: red blue; scrollbar-width: thin; } }'), []);
  assert.deepEqual(said('@supports not selector(::-webkit-scrollbar) { a { color: red; } } b { scrollbar-width: thin; }'), ['scrollbar-width: thin']);
});

test('hiding the bar and handing it back to the system are allowed', () => {
  assert.deepEqual(said('.has-rail { scrollbar-width: none; } :root { scrollbar-width: auto; scrollbar-color: auto; }'), []);
});
