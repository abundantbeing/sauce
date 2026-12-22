import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { board } from '../../showcase/volume-2/ink/board.js';
import { closing } from '../../showcase/volume-2/ink/closing.js';

const SIZES = [{ cols: 56, rows: 84, wide: false }, { cols: 101, rows: 58, wide: true }, { cols: 158, rows: 60, wide: true }];
const HANDS = [{ u: .5, v: .5, gain: 0 }, { u: .7, v: .3, gain: 1 }];

function levels(scene, { cols, rows }, hand) {
  scene.pose(12, .03, hand, 9);
  return Array.from({ length: cols * rows }, (_, k) => scene.shade(k % cols, Math.floor(k / cols), 12, hand));
}

test('the cover draws a rich, finite picture at every size, with and without a hand on it', () => {
  for (const size of SIZES) for (const hand of HANDS) {
    const drawn = levels(board(size), size, hand);
    assert.ok(drawn.every((level) => Number.isFinite(level) && level >= 0 && level < 2), JSON.stringify(size));
    assert.ok(drawn.filter((level) => level > .09).length > drawn.length * .3, 'less than a third of the cells carry ink');
    assert.ok(drawn.some((level) => level > 1), 'nothing on the cover is bright');
  }
});

test('the bars start on the floor and the closing name waits for them', () => {
  const size = SIZES[1], name = () => ({ letters: new Float32Array(size.cols * size.rows).fill(1), warm: new Float32Array(size.cols * size.rows) });
  const end = closing(size, name);
  end.pose(12, .03, HANDS[0], 0);
  assert.equal(end.shade(50, 10, 12, HANDS[0]), 0);
  assert.ok(levels(end, size, HANDS[0]).filter((level) => level > 1).length > 1000);
});

test('the seam between two bands ends above the question under it', () => {
  const css = readFileSync(new URL('../../showcase/volume-2/volume.css', import.meta.url), 'utf8');
  const seam = Number(css.match(/\.band::before[^}]*height:\s*(\d+)px/)[1]), head = Number(css.match(/--head:\s*max\(([\d.]+)rem/)[1]) * 16;
  const phone = Number(css.match(/\.words \{ padding: ([\d.]+)rem var\(--edge\)/)[1]) * 16;
  assert.ok(head > seam + 8, `the question starts ${head}px down, the seam is ${seam}px tall`);
  assert.ok(phone > seam + 8, `on phones the question starts ${phone}px down, the seam is ${seam}px tall`);
});
