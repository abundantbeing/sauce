import { test } from 'node:test';
import assert from 'node:assert/strict';
import { openRepo } from './repo.mjs';
import rule, { admission } from './rules/says-invented.mjs';

function sites(lines) {
  const files = Object.fromEntries(Object.entries(lines).map(([name, line]) => [`showcase/${name}/index.html`, `<body><main><p>An invented hero</p></main><footer><p>${line}</p></footer></body>`]));
  return rule.run({ textFiles: Object.keys(files), read: (file) => files[file] }).map((issue) => `${issue.file} ${issue.message}`);
}

test('every demo says its business is invented, each in its own words', () => {
  assert.deepEqual(rule.run(openRepo()), []);
});

test('a footer that keeps quiet is caught, even when the page says it elsewhere', () => {
  assert.match(sites({ tern: 'Tern, 14 Quay Street' })[0], /tern.*never says/);
});

test('the same sentence pasted with another name is caught', () => {
  assert.match(sites({ tern: 'Tern is an invented cafe.', 'low-tide': 'Low Tide is an invented cafe.' })[0], /low-tide.*same words as showcase\/tern/);
  assert.deepEqual(sites({ tern: 'Tern is an invented cafe.', 'low-tide': 'A made-up bar. Nobody pours here.' }), []);
});

test('the words are found inside the footer whatever wraps them', () => {
  assert.equal(admission('<footer><div><small>A fictional\n  studio.</small></div></footer>'), 'A fictional studio.');
  assert.equal(admission('<p>Invented</p><footer></footer>'), undefined);
});
