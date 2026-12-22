import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { openRepo } from './repo.mjs';
import rule from './rules/own-work.mjs';

const ROOM = mkdtempSync(join(tmpdir(), 'own-work-'));
after(() => rmSync(ROOM, { recursive: true, force: true }));

const shelf = (files, messages = []) => ({ textFiles: Object.keys(files), read: (file) => files[file], commits: () => messages.map((message) => ({ hash: 'abc1234', message })) });
const found = (files, messages) => rule.run(shelf(files, messages)).map((hit) => hit.file);

function withList(names, run) {
  const path = join(ROOM, 'names.txt');
  writeFileSync(path, names);
  process.env.SAUCE_OUTSIDE_NAMES = path;
  try { return run(); } finally { delete process.env.SAUCE_OUTSIDE_NAMES; }
}

test('the repository as it stands is its own work', () => assert.deepEqual(rule.run(openRepo()), []));

test('the rule carries no list of its own', () => assert.doesNotMatch(openRepo().read('scripts/check/rules/own-work.mjs'), /[0-9a-f]{16}|createHash/));

test('a link to someone else\u2019s repository is caught wherever it is written; ours and a font licence are not', () => {
  assert.deepEqual(found({ 'README.md': 'See https://github.com/someone/their-skills for more.' }), ['README.md']);
  assert.deepEqual(found({ 'skills/sauce/SKILL.md': 'Run `npx skills add someone/their-skills`.' }), ['skills/sauce/SKILL.md']);
  assert.deepEqual(found({ 'skills/a/kit/x.js': "const home = 'https://raw.githubusercontent.com/someone/kit/main/a.css';" }), ['skills/a/kit/x.js']);
  assert.deepEqual(found({ 'README.md': 'git clone https://github.com/abundantbeing/sauce.git\nnpx skills add abundantbeing/sauce', 'showcase/a/type/OFL.txt': 'https://github.com/fonts/anton' }), []);
});

test('a credit phrase is caught in a guide, a document and a commit message', () => {
  for (const line of ['Inspired by a well-known kit.', 'This is a port of the grid.', 'Adapted from their guide.', 'Credit to the author.', 'Based on Otherkit.', 'Based on the work of others.', 'based on https://example.com']) {
    assert.deepEqual(found({ 'docs/design.md': line }), ['docs/design.md'], line);
    assert.deepEqual(found({}, [line]), ['commit abc1234'], line);
  }
});

test('ordinary uses of the same words pass', () => {
  for (const line of ['A size based on the column, not the window.', 'The ferry leaves the port of Bergen at 9.', 'Support of every screen.', 'A style based on Sauce tokens.', 'Commits are credited to their author.', 'An idea taken from the subject.']) {
    assert.deepEqual(found({ 'docs/design.md': line }), [], line);
  }
});

test('a private list keeps its names out, however they are spelled, and is never needed', () => {
  const files = { 'a.md': 'Like Other-Pack does.', 'b.md': 'Like other pack does.', 'c.md': 'Another pack of cards.' };
  assert.deepEqual(found(files), []);
  assert.deepEqual(withList('Other Pack\n\n', () => found(files)), ['a.md', 'b.md']);
  process.env.SAUCE_OUTSIDE_NAMES = join(ROOM, 'gone.txt');
  try { assert.deepEqual(found({}), ['SAUCE_OUTSIDE_NAMES']); } finally { delete process.env.SAUCE_OUTSIDE_NAMES; }
});
