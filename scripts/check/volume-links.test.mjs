import { test } from 'node:test';
import assert from 'node:assert/strict';
import { openRepo } from './repo.mjs';
import rule from './rules/volume-links.mjs';

function altered(file, change) {
  const repo = openRepo();
  return { ...repo, read: path => path === file ? change(repo.read(path)) : repo.read(path) };
}

test('the ten-site gallery closes over its local Pages assets', () => {
  assert.deepEqual(rule.run(openRepo()), []);
});

test('a root-relative site link cannot escape the project Pages prefix', () => {
  const issues = rule.run(altered('index.html', page => page.replace('href="showcase/volume-1/sites/switchyard/index.html"', 'href="/sites/switchyard/"')));
  assert.ok(issues.some(issue => issue.message.includes('not portable')));
});

test('a missing tile from the gallery still fails if its files exist', () => {
  const issues = rule.run(altered('index.html', page => page.replace('src="showcase/volume-1/previews/pigment.webp"', 'src="showcase/volume-1/previews/tide.webp"')));
  assert.ok(issues.some(issue => issue.message.includes('missing Volume 1 entry or preview for pigment')));
});
