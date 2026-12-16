import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import rule from './rules/proof-sheet-fixtures.mjs';

test('examples cannot silently disappear or claim an unverified result', (t) => {
  const root = mkdtempSync(join(tmpdir(), 'sauce-proof-lint-'));
  t.after(() => rmSync(root, { force: true, recursive: true }));
  const file = 'skills/sauce-reduce/examples/firing.proof.json';
  const manifest = join(root, 'firing.proof.json');
  const repo = { files: [file], path: () => manifest };
  assert.match(rule.run({ files: [] })[0].message, /missing a proof sheet example/);
  const review = { version: 1, title: 'Firing', scope: 'Queue', findings: [
    { label: 'Queue', status: 'Change', basis: 'Inferred', location: '/queue', observation: 'May overflow.',
      next: 'Capture the short viewport.', check: 'Read the labels.' },
  ] };
  writeFileSync(manifest, JSON.stringify(review));
  assert.match(rule.run(repo)[0].message, /stay Unverified/);
  review.findings[0].status = 'Unverified';
  writeFileSync(manifest, JSON.stringify(review));
  assert.deepEqual(rule.run(repo), []);
});
