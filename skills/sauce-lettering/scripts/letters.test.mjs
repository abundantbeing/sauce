import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { drawName, htmlFor, make, pick, toSvg, MOVES, TOOLS } from './letters.mjs';
import { bounds } from './lettering/svg.mjs';

const SCRIPT = path.join(path.dirname(fileURLToPath(import.meta.url)), 'letters.mjs');
const IDS = Object.keys(TOOLS);
const COLOURS = { ink: '#22303a', accent: '#c4472d', ground: '#ffffff' };
const run = (...argv) => spawnSync(process.execPath, [SCRIPT, ...argv], { encoding: 'utf8' });
const folder = () => fs.mkdtempSync(path.join(os.tmpdir(), 'letters-'));

test('there are at least twelve tools, each with a line on how it is made and trades that call for it', () => {
  assert.ok(IDS.length >= 12);
  assert.equal(new Set(IDS.map((id) => TOOLS[id].does)).size, IDS.length);
  for (const id of IDS) assert.ok(TOOLS[id].trades.length >= 8 && TOOLS[id].small, id);
});

test('a name of twelve letters stays a small file', () => {
  for (const tool of IDS) {
    const text = 'Brandywinery', size = (small) => toSvg(drawName({ text, tool, seed: text, colours: COLOURS, as: 'typed', small }), { title: text }).length;
    assert.ok(size(false) < 26000, `${tool} is ${size(false)} bytes`);
    assert.ok(size(true) < 9000, `${tool} small is ${size(true)} bytes`);
  }
});

test('the SVG names itself, hugs the drawing and follows the page when no ink is given', () => {
  const { svg, big } = make({ tool: 'brush' }, "Crumb & Co's"), [, , w] = svg.match(/viewBox="(\S+) (\S+) (\S+) (\S+)"/).slice(1).map(Number);
  assert.match(svg, /^<svg [^>]*role="img"><title>Crumb &amp; Co&#39;s<\/title>/);
  assert.match(svg, /fill="currentColor"/);
  assert.ok(w - bounds(big.layers)[2] < 40, 'the side bearings are slim');
  assert.match(make({ tool: 'cut', ink: '#123456', vars: true }, 'Gust').svg, /fill="var\(--ink, #123456\)"/);
});

test('the markup keeps the name as text and hides the drawing from screen readers', () => {
  const html = htmlFor(make({ tool: 'wire' }, 'Kragh & Fya').hidden(), 'Kragh & Fya');
  assert.match(html, /<span class="wordmark-text">Kragh &amp; Fya<\/span>/);
  assert.match(html, /aria-hidden="true"/);
  assert.match(html, /inset:0 auto auto 0/);
});

test('every cut draws where it belongs and says why when it cannot', () => {
  const home = { wave: 'A', 'no-bar': 'A', 'high-bar': 'H', 'low-bar': 'E', low: 'S', high: 'S', join: 'H', sweep: 'R', rays: 'O', hands: 'O', spokes: 'O', handle: 'U', candle: 'I' };
  for (const move of Object.keys(MOVES)) {
    const letter = home[move] || 'O', before = drawName({ text: 'HAUSEORI', tool: 'cut', seed: 's' }), after = drawName({ text: 'HAUSEORI', tool: 'cut', seed: 's', cut: `${letter}:${move}`, as: 'upper' });
    assert.notDeepEqual(after.layers, before.layers, move);
    assert.doesNotMatch(toSvg(after, { title: 'x' }), /NaN|undefined/, move);
  }
  assert.throws(() => drawName({ text: 'Gust', tool: 'cut', cut: 'G:rays' }), /round letter/);
  assert.throws(() => drawName({ text: 'Gust', tool: 'cut', cut: 'z:low' }), /no "z"/);
  assert.throws(() => drawName({ text: 'Gust', tool: 'cut', cut: 'G:dance' }), /unknown cut/);
});

test('a name on two lines is set to one width', () => {
  const two = drawName({ text: 'Rivers|House', tool: 'stencil', seed: 'rh', as: 'upper' }), one = drawName({ text: 'Rivers House', tool: 'stencil', seed: 'rh', as: 'upper' });
  assert.ok(two.box[3] > one.box[3] * 1.8);
  assert.ok(two.box[2] < one.box[2] * 0.7);
});

test('the trade picks the tool', () => {
  assert.equal(pick('a cake shop in Lyon')[0].id, 'icing');
  assert.equal(pick('emergency plumbing and drains')[0].id, 'pipe');
  assert.equal(pick('steel cranes and scaffolding')[0].id, 'truss');
  assert.equal(pick('mosaic and tile fitters')[0].id, 'tile');
  assert.ok(pick('something nobody has a word for').length >= 3);
});

test('proof writes the sheet, and only a true reading passes', () => {
  const dir = folder(), out = path.join(dir, 'name.svg'), made = run('proof', 'Gust', '--tool', 'cut', '--seed', 'g', '--out', out, '--ink', '#e4502b', '--ground', '#f7d9c8', '--case', 'typed');
  assert.equal(made.status, 0, made.stderr);
  assert.deepEqual(fs.readdirSync(dir).sort(), ['name.proof.json', 'name.proof.png', 'name.small.svg', 'name.svg']);
  assert.deepEqual([...fs.readFileSync(path.join(dir, 'name.proof.png')).subarray(1, 4)], [80, 78, 71]);
  const key = JSON.parse(fs.readFileSync(path.join(dir, 'name.proof.json'), 'utf8'));
  assert.ok(key.marks.length >= 8 && !('line' in key));
  const wrong = run('read', 'Q'.repeat(key.marks.length), '--proof', path.join(dir, 'name.proof.json'));
  assert.equal(wrong.status, 1);
  assert.match(wrong.stdout, /Misread at/);
});

test('a pinned pair that cannot be told apart is refused, and a letter it has no drawing for stops it', () => {
  const dir = folder(), refused = run('Illo', '--tool', 'wire', '--case', 'typed', '--form', 'I=plain,l=plain', '--out', path.join(dir, 'a.svg'));
  assert.equal(refused.status, 3, refused.stdout);
  assert.deepEqual(fs.readdirSync(dir), []);
  const unknown = run('漢', '--tool', 'wire', '--out', path.join(dir, 'b.svg'));
  assert.equal(unknown.status, 2);
  assert.match(unknown.stderr, /no drawing for "漢"/);
});
