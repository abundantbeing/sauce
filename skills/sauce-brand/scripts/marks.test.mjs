import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { FAMILIES, rank, draw, svg, sheet, contrast } from './marks.mjs';

const SCRIPT = path.join(path.dirname(fileURLToPath(import.meta.url)), 'marks.mjs');

test('the ideas that say what a business does come first', () => {
  assert.equal(rank('Holdline', 'an AI that answers the phone for vet clinics')[0], 'voice');
  assert.equal(rank('Tally', 'invoicing for freelance designers')[0], 'money');
  assert.equal(rank('Linework', 'software for trades')[0], 'lines', 'a word inside the name counts');
  assert.equal(rank('Hartley', 'heating and plumbing in Leeds').slice(0, 2).sort().join(), 'heat,water');
  assert.equal(rank('Crumb & Co', 'a neighbourhood bakery')[0], 'food', 'a word counts by its stem');
  assert.equal(rank('Pawsome Walks', 'dog walker in Hackney')[0], 'pets');
  assert.ok(!rank('Bloom Room', 'a florist and plant shop').includes('time'), 'a plant is not a plan');
});

test('a business the ideas do not cover gets shapes drawn from its name, never a borrowed sparkle', () => {
  assert.deepEqual(rank('Qwerty', 'zzz'), []);
  const marks = draw({ name: 'Qwerty', brief: 'zzz' });
  assert.equal(marks.length, 4);
  assert.ok(marks.every((m) => m.file.startsWith('mark-form-')));
});

test('the same client always gets the same marks, and a new seed draws a new set', () => {
  const a = draw({ name: 'Holdline', brief: 'answers the phone' });
  assert.deepEqual(draw({ name: 'Holdline', brief: 'answers the phone' }), a);
  const b = draw({ name: 'Holdline', brief: 'answers the phone', seed: 2 });
  assert.notDeepEqual(b.map((m) => m.body), a.map((m) => m.body));
});

test('two businesses in the same trade never get the same mark', () => {
  const names = ['Hartley', 'Flowright', 'Pipeworks', 'Brook & Sons', 'Tapwell', 'Northern Drains', 'Clearline', 'Wetherby', 'Aqualine', 'Rivers', 'Drip Fix', 'Kettle & Co'];
  const seen = new Map();
  for (const name of names) {
    for (const mark of draw({ name, brief: 'plumbing and leaks' })) {
      assert.ok(!seen.has(mark.body), `${name} ${mark.file} repeats ${seen.get(mark.body)}`);
      seen.set(mark.body, `${name} ${mark.file}`);
    }
  }
});

test('every mark is a clean 24 grid SVG in the colour asked for', () => {
  for (const id of Object.keys(FAMILIES)) {
    for (const seed of [1, 2, 3, 4, 5]) {
      for (const mark of draw({ name: `Client ${seed}`, brief: '', seed, only: [id] })) {
        const out = svg(mark.body, '#123456');
        assert.match(out, /^<svg xmlns="http:\/\/www\.w3\.org\/2000\/svg" viewBox="0 0 24 24" fill="#123456"/, mark.file);
        assert.doesNotMatch(mark.body, /undefined|NaN|Infinity/, mark.file);
        for (const n of mark.body.match(/(?<=[ "MLHVCQSAm])-?\d+(\.\d+)?(?=[ "a-zA-Z,])/g) || []) assert.ok(Math.abs(+n) <= 25, `${mark.file} draws at ${n}`);
      }
    }
  }
});

test('the sheet shows every mark readably on both grounds and escapes the name', () => {
  const html = sheet('Crumb <&> Co', draw({ name: 'Crumb', brief: 'bakery' }), '#1d1d1f', '#f3efe7');
  assert.ok(html.includes('Crumb &lt;&amp;&gt; Co'));
  for (const [, bg, fg] of html.matchAll(/background:(#[0-9a-f]{3,6});color:(#[0-9a-f]{3,6})/gi)) assert.ok(contrast(bg, fg) >= 3, `${fg} on ${bg}`);
});

test('the command writes each mark and a sheet to choose from, most fitting first', () => {
  const out = fs.mkdtempSync(path.join(os.tmpdir(), 'marks-'));
  const run = spawnSync(process.execPath, [SCRIPT, '--name', 'Holdline', '--brief', 'answers the phone', '--out', out, '--color', '#57c7a4'], { encoding: 'utf8' });
  assert.equal(run.status, 0, run.stderr);
  const files = fs.readdirSync(out);
  assert.ok(files.includes('sheet.html'));
  assert.ok(files.includes('mark-voice-meter.svg'));
  assert.match(fs.readFileSync(path.join(out, 'mark-voice-meter.svg'), 'utf8'), /fill="#57c7a4"/);
  assert.match(run.stdout.split('\n')[1], /mark-voice-/);
});

test('an idea that does not exist stops the command instead of writing an empty sheet', () => {
  const out = fs.mkdtempSync(path.join(os.tmpdir(), 'marks-'));
  const run = spawnSync(process.execPath, [SCRIPT, '--name', 'Holdline', '--only', 'nope', '--out', out], { encoding: 'utf8' });
  assert.equal(run.status, 2);
  assert.match(run.stderr, /unknown --only nope/);
  assert.deepEqual(fs.readdirSync(out), []);
});
