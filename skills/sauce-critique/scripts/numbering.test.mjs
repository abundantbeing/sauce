import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, writeFileSync, mkdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const SCRIPT = join(dirname(fileURLToPath(import.meta.url)), 'slop.mjs');
const ROOM = mkdtempSync(join(tmpdir(), 'numbers-'));
after(() => rmSync(ROOM, { recursive: true, force: true }));

function scan(files) {
  const dir = mkdtempSync(join(ROOM, 'site-'));
  for (const [name, body] of Object.entries(files)) {
    mkdirSync(dirname(join(dir, name)), { recursive: true });
    writeFileSync(join(dir, name), body);
  }
  const run = spawnSync(process.execPath, [SCRIPT, dir, '--json', '--only', 'numbering,numbering-doubt,numbering-slash'], { encoding: 'utf8' });
  return JSON.parse(run.stdout).findings;
}

const page = (body) => ({ 'index.html': `<!doctype html><html lang="en"><body>${body}</body></html>` });
const ids = (files) => scan(files).map((f) => f.id);

const ORNAMENT = {
  'a number, a slash and a label': '<p class="index"><i></i> 01 / WORK SURFACE</p>',
  'a number and a full stop above a heading': '<h2>01. The bench</h2>',
  'a number straight before a heading': '<h2>02 The oven</h2>',
  'a number in a span of the heading': '<h3><span>03</span> Finish</h3>',
  'a middle dot': '<div>01 &middot; Discover</div>',
  'No. 01': '<p>No. 01</p>',
  'No. 3 on its own': '<p>No. 3</p>',
  'a numero sign': '<p>&#8470; 07</p>',
  'Step 2': '<span>Step 2</span>',
  'Phase 01': '<div>Phase 01</div>',
  'Phase 03 with a name': '<div>Phase 03: Launch</div>',
  'a letter and a slash': '<p>F/01</p>',
  'a letter, a slash and a caption': '<figure><figcaption>F/01 DETAIL, TWO-POINT LATCH</figcaption></figure>',
  'a number in parentheses': '<p>(01)</p>',
  'a number in square brackets': '<small>[02]</small><h2>Roast</h2>',
  'digits split across tags': '<div><b>0</b><b>4</b></div>',
  'a word and its number split across tags': '<div><i>No.</i> <b>5</b></div>',
};
for (const [name, body] of Object.entries(ORNAMENT)) test(`ornament: ${name} is a FAIL`, () => assert.deepEqual(ids(page(body)), ['numbering']));

const REAL = {
  'a date': '<p>01 May 2027</p><p>05 Oktober</p><p>01.05.2027</p><p>01/12/2026</p>',
  'a time': '<p>01:30</p><p>07.30</p><p>08:00 to 17:00</p><time>09</time>',
  'a price': '<p>01.50</p><p>£04.20</p>',
  'a size or an amount': '<p>02 mm of felt</p><p>08 x 12</p><p>05 min</p><p>06 rooms over the water</p><p>09 Uhr</p>',
  'a telephone number': '<p>01 234 5678</p>',
  'an address': '<p>No. 4 Baker Street</p>',
  'a year or a count': '<h2>1066 and all that</h2><h2>100 days of rain</h2><p>Platform 4</p>',
  'steps in an ordered list': '<ol><li>1. Heat the oven</li><li><b>Step 2</b> Fold the dough</li></ol>',
  'an index column in a table': '<table><tr><td>01</td><td>Miro</td></tr></table>',
  'a track position between its controls': '<div class="cue"><button>Previous</button><p><span id="n">03 / 04</span> <b>Slipstream</b></p><button>Next</button></div>',
  'a wizard position that is announced': '<p aria-live="polite">2 of 4</p>',
  'a chapter mentioned in a sentence': '<p>Chapter 3 opens on the ferry to Bergen, and nobody on board has slept since Newcastle.</p>',
};
for (const [name, body] of Object.entries(REAL)) test(`real: ${name} is left alone`, () => assert.deepEqual(ids(page(body)), []));

test('a counter drawn by the stylesheet is caught with its zero, its word or its typed digits; a list, a listing and a figure keep theirs', () => {
  const drawn = scan({ 'a.css': [
    'section h2::before { content: counter(sec, decimal-leading-zero) " / "; }',
    '.card::before { content: "01"; }',
    '.stage::before { content: "Step " counter(stage); }',
    '.tile::before { content: "0" counter(tile) ". "; }',
    '.plate::before { content: "F/01"; }',
  ].join('\n') });
  assert.deepEqual(drawn.map((f) => [f.id, f.line]), [1, 2, 3, 4, 5].map((line) => ['numbering', line]));
  assert.deepEqual(scan({ 'a.css': [
    'ol li::before { content: counter(cut, decimal-leading-zero); }',
    '.steps > li::before { content: "Step " counter(step) ". "; }',
    'pre .line::before { content: counter(line); }',
    'figcaption::before { content: "Fig. " counter(fig) ". "; }',
    '.quote::before { content: "\\201C"; }',
    '.dot::before { content: ""; }',
  ].join('\n') }), []);
});

test('a number kept in an attribute counts only when the stylesheet prints it', () => {
  const html = '<section data-num="01"><h2>Roast</h2></section>';
  assert.deepEqual(ids({ ...page(html), 'a.css': 'section::before { content: attr(data-num); }' }), ['numbering']);
  assert.deepEqual(ids({ ...page(html), 'a.css': 'section { color: red }' }), []);
});

test('numbers a script writes into the page are caught, in markup strings and in component data', () => {
  assert.deepEqual(ids({ 'a.js': 'el.innerHTML = `<p>01 / Work</p>`;' }), ['numbering']);
  assert.deepEqual(ids({ 'a.jsx': "const steps = [{ number: '01', title: 'Look' }, { number: '02', title: 'Cut' }];" }), ['numbering-doubt']);
  assert.deepEqual(ids({ 'a.jsx': "export default () => <ul>{list.map((s, i) => <li><span>{String(i + 1).padStart(2, '0')}</span></li>)}</ul>;" }), ['numbering-doubt']);
  assert.deepEqual(ids({ 'a.js': "const clock = (s) => String(s % 60).padStart(2, '0'); const cut = `<p>01 May</p>`;" }), []);
});

test('a number that might be real is a WARN: a trailing one, a named step, numbered headings, a short padded list', () => {
  const warned = (body) => scan(page(body)).map((f) => `${f.level} ${f.id}`);
  assert.deepEqual(warned('<p>Camera / 05</p>'), ['WARN numbering-doubt']);
  assert.deepEqual(warned('<h3>Step 2: Choose a finish</h3>'), ['WARN numbering-doubt']);
  assert.deepEqual(warned('<h2>1. Look</h2><h2>2. Cut</h2>'), ['WARN numbering-doubt']);
  assert.deepEqual(warned('<ol><li>01 Look</li><li>02 Cut</li></ol>'), ['WARN numbering-doubt']);
  assert.deepEqual(warned('<p>Edition 01 / 24 and cut 01 / 04</p>'), ['WARN numbering-slash']);
  assert.deepEqual(warned('<h1>Terms</h1><h2>1. Definitions</h2><h2>2. Payment</h2>'), []);
});
