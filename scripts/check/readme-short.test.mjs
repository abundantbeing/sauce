import { test } from 'node:test';
import assert from 'node:assert/strict';
import rule, { LIMITS } from './rules/readme-short.mjs';

const PICTURE = 'docs/readme/styles.webp';
const SHOWN = `# Sauce\n\n<img src="${PICTURE}">\n\n## Apps and dashboards\n\nSee [the styles](docs/styles.md).\n`;

function said(text, files = [PICTURE, 'docs/styles.md', 'docs/evals.md']) {
  return rule.run({ files, read: () => text }).map((issue) => issue.message);
}

test('a README that grew past one pass is caught', () => {
  assert.match(said(SHOWN + 'line\n'.repeat(LIMITS.lines))[0], /lines; 150 at most/);
  assert.match(said(SHOWN + 'x'.repeat(LIMITS.bytes))[0], /bytes/);
});

test('a second section about dashboards is caught and named', () => {
  assert.match(said(`${SHOWN}\n## Dashboards that start with a question\n`)[0], /"Dashboards that start with a question"/);
});

test('a picture made for the README but not shown, and a docs page nobody is led to, are caught', () => {
  assert.deepEqual(said('# Sauce\n'), [`does not show ${PICTURE}`, 'leads nobody to docs/styles.md']);
});

test('a volume with no picture in the README is caught', () => {
  assert.deepEqual(said(SHOWN, [PICTURE, 'showcase/volume-2/index.html']), ['shows no picture of showcase/volume-2/']);
});

test('a short README with one dashboards section passes', () => {
  assert.deepEqual(said(SHOWN), []);
});
