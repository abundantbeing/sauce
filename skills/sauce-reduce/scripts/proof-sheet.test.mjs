import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, rmSync, symlinkSync, writeFileSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { readSheet, renderSheet } from './proof-sheet.mjs';

const PIXEL = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAusB9Y9l5xkAAAAASUVORK5CYII=', 'base64');
const SCRIPT = fileURLToPath(new URL('./proof-sheet.mjs', import.meta.url));

function fixture(t) {
  const root = mkdtempSync(join(tmpdir(), 'sauce-proof-'));
  t.after(() => rmSync(root, { force: true, recursive: true }));
  const path = join(root, 'review.json');
  const capture = { file: 'captures/narrow.png', alt: 'Pickup row at 390 px', width: 1, height: 1 };
  const entry = { label: 'Pickup row', status: 'Keep', basis: 'Rendered', location: '/orders at 390 px',
    observation: 'The date and pickup window are visible.', next: 'Keep this information together.', check: 'Read both fields without opening the row.' };
  const put = (findings = [entry], title = 'Pickup review') => {
    writeFileSync(path, JSON.stringify({ version: 1, title, scope: 'Active pickup orders', findings }));
    return path;
  };
  return { root, capture, entry, put };
}

test('the executable writes an offline sheet with the actual screenshot bytes', (t) => {
  const { root, entry, capture, put } = fixture(t);
  mkdirSync(join(root, 'captures'));
  writeFileSync(join(root, capture.file), PIXEL);
  const input = put([{ ...entry, screenshot: capture }], '</title><script>unexpected()</script>');
  const output = join(root, 'report.html');
  const result = spawnSync(process.execPath, [SCRIPT, input, output], { encoding: 'utf8' });
  assert.equal(result.status, 0, result.stderr);
  const original = readFileSync(output, 'utf8');
  assert.match(original, /<h2>Keep <span>1/);
  assert.match(original, /&lt;script&gt;unexpected\(\)&lt;\/script&gt;/);
  assert.doesNotMatch(original, /<script|https?:|captures\//);
  assert.match(original, /<img width="1" height="1" alt="Pickup row at 390 px"/);
  assert.ok(original.includes(`data:image/png;base64,${PIXEL.toString('base64')}`));
  assert.equal(spawnSync(process.execPath, [SCRIPT, input, output]).status, 1);
  assert.equal(readFileSync(output, 'utf8'), original);
});

test('missing evidence, duplicate labels, inference presented as fact and a fourth change fail', (t) => {
  const { entry, put } = fixture(t);
  assert.throws(() => readSheet(put([{ ...entry, check: '' }])), /check/);
  assert.throws(() => readSheet(put([entry, { ...entry, label: 'PICKUP ROW' }])), /Duplicate finding/);
  assert.throws(() => readSheet(put([{ ...entry, status: 'Change', basis: 'Inferred' }])), /stay Unverified/);
  const changes = (n) => Array.from({ length: n }, (_, i) => ({ ...entry, status: 'Change', label: `Change ${i + 1}` }));
  assert.equal(readSheet(put(changes(3))).findings.length, 3);
  assert.throws(() => readSheet(put(changes(4))), /Change: 4 findings; a sheet holds 3 at most/);
  const report = renderSheet(readSheet(put([{ ...entry, status: 'Unverified', basis: 'Inferred' }])));
  assert.match(report, /<h2>Unverified <span>1/);
});

test('screenshots must stay inside the capture directory and be real raster inputs', (t) => {
  const { root, entry, capture, put } = fixture(t);
  const preview = (file) => readSheet(put([{ ...entry, screenshot: { ...capture, file } }]));
  assert.throws(() => preview('C:/Users/author/desktop.png'), /relative file/);
  assert.throws(() => preview('https://example.test/preview.png'), /relative file/);
  assert.throws(() => preview('captures/../private.png'), /relative file/);
  mkdirSync(join(root, 'captures'));
  writeFileSync(join(root, 'private.png'), PIXEL);
  assert.throws(() => preview('captures/missing.png'), /ENOENT/);
  if (process.platform !== 'win32') {
    symlinkSync(join(root, 'private.png'), join(root, 'captures/symlink.png'));
    assert.throws(() => preview('captures/symlink.png'), /outside captures/);
  }
  writeFileSync(join(root, 'captures/not-a-raster.png'), '<svg/>');
  assert.throws(() => preview('captures/not-a-raster.png'), /must be a PNG/);
  writeFileSync(join(root, 'captures/wrong-extension.jpg'), PIXEL);
  assert.throws(() => preview('captures/wrong-extension.jpg'), /does not match/);
});
