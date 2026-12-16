import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import rule from './rules/generated-pages.mjs';

const ROOT = fileURLToPath(new URL('../../', import.meta.url));

test('a proof sheet example renders a page that passes the critique scan, and one that cannot render is named', (t) => {
  const dir = mkdtempSync(join(tmpdir(), 'sauce-generated-lint-'));
  t.after(() => rmSync(dir, { force: true, recursive: true }));
  const file = 'skills/sauce-reduce/examples/firing.proof.json';
  const manifest = join(dir, 'firing.proof.json');
  const repo = { files: [file, 'README.md'], path: (name) => (name === file ? manifest : join(ROOT, name)) };
  const review = { version: 1, title: 'Firing', scope: 'The firing queue on a phone', findings: [
    { label: 'Queue order', status: 'Keep', basis: 'Rendered', location: '/queue at 390 px', observation: 'The next firing leads.',
      next: 'Keep the order.', check: 'The next firing is first at 390 px.' },
  ] };
  writeFileSync(manifest, JSON.stringify(review));
  assert.deepEqual(rule.run(repo), []);
  review.findings[0].check = '';
  writeFileSync(manifest, JSON.stringify(review));
  assert.match(rule.run(repo)[0].message, /does not render: check/);
});

test('a tasting board is held to the critique scan as it stands', (t) => {
  const dir = mkdtempSync(join(tmpdir(), 'sauce-generated-lint-'));
  t.after(() => rmSync(dir, { force: true, recursive: true }));
  const file = 'skills/sauce-recipe/examples/kiln/board.html';
  const board = join(dir, 'board.html');
  const repo = { files: [file], path: (name) => (name === file ? board : join(ROOT, name)) };
  const page = '<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Board</title><style>html{background:#1d1d1f;color:#e9e9e6}::selection{background:#f2a541;color:#1d1d1f}:focus-visible{outline:2px solid #f2a541}@media (prefers-reduced-motion:reduce){*{transition:none}}</style></head><body><main><h1>Board</h1><p>Reference beside style.</p></main></body></html>';
  writeFileSync(board, page);
  assert.deepEqual(rule.run(repo), []);
  writeFileSync(board, page.replace('<p>Reference beside style.</p>', '<p style="background:linear-gradient(90deg,#f0f,#0ff);-webkit-background-clip:text;color:transparent">Reference beside style.</p>'));
  assert.ok(rule.run(repo).some((p) => p.file === file && /renders a page with (FAIL|WARN)/.test(p.message)));
});
