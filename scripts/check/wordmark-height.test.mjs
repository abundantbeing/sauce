import test from 'node:test';
import assert from 'node:assert/strict';
import rule from './rules/wordmark-height.mjs';

const svg = (letter) => `<svg xmlns="http://www.w3.org/2000/svg"><path fill="#F2A541" d="M299 14Q229 14 220 -300Q240 -674 299 -674Z"/>${letter}</svg>`;
const repoOf = (files) => ({ textFiles: Object.keys(files), read: (file) => files[file] });

test('a wordmark whose a stops short of the S fails, and one fitted to the S passes', () => {
  const short = '<path fill="#1D1D1F" d="M748 14Q708 14 700 -300L720 -542L760 -542Z"/>';
  const fitted = '<path fill="#1D1D1F" transform="matrix(1.0927691 0 0 1.2374078 -54.7336 -3.3237)" d="M748 14Q708 14 700 -300L720 -542L760 -542Z"/>';
  const [failure] = rule.run(repoOf({ 'docs/brand/old.svg': svg(short) }));
  assert.equal(failure.file, 'docs/brand/old.svg');
  assert.match(failure.message, /the a stops 132 units under the top of the S/);
  assert.deepEqual(rule.run(repoOf({ 'docs/brand/new.svg': svg(fitted) })), []);
});

test('a mark with the S alone, and files that do not draw the S, are left alone', () => {
  assert.deepEqual(rule.run(repoOf({ 'docs/brand/mark.svg': svg(''), 'README.md': 'M748 14Q708 14', 'notes.svg': '<svg><path d="M748 14Q708 14 0 0Z"/></svg>' })), []);
});
