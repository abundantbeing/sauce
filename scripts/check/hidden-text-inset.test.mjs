import { test } from 'node:test';
import assert from 'node:assert/strict';
import rule, { hiddenRules } from './rules/hidden-text-inset.mjs';

const repo = (text) => ({ textFiles: ['a.css'], read: () => text });

test('a hidden class with no place of its own is caught, with its line', () => {
  const [found] = rule.run(repo('body{margin:0}\n\n.nav .sr-only {\n  position: absolute;\n  width: 1px;\n}'));
  assert.equal(found.line, 3);
  assert.match(found.message, /\.nav \.sr-only/);
});

test('one that sets its place passes, inside a media query too', () => {
  assert.deepEqual(rule.run(repo('@media (min-width:1px){.visually-hidden{position:absolute;inset:0 auto auto 0}}')), []);
});

test('two names on one rule are read once, and a class used in the page is not a rule', () => {
  assert.equal(hiddenRules('.sr-only,.visually-hidden{position:absolute}').length, 1);
  assert.equal(hiddenRules('.sr-only').length, 0);
});

test('a long page of plain text is read in one pass', () => {
  const started = performance.now();
  rule.run(repo(`${'M10 10 L20 20 '.repeat(400000)}.sr-only{position:absolute;top:0;left:0}`));
  assert.ok(performance.now() - started < 1000);
});
