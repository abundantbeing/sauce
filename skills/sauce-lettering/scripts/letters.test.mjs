import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { drawName, htmlFor, make, pick, settle, toSvg, MOVES, TOOLS } from './letters.mjs';
import { glyph } from './lettering/alphabet.mjs';
import { deal, hand } from './lettering/hand.mjs';
import { judge, picture, SIZES } from './lettering/legible.mjs';
import { bounds } from './lettering/svg.mjs';
import { palette } from './lettering/colour.mjs';
import { far, flat, trace } from './lettering/geometry.mjs';
import { solid } from './lettering/setting.mjs';

const SCRIPT = path.join(path.dirname(fileURLToPath(import.meta.url)), 'letters.mjs');
const IDS = Object.keys(TOOLS);
const LETTERS = [...'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789'];
const REST = [...'&.\'-,:!?/+åäöøæüßéèêçñãõíóúýðþłœÅÄÖØÆÜÉÈÊÇÑÃÕÍÓÚÝÐÞŁŒšžčŠŽČğűů'];
const COLOURS = { ink: '#22303a', accent: '#c4472d', ground: '#ffffff' };
const run = (...argv) => spawnSync(process.execPath, [SCRIPT, ...argv], { encoding: 'utf8' });
const folder = () => fs.mkdtempSync(path.join(os.tmpdir(), 'letters-'));
const skeleton = (ch, seed, tool = 'cut') => JSON.stringify(glyph(ch, hand(deal(seed, TOOLS[tool]), TOOLS[tool])).strokes.map((s) => s.segs.map((q) => q.map((p) => p.map(Math.round)))));

test('there are at least twelve tools, each with a line on how it is made and trades that call for it', () => {
  assert.ok(IDS.length >= 12);
  assert.equal(new Set(IDS.map((id) => TOOLS[id].does)).size, IDS.length);
  for (const id of IDS) assert.ok(TOOLS[id].trades.length >= 8 && TOOLS[id].small, id);
});

test('every letter, figure and accent draws in every tool, large and small', () => {
  for (const tool of IDS) {
    for (const [text, small] of [[LETTERS, false], [REST, false], [[...'HaRgS8&éå'], true]]) {
      const drawing = drawName({ text: text.join(''), tool, seed: 'coverage', colours: COLOURS, as: 'typed', small });
      const svg = toSvg(drawing, { title: 'x' });
      assert.doesNotMatch(svg, /NaN|undefined|Infinity/, tool);
      const [, y, w, h] = drawing.box;
      assert.ok(w > text.length * 180 && h > 900 && h < 2200 && y > -1700, `${tool} drew ${Math.round(w)} by ${Math.round(h)}`);
    }
  }
});

test('no letter comes out empty, or far outside its own width', () => {
  for (const tool of IDS) {
    for (const ch of ['A', 'g', 'S', 'i', 'ø', 'ß', '4', '&']) {
      const [x, , w] = drawName({ text: ch, tool, seed: 'one at a time', colours: COLOURS, as: 'typed' }).box;
      assert.ok(w > 50 && w < 2300 && x > -400, `${tool} ${ch} is ${Math.round(w)} wide from ${Math.round(x)}`);
    }
  }
});

test('the same seed always deals the same alphabet, and forty clients of one tool get forty', () => {
  assert.equal(skeleton('R', 'gust-bakery'), skeleton('R', 'gust-bakery'));
  assert.equal(toSvg(drawName({ text: 'Gust', tool: 'tile', seed: 'a' }), { title: 'Gust' }), toSvg(drawName({ text: 'Gust', tool: 'tile', seed: 'a' }), { title: 'Gust' }));
  for (const ch of 'AERSagno&') assert.equal(new Set(Array.from({ length: 40 }, (_, i) => skeleton(ch, `client ${i}`))).size, 40, `${ch} repeats`);
});

test('the hands really differ: wide and narrow, round and square, and more than one shape of the letters with character', () => {
  const hands = Array.from({ length: 60 }, (_, i) => deal(`client ${i}`, TOOLS.wire));
  for (const trait of ['width', 'waist', 'open', 'round', 'branch', 'x']) {
    const seen = hands.map((h) => h[trait]).sort((a, b) => a - b), room = seen.at(-1) - seen[0];
    assert.ok(seen[45] - seen[15] > room * 0.35, `${trait} bunches in the middle`);
  }
  for (const letter of ['a', 'g', 'R', 'Q', 'K', 'and', 'M', 'G']) assert.ok(new Set(hands.map((h) => h.forms[letter])).size > 1, letter);
});

test('no hand leaves a spike: every edge stays within one pen width of its stroke', () => {
  for (const tool of ['stencil', 'inlay', 'brush']) {
    for (let i = 0; i < 20; i++) {
      const p = hand(deal(`spike ${i}`, TOOLS[tool]), TOOLS[tool]);
      for (const ch of 'CGSJacefgrst235690') {
        const g = glyph(ch, p);
        for (const s of g.strokes.filter((one) => one.segs.length)) {
          const walk = trace(s.segs, 14);
          const worst = Math.max(...solid(s, g, p).flatMap((c) => flat(c)).map((q) => Math.min(...walk.map((o) => far(o.p, q)))));
          assert.ok(worst < p.w * 0.95, `${tool} ${ch} for "spike ${i}" strays ${Math.round(worst)} from its ${s.role}`);
        }
      }
    }
  }
});

test('two letters drawn alike are caught at full size and at header size', () => {
  const traits = deal('plain', TOOLS.cut), colours = palette(COLOURS), chars = [...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'];
  for (const cap of Object.values(SIZES)) {
    const look = (ch) => { const d = drawName({ text: ch, tool: 'cut', seed: 'plain', colours: COLOURS, as: 'typed', fixed: { forms: { A: 'point' } } }); return picture(d.layers, d.colours, cap, d.p); };
    const drawn = new Map(chars.map((ch) => [ch, look(ch)]));
    assert.ok(!judge({ chars, drawn, traits, colours, cap }).some((f) => f.a === 'A' && f.b === 'J'), 'a true A is left alone');
    drawn.set('A', look('J'));
    const found = judge({ chars, drawn, traits, colours, cap });
    assert.ok(found.some((f) => f.kind === 'close' && f.a === 'A' && f.b === 'J'), `A drawn as J passes at ${cap}px`);
    assert.ok(found.some((f) => f.kind === 'reads-as' && f.a === 'A'), `A drawn as J still reads as A at ${cap}px`);
  }
});

test('I beside l is redrawn, and rn beside nothing never closes into m', () => {
  const settled = settle({ text: 'Illums', tool: 'stitch', seed: 'illums', colours: COLOURS, as: 'typed' });
  assert.ok(settled.fixed.forms.I === 'slab' || settled.fixed.forms.l === 'tail');
  assert.deepEqual(settled.problems, []);
  assert.ok(settle({ text: 'Corner', tool: 'cut', seed: 'c', colours: COLOURS, as: 'typed' }).extra);
});

test('accents land: a ring above A, dots level over u, a cedilla under c, a slash through O', () => {
  const p = hand(deal('north', TOOLS.brush), TOOLS.brush), top = (s) => Math.max(...s.segs.flatMap((q) => flat([q])).map((q) => q[1])), foot = (s) => Math.min(...s.segs.flatMap((q) => flat([q])).map((q) => q[1]));
  const ring = glyph('Å', p).strokes.find((s) => s.role === 'accent');
  assert.ok(foot(ring) > p.H, 'the ring clears the letter');
  const dots = glyph('ü', p).strokes.filter((s) => s.role === 'dot');
  assert.equal(dots.length, 2);
  assert.equal(dots[0].at[1], dots[1].at[1]);
  assert.ok(Math.abs((dots[0].at[0] + dots[1].at[0]) / 2 - glyph('ü', p).W / 2) < 1, 'the dots are centred');
  assert.ok(dots[0].at[1] - dots[0].r > p.X, 'the dots clear the letter');
  assert.ok(foot(glyph('ç', p).strokes.find((s) => s.role === 'accent')) < -60);
  const slash = glyph('Ø', p).strokes.find((s) => s.role === 'slash');
  assert.ok(top(slash) > p.H && foot(slash) < 0);
  for (const ch of 'éèêñãå') assert.ok(glyph(ch, p).strokes.filter((s) => s.role === 'accent').every((s) => foot(s) > p.X - 1), ch);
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
