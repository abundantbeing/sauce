import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const script = fileURLToPath(new URL('./contrast.py', import.meta.url));
const run = (...args) => spawnSync('python3', [script, ...args], { encoding: 'utf8' });

test('--help prints the usage and exits cleanly', () => {
  const r = run('--help');
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /WCAG/);
  assert.doesNotMatch(r.stderr, /Traceback/);
});

test('a palette pinned to one theme is read as that theme', () => {
  const file = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'sauce-contrast-')), 'palette.css');
  fs.writeFileSync(file, `:root, :root[data-theme]{\n  color-scheme:dark;\n  --bg:#0D174E;\n  --ink:#F4F0E6;\n  --ink-2:#D9D3C4;\n  --ink-3:#B8B2A4;\n  --accent:#E8453C;\n  --on-accent:#000000;\n}\n@media (prefers-color-scheme:dark){\n  :root:not([data-theme="light"]){\n    color-scheme:dark;\n    --bg:#0D174E;\n  }\n}\n`);
  const r = run(file);
  assert.equal(r.status, 0, r.stdout);
  assert.doesNotMatch(r.stdout, /no block found/);
  assert.match(r.stdout, /dark\s+--ink\s+on --bg/);
});

test('a palette built on section grounds is checked block by block, and a weak section fails', () => {
  const file = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'sauce-contrast-')), 'palette.css');
  fs.writeFileSync(file, `:root, .g-dark {\n  --bg:#120807;\n  --ink:#F4E9E1;\n}\n.g-paper {\n  --bg:#EEE6DA;\n  --ink:#C9BFB2;\n}\n`);
  const r = run(file);
  assert.equal(r.status, 1, r.stdout);
  assert.doesNotMatch(r.stdout, /no block found/);
  assert.match(r.stdout, /:root, \.g-dark --ink\s+on --bg\s+[\d.]+\s+ok/);
  assert.match(r.stdout, /\.g-paper --ink\s+on --bg\s+[\d.]+\s+FAIL/);
});

test('a stylesheet with one theme is held to that one, not failed for the other', () => {
  const file = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'sauce-contrast-')), 'tokens.css');
  fs.writeFileSync(file, ':root{\n  color-scheme:light;\n  --bg:#FFFFFF;\n  --ink:#111111;\n  --accent:#1B3A8A;\n  --on-accent:#FFFFFF;\n}\n');
  const r = run(file);
  assert.equal(r.status, 0, r.stdout);
  assert.doesNotMatch(r.stdout, /dark/);
});
