import { dice, hash } from './geometry.mjs';
import { alphabetFor, drawName } from './draw.mjs';
import { deal, hand } from './hand.mjs';
import { canvas, png } from './raster.mjs';
import { setLine } from './setting.mjs';
import { plainLayers } from './strokes.mjs';
import { palette, rgb } from './colour.mjs';
import { bounds, paintLayers } from './svg.mjs';

const RIVALS = { A: 'JRH', J: 'UAI', U: 'JVO', V: 'UY', O: 'QDC', Q: 'OG', D: 'OB', C: 'GO', G: 'CQ', B: 'RPE', R: 'BPK', P: 'RF', E: 'FB', F: 'EP', H: 'NMK', M: 'WN', N: 'HM', W: 'MV', S: 'ZB', Z: 'SX', K: 'XR', X: 'KY', Y: 'VT', T: 'IY', I: 'TL', L: 'IE', a: 'oes', o: 'aec', e: 'co', c: 'eo', n: 'uhm', u: 'nv', h: 'nbk', b: 'hdp', d: 'bqa', p: 'qb', q: 'pg', g: 'qy', y: 'gv', v: 'uy', w: 'vm', m: 'nw', r: 'nf', s: 'az', z: 's', t: 'fl', f: 'tr', l: 'ti', i: 'jl', j: 'i', k: 'hx', x: 'kz' };
const canon = (ch) => ('cosvwxzukp'.includes(ch) ? ch.toUpperCase() : ch);

export function scramble(shown, seed) {
  const { used } = alphabetFor(shown), d = dice(`${seed}|reading line`), pool = used.filter((c) => /[\p{L}\d&]/u.test(c)), extra = [];
  for (const ch of pool) for (const r of RIVALS[ch] || '') if (!pool.includes(r) && !extra.includes(r) && extra.length < Math.max(4, 14 - pool.length)) { extra.push(r); break; }
  const line = [...pool, ...extra].slice(0, 16);
  for (let i = line.length - 1; i > 0; i--) { const k = Math.floor(d() * (i + 1)); [line[i], line[k]] = [line[k], line[i]]; }
  return line;
}

export const answerKey = (line, salt) => line.map((ch, i) => hash(`${salt}|${i}|${canon(ch)}`).toString(36));

export function readBack(key, saw) {
  const said = [...String(saw).replace(/\s/g, '')], wrong = [];
  key.marks.forEach((mark, i) => { if (!said[i] || hash(`${key.salt}|${i}|${canon(said[i])}`).toString(36) !== mark) wrong.push(i + 1); });
  return { wrong, short: said.length !== key.marks.length, count: key.marks.length };
}

const LABEL = { weight: 0.105, width: 0.95, round: 0.9, open: 0.8, waist: 0.5, even: 0.7, branch: 0.6, x: 0.74, contrast: 0, stress: 0, full: 0.03, arm: 0.88, slant: 0, forms: { A: 'point', E: 'square', G: 'bar', I: 'plain', J: 'plain', K: 'branch', M: 'deep', P: 'shut', Q: 'cross', R: 'leg', Y: 'fork', a: 'double', e: 'flat', g: 'single', l: 'plain', t: 'hook', y: 'fork', and: 'loop' } };

function label(board, text, x, y, cap, ink) {
  const spec = { line: true, weight: [0.1, 0.1] }, p = hand(deal('label', spec, LABEL), spec), layers = plainLayers(setLine(text, p, { track: 1.1 }).glyphs, p), [bx, , w] = bounds(layers), s = cap / 1000;
  paintLayers(board, layers, palette({ ink, ground: '#ffffff' }), { x: bx, y: -1100, scale: s, dx: x, dy: y, width: Math.ceil(w * s) + 3, height: Math.ceil(1500 * s) });
}

const block = (board, x, y, w, h, color) => { const c = rgb(color); for (let j = Math.max(0, y); j < Math.min(board.height, y + h); j++) for (let i = Math.max(0, x); i < Math.min(board.width, x + w); i++) { const k = (j * board.width + i) * 3; [board.px[k], board.px[k + 1], board.px[k + 2]] = c; } };

function stamp(board, drawing, x, y, scale, only) {
  const [bx, by, w, h] = drawing.box;
  paintLayers(board, drawing.layers, drawing.colours, { x: bx - 1 / scale, y: by - 1 / scale, scale, dx: Math.round(x), dy: Math.round(y), width: Math.ceil(w * scale) + 3, height: Math.ceil(h * scale) + 3, only });
}

function zoomed(board, drawing, x, y, scale, times, ground, only) {
  const [, , w, h] = drawing.box, small = canvas(Math.ceil(w * scale) + 3, Math.ceil(h * scale) + 3, rgb(ground));
  stamp(small, drawing, 0, 0, scale, only);
  for (let j = 0; j < small.height * times; j++) for (let i = 0; i < small.width * times; i++) {
    const tx = Math.round(x) + i, ty = Math.round(y) + j;
    if (tx < 0 || ty < 0 || tx >= board.width || ty >= board.height) continue;
    const a = (Math.floor(j / times) * small.width + Math.floor(i / times)) * 3, b = (ty * board.width + tx) * 3;
    for (let c = 0; c < 3; c++) board.px[b + c] = small.px[a + c];
  }
}

export function sheet(options, settled) {
  const W = 1400, M = 60, page = options.colours.ground || '#ffffff', common = { ...options, as: settled.casing, fixed: settled.fixed, extra: settled.extra };
  const big = drawName(common), small = drawName({ ...common, small: true }), line = scramble(settled.shown, `${options.seed ?? options.text}|${options.tool}`);
  const spread = Object.fromEntries(line.map((_, i) => [i, i ? 150 : 0])), { cut, ...bare } = common;
  const lineBig = drawName({ ...bare, text: line.join(''), as: 'typed', extra: spread }), lineSmall = drawName({ ...bare, text: line.join(''), as: 'typed', extra: spread, small: true });
  const [, , bw, bh] = big.box, hero = Math.min((W - M * 2) / bw, 300 / 1000), half = Math.min((W / 2 - M * 1.5) / bw, 150 / 1000), [, , sw, sh] = small.box;
  const readScale = Math.min((W - M * 2) / lineBig.box[2], 80 / 1000), head = 26 / 1000, tiny = 16 / 1000;
  const rows = [Math.round(bh * hero + 150), Math.round(bh * half + 130), Math.round(Math.max(sh * head * 3, 60) + 120), Math.round(Math.max(sh * tiny * 4, 50) + 110), Math.round(lineBig.box[3] * readScale + lineSmall.box[3] * head * 2 + 190)];
  const board = canvas(W, rows.reduce((a, b) => a + b, 0), [255, 255, 255]);
  const note = (text, x, y, ground) => label(board, text, x, y, 15, (rgb(ground).reduce((a, b) => a + b, 0) > 380 ? '#3a3a3a' : '#d8d8d8'));
  let y = 0;
  block(board, 0, y, W, rows[0], page); note(`${settled.shown}, hero size on the page colour`, M, y + 24, page); stamp(board, big, M, y + 86, hero); y += rows[0];
  block(board, 0, y, W / 2, rows[1], '#ffffff'); block(board, W / 2, y, W / 2, rows[1], '#000000');
  note('one colour, black', M, y + 24, '#ffffff'); note('one colour, white', W / 2 + M, y + 24, '#000000');
  stamp(board, big, M, y + 80, half, '#000000'); stamp(board, big, W / 2 + M, y + 80, half, '#ffffff'); y += rows[1];
  for (const [i, [cap, scale, times]] of [[26, head, 3], [16, tiny, 4]].entries()) {
    const h = rows[2 + i], third = Math.round(W / 3);
    [[page, null], ['#ffffff', '#000000'], ['#000000', '#ffffff']].forEach(([ground, only], k) => {
      block(board, k * third, y, third + 2, h, ground);
      const room = third - 50, fit = Math.min(times, Math.max(1, Math.floor((room - 10) / (sw * scale))));
      note(k ? `${cap}px` : `small version, ${cap}px and ${fit} times`, k * third + 24, y + 18, ground);
      stamp(board, small, k * third + 24, y + 50, scale, only);
      if (fit > 1) zoomed(board, small, k * third + 24, y + 62 + sh * scale, scale, fit, ground, only);
    });
    y += h;
  }
  block(board, 0, y, W, rows[4], page); note('read these letters back, left to right, before the name ships', M, y + 24, page);
  stamp(board, lineBig, M, y + 76, readScale); zoomed(board, lineSmall, M, y + 110 + lineBig.box[3] * readScale, head, Math.max(1, Math.min(2, Math.floor((W - M * 2) / (lineSmall.box[2] * head)))), page);
  const salt = hash(`${options.text}|${options.tool}|${options.seed}|salt`).toString(36);
  return { png: png(board), key: { name: settled.shown, tool: options.tool, seed: String(options.seed ?? options.text), salt, marks: answerKey(line, salt), read: false } };
}
