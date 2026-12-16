import { test } from 'node:test';
import assert from 'node:assert/strict';
import { shareBase } from './share-url.mjs';

test('the share card address is one clean absolute path whatever the base looks like', () => {
  for (const base of ['./brand/', 'brand/', '/brand/']) assert.equal(shareBase('https://skarv.example.com', base), 'https://skarv.example.com/brand/');
  assert.equal(shareBase('https://skarv.example.com/', '/brand/'), 'https://skarv.example.com/brand/');
  assert.equal(shareBase('https://example.com/studio', 'brand/'), 'https://example.com/studio/brand/');
  assert.equal(shareBase('', './brand/'), '');
});
