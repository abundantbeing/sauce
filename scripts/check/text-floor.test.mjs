import test from 'node:test';
import assert from 'node:assert/strict';
import rule, { smallest } from './rules/text-floor.mjs';

const repo = (css, file = 'skills/sauce-x/kit/x.css') => ({ textFiles: [file], read: () => css });

test('the smallest size a declaration can reach is read, whichever way it is written', () => {
  assert.equal(smallest('font-size', '11px'), 11);
  assert.equal(smallest('font-size', '.62rem'), 0.62 * 16);
  assert.equal(smallest('font', "500 0.62rem/1 ui-monospace, 'SF Mono'"), 0.62 * 16);
  assert.equal(smallest('font-size', 'clamp(.8125rem, .79rem + .1vw, .875rem)'), 13);
  assert.equal(smallest('font-size', 'max(12px, calc(14 * var(--u)))'), null);
  assert.equal(smallest('font-size', 'max(12px, 1.1vw)'), 12);
  assert.equal(smallest('font', '600 13px/1 var(--f-text)'), 13);
  assert.equal(smallest('font-size', '.5em'), null);
});

test('text under 12px fails in a kit and names the size, and 12px passes', () => {
  assert.match(rule.run(repo('.cap { font: 500 9px/1 mono; }'))[0].message, /9px/);
  assert.equal(rule.run(repo('.a { color: red; font-size: 11px; }')).length, 1);
  assert.equal(rule.run(repo('.cap { font: 500 12px/1 mono; font-size: .75rem; }')).length, 0);
  assert.equal(rule.run(repo('.cap { font-size: 9px; }', 'showcase/x/site.css')).length, 0);
});
