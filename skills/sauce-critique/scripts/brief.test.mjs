import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, writeFileSync, mkdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { fit, normalise, element, slug } from './brief.mjs';

const SCRIPT = join(dirname(fileURLToPath(import.meta.url)), 'brief.mjs');
const ids = (found) => found.map((f) => `${f.level} ${f.id}`);

test('an ask written as a line gets its verb and an id from its words', () => {
  assert.deepEqual(normalise(['hear a call']), [{ ask: 'hear a call', verb: 'hear', id: 'hear-a-call', met: true, why: '' }]);
  assert.equal(slug('Book a table, tonight!'), 'book-a-table-tonight');
});

test('the element marked for an ask is read whole, nested tags included', () => {
  const html = '<main><section data-ask="x"><div><div>a</div></div><p>b</p></section><p>after</p></main>';
  assert.equal(element(html, html.indexOf('data-ask')), '<section data-ask="x"><div><div>a</div></div><p>b</p></section>');
  const input = '<label>n <input data-ask="y" type="range"></label>';
  assert.equal(element(input, input.indexOf('data-ask')), '<input data-ask="y" type="range">');
});

test('an ask with no place on the page fails', () => {
  assert.deepEqual(ids(fit(['hear a call'], [{ file: 'a.html', html: '<h1>Holdline</h1>' }])), ['FAIL ask-unplaced']);
});

test('an ask to hear, see or try fails when its place holds only words', () => {
  const pages = [{ file: 'a.html', html: '<section data-ask="hear-a-call"><h2>Hear a call</h2><p>It answers kindly.</p></section><div data-ask="try-it"><p>Try it soon</p></div>' }];
  assert.deepEqual(ids(fit(['hear a call', 'try it'], pages)), ['FAIL ask-medium', 'FAIL ask-medium']);
});

test('an ask passes when its place delivers it in its medium', () => {
  const pages = [{ file: 'a.html', html: '<section data-ask="hear-a-call"><figure class="sm" data-moment="call"></figure></section><form data-ask="book-a-demo"><button>Book</button></form><table data-ask="compare-plans"></table>' }];
  assert.deepEqual(fit(['hear a call', 'book a demo', 'compare plans'], pages), []);
});

test('an ask the build could not meet needs a reason, and a stray mark is named', () => {
  const found = fit([{ ask: 'hear a call', met: false }], [{ file: 'a.html', html: '<p data-ask="ghost">x</p>' }]);
  assert.deepEqual(ids(found), ['WARN ask-unexplained', 'WARN ask-unknown']);
  assert.deepEqual(fit([{ ask: 'hear a call', met: false, why: 'the client has no recordings yet' }], []), []);
});

test('the command reads the build record and fails on an unplaced ask', () => {
  const dir = mkdtempSync(join(tmpdir(), 'brief-'));
  mkdirSync(join(dir, '.sauce'));
  writeFileSync(join(dir, '.sauce', 'build.json'), JSON.stringify({ asks: ['see it work', 'book a demo'] }));
  writeFileSync(join(dir, 'index.html'), '<div data-ask="see-it-work"><video></video></div>');
  const run = spawnSync(process.execPath, [SCRIPT, 'index.html'], { cwd: dir, encoding: 'utf8' });
  assert.equal(run.status, 1);
  assert.match(run.stdout, /\[ask-unplaced\]  "book a demo"/);
  assert.match(run.stdout, /2 asks, 1 FAIL, 0 WARN/);
});
