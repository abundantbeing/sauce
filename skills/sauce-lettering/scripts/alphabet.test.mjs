import { test } from 'node:test';
import assert from 'node:assert/strict';
import { drawName, settle, toSvg, TOOLS } from './letters.mjs';
import { glyph } from './lettering/alphabet.mjs';
import { deal, hand } from './lettering/hand.mjs';
import { judge, picture, SIZES } from './lettering/legible.mjs';
import { palette } from './lettering/colour.mjs';
import { far, flat, trace } from './lettering/geometry.mjs';
import { solid } from './lettering/setting.mjs';

const IDS = Object.keys(TOOLS);
const COLOURS = { ink: '#22303a', accent: '#c4472d', ground: '#ffffff' };
const skeleton = (ch, seed, tool = 'cut') => JSON.stringify(glyph(ch, hand(deal(seed, TOOLS[tool]), TOOLS[tool])).strokes.map((s) => s.segs.map((q) => q.map((p) => p.map(Math.round)))));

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
