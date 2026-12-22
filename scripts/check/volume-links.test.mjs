import { test } from 'node:test';
import assert from 'node:assert/strict';
import { openRepo } from './repo.mjs';
import rule from './rules/volume-links.mjs';

function altered(file, change) {
  const repo = openRepo();
  return { ...repo, read: path => path === file ? change(repo.read(path)) : repo.read(path) };
}

test('both galleries close over their local Pages assets', () => {
  assert.deepEqual(rule.run(openRepo()), []);
});

test('a root-relative site link cannot escape the project Pages prefix', () => {
  const issues = rule.run(altered('index.html', page => page.replace('href="showcase/volume-1/sites/switchyard/index.html"', 'href="/sites/switchyard/"')));
  assert.ok(issues.some(issue => issue.message.includes('not portable')));
});

test('a missing tile from the gallery still fails if its files exist', () => {
  const issues = rule.run(altered('index.html', page => page.replace('src="showcase/volume-1/previews/pigment.webp"', 'src="showcase/volume-1/previews/tide.webp"')));
  assert.ok(issues.some(issue => issue.message.includes('missing the entry or the preview of pigment')));
});

test('a dashboard dropped from its gallery fails, and so does one in no list', () => {
  const page = 'showcase/volume-2/index.html';
  assert.ok(rule.run(altered(page, html => html.replaceAll('href="sites/deck/"', 'href="sites/pass/"'))).some(issue => issue.message.includes('the preview of deck')));
  const repo = openRepo();
  const extra = { ...repo, files: [...repo.files, 'showcase/volume-2/sites/attic/style.css'], read: path => path.endsWith('attic/style.css') ? '' : repo.read(path) };
  assert.ok(rule.run(extra).some(issue => issue.message.includes('sites/attic is in no list')));
});
