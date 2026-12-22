import { rgb } from './colour.mjs';
import { deal, hand } from './hand.mjs';
import { canvas } from './raster.mjs';
import { setLine } from './setting.mjs';
import { plainLayers } from './strokes.mjs';
import { bounds, paintLayers } from './svg.mjs';

export const SIZES = { hero: 72, header: 26 };
const PLAIN = { A: 'point', E: 'square', G: 'bar', I: 'plain', J: 'plain', K: 'branch', M: 'deep', P: 'shut', Q: 'cross', R: 'leg', Y: 'fork', a: 'double', e: 'flat', g: 'single', l: 'plain', t: 'hook', y: 'fork', mouth: 'mouth', and: 'loop' };
const NEUTRAL = { open: 0.75, waist: 0.5, even: 0.6, branch: 0.6, x: 0.72, contrast: 0.08, stress: 0, full: 0.03, arm: 0.88, slant: 0 };

const lightness = ([r, g, b]) => 0.2126 * r + 0.7152 * g + 0.0722 * b;

export function picture(layers, colours, cap, p) {
  const [x0, , w] = bounds(layers), scale = cap / p.H, top = -(p.H * 1.42), height = Math.ceil((p.H * 1.42 + p.desc + 40) * scale), width = Math.max(2, Math.ceil(w * scale) + 2);
  const ground = rgb(colours.hex('ground')), board = canvas(width, height, ground);
  paintLayers(board, layers, colours, { x: x0 - 1 / scale, y: top, scale, width, height });
  const ink = new Float32Array(width * height), base = lightness(ground);
  let most = 0;
  for (let i = 0; i < ink.length; i++) {
    const c = [board.px[i * 3], board.px[i * 3 + 1], board.px[i * 3 + 2]];
    ink[i] = Math.max(Math.abs(lightness(c) - base), Math.hypot(c[0] - ground[0], c[1] - ground[1], c[2] - ground[2]) * 0.45);
    most = Math.max(most, ink[i]);
  }
  if (most) for (let i = 0; i < ink.length; i++) ink[i] = Math.min(1, (ink[i] / most) * 1.25);
  return { width, height, ink };
}

function spread(on, width, height) {
  const far = new Float32Array(width * height), D = Math.SQRT2;
  for (let i = 0; i < far.length; i++) far[i] = on[i] ? 0 : 1e4;
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
    const i = y * width + x;
    let v = far[i];
    if (!v) continue;
    if (x) v = Math.min(v, far[i - 1] + 1);
    if (y) { v = Math.min(v, far[i - width] + 1); if (x) v = Math.min(v, far[i - width - 1] + D); if (x < width - 1) v = Math.min(v, far[i - width + 1] + D); }
    far[i] = v;
  }
  for (let y = height - 1; y >= 0; y--) for (let x = width - 1; x >= 0; x--) {
    const i = y * width + x;
    let v = far[i];
    if (!v) continue;
    if (x < width - 1) v = Math.min(v, far[i + 1] + 1);
    if (y < height - 1) { v = Math.min(v, far[i + width] + 1); if (x < width - 1) v = Math.min(v, far[i + width + 1] + D); if (x) v = Math.min(v, far[i + width - 1] + D); }
    far[i] = v;
  }
  return far;
}

export function bones(pic, cap) {
  const pad = Math.ceil(cap * 0.5), width = pic.width + pad * 2, height = pic.height, on = new Uint8Array(width * height), off = new Uint8Array(width * height).fill(1);
  for (let y = 0; y < height; y++) for (let x = 0; x < pic.width; x++) if (pic.ink[y * pic.width + x] > 0.36) { const i = y * width + x + pad; on[i] = 1; off[i] = 0; }
  const reach = spread(on, width, height), depth = spread(off, width, height), size = on.reduce((n, v) => n + v, 0), x = new Int32Array(size), row = new Int32Array(size), weight = new Float32Array(size);
  for (let i = 0, n = 0; i < on.length; i++) if (on[i]) { x[n] = i % width; row[n] = i - x[n]; weight[n] = 1 / Math.max(1, depth[i]); n++; }
  return { width, reach, x, row, weight, size, inner: pic.width, cap };
}

function travel(from, to, shift, most, stride) {
  let sum = 0, total = 0;
  for (let i = 0; i < from.size; i += stride) {
    const at = from.x[i] + shift, w = from.weight[i];
    total += w;
    if (at < 0 || at >= to.width) sum += w * most;
    else { const far = to.reach[Math.round((from.row[i] / from.width) * to.width) + at]; sum += w * (far < most ? far : most); }
  }
  return sum / (total || 1);
}

export function distance(a, b, stride = 1) {
  const slack = b.inner - a.inner, half = Math.round(slack / 2), most = a.cap * 0.3;
  let best = Infinity;
  for (const s of slack ? [0, half, slack] : [0]) best = Math.min(best, (travel(a, b, s, most, stride) + travel(b, a, -s, most, stride)) / 2);
  return best / a.cap;
}

const widen = (pic, width) => {
  if (pic.width === width) return pic;
  const ink = new Float32Array(width * pic.height), k = pic.width / width;
  for (let y = 0; y < pic.height; y++) for (let x = 0; x < width; x++) {
    const at = (x + 0.5) * k - 0.5, i = Math.floor(at), f = at - i, get = (c) => (c < 0 || c >= pic.width ? 0 : pic.ink[y * pic.width + c]);
    ink[y * width + x] = get(i) * (1 - f) + get(i + 1) * f;
  }
  return { width, height: pic.height, ink };
};

const plainPictures = new Map();

function plainSet(chars, traits, colours, cap, round, forms) {
  const key = [chars.join(''), traits.weight.toFixed(3), traits.width.toFixed(2), traits.slant.toFixed(1), cap, round, JSON.stringify(forms), colours.hex('ink'), colours.hex('ground')].join('|');
  if (!plainPictures.has(key)) {
    const spec = { weight: [0.1, 0.2], hand: {} }, p = hand(deal('plain', spec, { ...NEUTRAL, weight: Math.max(0.09, Math.min(traits.weight, 0.2)), width: traits.width, slant: traits.slant, round, forms: { ...PLAIN, ...forms } }), spec);
    plainPictures.set(key, new Map(chars.map((ch) => [ch, picture(plainLayers(setLine(ch, p).glyphs, p), colours, cap, p)])));
  }
  return plainPictures.get(key);
}

export const FLOOR = 0.0026;

const WIDTHS = [0.16, 0.34, 0.56, 0.8, 1.1];
const templates = new Map();

function template(ch, set, width, cap) {
  const pic = set.get(ch);
  if (!templates.has(pic)) templates.set(pic, new Map());
  const sizes = templates.get(pic);
  if (!sizes.has(width)) sizes.set(width, bones(widen(pic, width), cap));
  return sizes.get(width);
}

export function judge({ chars, focus = chars, drawn, traits, colours, cap }) {
  const pics = new Map(chars.map((ch) => [ch, bones(drawn.get(ch), cap)])), found = [];
  const readers = [plainSet(chars, traits, colours, cap, 0.92, {}), plainSet(chars, traits, colours, cap, 0.5, { a: 'single', y: 'cup', I: 'slab', l: 'tail', t: 'plain', J: 'cap', Y: 'cup', E: 'round', M: 'splay', g: 'flat' })];
  const { I, l, J, E, M, Y, y, a: a1, g, t } = traits.forms, own1 = plainSet(chars, traits, colours, cap, 0.92, { I, l, J, E, M, Y, y, a: a1, g, t }), plain = (ch) => template(ch, own1, own1.get(ch).width, cap);
  for (let i = 0; i < chars.length; i++) for (let j = i + 1; j < chars.length; j++) {
    const [a, b] = [chars[i], chars[j]];
    if (distance(pics.get(a), pics.get(b), 5) > 0.03) continue;
    const own = distance(pics.get(a), pics.get(b));
    if (own > 0.02) continue;
    const usual = distance(plain(a), plain(b));
    if (own < (/[Il1]/.test(a) && /[Il1]/.test(b) ? 0.012 : own < usual * 0.6 ? FLOOR : FLOOR * 0.6) || own < usual * 0.36) found.push({ kind: 'close', a, b, distance: Number(own.toFixed(4)), usual: Number(usual.toFixed(4)), cap });
  }
  for (const ch of focus) {
    if (!pics.has(ch)) continue;
    const own = drawn.get(ch), width = Math.round(cap * WIDTHS.reduce((best, w) => (Math.abs(w * cap - own.width) < Math.abs(best * cap - own.width) ? w : best))), pic = bones(widen(own, width), cap);
    const score = (other) => Math.min(...readers.map((r) => distance(pic, template(other, r, width, cap)))), mine = score(ch);
    if (mine < 0.008) continue;
    let rival = null;
    for (const other of chars) if (other !== ch && !twins(ch, other) && THIN.test(ch) === THIN.test(other)) { const s = score(other); if (s < mine * 0.72 && (!rival || s < rival.score)) rival = { other, score: s }; }
    if (rival) found.push({ kind: 'reads-as', a: ch, b: rival.other, distance: Number(rival.score.toFixed(4)), usual: Number(mine.toFixed(4)), cap });
  }
  return found;
}

const THIN = /[Iil1j]/;
const TWINS = ['Il1', 'O0', 'Oo', 'S5', 'Zz2', 'Vv', 'Ww', 'Xx', 'Cc', 'Ss', 'Pp', 'Kk', 'Uu', 'Yy', '69'];
const twins = (a, b) => TWINS.some((t) => t.includes(a) && t.includes(b));

export const PAIRS = [['rn', 'm'], ['cl', 'd'], ['vv', 'w'], ['nn', 'm'], ['VV', 'W'], ['cI', 'd']];
