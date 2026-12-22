import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { DEVICES, castNames } from './wording.mjs';

const SCRIPT = join(dirname(fileURLToPath(import.meta.url)), 'slop.mjs');
const ROOM = mkdtempSync(join(tmpdir(), 'wording-'));
after(() => rmSync(ROOM, { recursive: true, force: true }));
const ONLY = DEVICES.map(([id]) => id).join(',');

function read(body, { lang = 'en', name = 'index.html' } = {}) {
  const dir = mkdtempSync(join(ROOM, 'site-'));
  writeFileSync(join(dir, name), name.endsWith('.html') ? `<!doctype html><html lang="${lang}"><body><main>\n${body}\n</main></body></html>` : body);
  const run = spawnSync(process.execPath, [SCRIPT, dir, '--json', '--only', ONLY], { encoding: 'utf8' });
  return JSON.parse(run.stdout).findings;
}
const ids = (body, options) => read(body, options).map((f) => f.id);

const TWICE = {
  'copy-two-beat': ['<h1>No shortcuts. Just sails.</h1>', '<p>Fast hulls. Slow hands.</p>'],
  'copy-correction': ['<p>This is not a factory. It is a loft by the water.</p>', '<p>Less noise, more wind over the bow.</p>'],
  'copy-poetry': ['<p>Every stitch tells a story of the sea.</p>', '<h2>Where canvas meets the tide</h2>'],
  'copy-soft-word': ['<p>A quietly made mainsail for a small boat.</p>', '<p>There is a quiet confidence to the seams.</p>'],
  'copy-kind-of': ['<p>It is the kind of loft that smells of rope.</p>', '<p>The sort of sail you hand down to a daughter.</p>'],
  'copy-question-headings': ['<h2>Why sew by hand?</h2>', '<h2>What does a sail cost?</h2>'],
};
for (const [id, [first, second]] of Object.entries(TWICE)) {
  test(`${id}: once is fine, the second use is one WARN that quotes them and says what to do`, () => {
    assert.deepEqual(ids(first), []);
    assert.deepEqual(ids(second), []);
    const found = read(`${first}\n${second}`);
    assert.deepEqual(found.map((f) => [f.level, f.id, f.line]), [['WARN', id, 3]]);
    assert.match(found[0].match, /^2 uses: ".+", ".+"\. [A-Z].+\.$/);
  });
}

test('the disguises of a correction are the same device', () => {
  const plain = '<p>It isn\u2019t just a sail, it\u2019s a promise to the crew.</p>';
  for (const line of ['Most lofts sell cloth. We sell time on the water.', 'More than a sail, a companion for life.', 'All the speed, none of the fuss.', 'Never rushed, always ready for the start.', 'You don\u2019t need a new boat. You need a new main.', 'Built for decades, not seasons.', 'Not by machine but by hand, seam after seam.']) {
    assert.deepEqual(ids(`${plain}<p>${line}</p>`), ['copy-correction'], line);
  }
});

test('plain statements that hold a "not" are left alone', () => {
  assert.deepEqual(ids(`
    <p>The drawing is a guide, not a cutting plan.</p>
    <p>Concept fixture, not a photometric report.</p>
    <p>We do not open on Mondays but the phone is on.</p>
    <p>It isn\u2019t a cut file.</p>
    <p>More than a hundred boats, and more than a decade of repairs.</p>
    <p>The type of cloth you choose sets the price.</p>
    <p>The type of thread you choose does not.</p>
    <p>Use it to plan your space, not to cut track.</p>
    <p>One sheet, printed on one side. Your text stays here.</p>`), []);
});

test('opening hours, figures and interface messages are not clipped fragments', () => {
  assert.deepEqual(ids(`
    <p>Open daily. Closed in August.</p>
    <p>Two floors. 128 square metres.</p>
    <h3>Dr. Birtles</h3><h3>Ida M. Low</h3><p>Harbour Co. Whitstable</p>
    <p hidden>Audio unavailable. Choose another cut.</p>
    <p role="status">Saved. Check your mail.</p>
    <div data-moment="call"><p>Eight kilos. Ten minutes ago.</p><p>Go home. Sleep well.</p></div>`), []);
});

test('a dry last line is a WARN only when it has become the habit of the page', () => {
  const long = (tail) => `<p>We cut the panels on the long floor by the window where the light is even. ${tail}</p>`;
  const habit = ['It shows.', 'You will feel it.', 'Nobody rushes.', 'Worth the wait.'];
  assert.deepEqual(ids(habit.map(long).join('')), ['copy-dry-tail']);
  assert.deepEqual(ids(habit.slice(0, 2).map(long).join('') + long('The panels are then rolled, tagged and moved to the machine.').repeat(3)), []);
  assert.deepEqual(ids(['Open from 9.', 'Call 555 0142.', 'Allow 3 weeks.', 'Ask for size 12.'].map(long).join('')), []);
});

test('lists of three are a WARN when most paragraphs lean on one', () => {
  const three = '<p>The loft smells of rope, tar and coffee all winter.</p>', other = '<p>Bring the old sail if you still have it, and we measure from that.</p>';
  assert.deepEqual(ids(three.repeat(4)), ['copy-triplets']);
  assert.deepEqual(ids(three.repeat(2) + other.repeat(6)), []);
});

test('five sections with the same heading grammar are a WARN; noun labels and a mixed page are not', () => {
  const heads = (...list) => list.map((text) => `<h2>${text}</h2>`).join('');
  assert.deepEqual(ids(heads('The craft', 'The loft', 'The cloth', 'The people', 'The wait')), ['copy-same-headings']);
  assert.deepEqual(ids(heads('Choose a sail', 'Meet the makers', 'Visit the loft', 'Book a fitting', 'Find your size')), ['copy-same-headings']);
  assert.deepEqual(ids(heads('Prices', 'Opening hours', 'Repairs', 'Sail numbers', 'Delivery')), []);
  assert.deepEqual(ids(heads('Prices', 'The loft', 'Book a fitting', 'How we measure', 'Six weeks in winter')), []);
});

test('the questions of an FAQ belong to it', () => {
  assert.deepEqual(ids('<section id="faq"><h2>Do you repair spinnakers?</h2><h2>Can I watch?</h2></section>'), []);
  assert.deepEqual(ids('<h1>Help centre</h1><h2>Do you repair spinnakers?</h2><h2>Can I watch?</h2>'), []);
});

test('two names from the stock cast are a WARN; one is a person, and a name at home in the page\u2019s language is local', () => {
  assert.deepEqual(ids('<p>Marcus runs the loft.</p>'), []);
  assert.deepEqual(ids('<p>Marcus Chen runs the loft.</p>'), ['stock-cast']);
  assert.deepEqual(ids('<p>Elena Vasquez dirige el taller.</p>', { lang: 'es' }), []);
  assert.deepEqual(ids('<p>A kestrel hovers over the acme of the hill.</p>'), []);
  assert.deepEqual(castNames('mail priya@example.com, see /team/Priya.html'), []);
});

test('the devices are read in component files and never in scripts or styles', () => {
  const lines = '<p>Fast hulls. Slow hands.</p><p>Every tack. No waste.</p>';
  assert.deepEqual(ids(`export default () => <main>${lines}</main>;`, { name: 'Page.jsx' }), ['copy-two-beat']);
  assert.deepEqual(ids(`<script>const notes = '${lines}';</script><style>/* Fast hulls. Slow hands. */</style>`), []);
});
