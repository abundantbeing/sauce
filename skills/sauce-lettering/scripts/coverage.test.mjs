import { test } from 'node:test';
import assert from 'node:assert/strict';
import { drawName, toSvg, TOOLS } from './letters.mjs';

const IDS = Object.keys(TOOLS);
const LETTERS = [...'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789'];
const REST = [...'&.\'-,:!?/+åäöøæüßéèêçñãõíóúýðþłœÅÄÖØÆÜÉÈÊÇÑÃÕÍÓÚÝÐÞŁŒšžčŠŽČğűů'];
const COLOURS = { ink: '#22303a', accent: '#c4472d', ground: '#ffffff' };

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
