import { clamp, cross, far, lerp, mapPath, outline, oval, trace } from './geometry.mjs';
import { glyph } from './alphabet.mjs';
import { fill, polysOf } from './raster.mjs';

export const isStraight = (s) => ['diag', 'leg', 'slash'].includes(s.role);

export const widthOf = (stroke, g, p, scale = 1) => (d, at, total) => {
  let m = (stroke.fine || 1) * scale;
  if (stroke.taper) {
    const reach = total * 0.36, ease = (v) => v * v * (3 - 2 * v);
    m *= Math.min(lerp(stroke.taper[0], 1, ease(clamp(at / reach, 0, 1))), lerp(stroke.taper[1], 1, ease(clamp((total - at) / reach, 0, 1))));
  }
  return isStraight(stroke) ? m * p.pen(d[0], -d[1], !stroke.firm) * g.density : [m * g.w, m * g.h];
};

export const CUTS = {
  level: () => (q) => [q, [1, 0]],
  plumb: () => (q) => [q, [0, 1]],
  corner: (g) => (q) => [[q[0] + g.w / 2, q[1]], [0, 1]],
};

export const endCut = (kind, g) => CUTS[kind]?.(g) || null;

export function solid(stroke, g, p, scale = 1) {
  if (stroke.role === 'dot') return [oval(...stroke.at, stroke.r * scale)];
  return outline(stroke.segs, widthOf(stroke, g, p, scale), { closed: stroke.closed, start: stroke.closed ? null : endCut(stroke.start, g), end: stroke.closed ? null : endCut(stroke.end, g) });
}

export const plainShapes = (g, p) => (p.line
  ? g.strokes.map((s) => (s.role === 'dot' ? { paths: [oval(...s.at, s.r)] } : { paths: [s.segs], stroke: g.w * (s.fine || 1), closed: s.closed }))
  : g.strokes.map((s) => ({ paths: solid(s, g, p) })));

const ROW = 14;

function profile(g, p) {
  const scale = 1 / ROW, top = -Math.ceil((p.asc + 420) / ROW) * ROW, height = Math.ceil((p.asc + 420 + p.desc + 120) / ROW), pad = 30, width = Math.ceil(g.W / ROW) + pad * 2;
  const turned = { ...g, strokes: g.strokes.map((s) => shear(s, 0, 0)) };
  const cover = fill(plainShapes(turned, p).flatMap(polysOf), { x: -pad * ROW, y: top, scale, width, height, rows: 2 });
  const l = [], r = [];
  for (let j = 0; j < height; j++) {
    let a = null, b = null;
    for (let i = 0; i < width; i++) if (cover[j * width + i] > 0.3) { a ??= i; b = i + 1; }
    l.push(a === null ? null : (a - pad) * ROW); r.push(b === null ? null : g.W - (b - pad) * ROW);
  }
  return { l, r, top };
}

export function gapBetween(a, b, p, track, touch = false) {
  const target = (0.215 - 0.42 * p.weight) * p.H * lerp(0.9, 1.12, (p.width - 0.8) / 0.5) * track, cap = target * 1.5;
  let sum = 0, weight = 0, tight = Infinity;
  a.r.forEach((ra, j) => {
    const y = -(a.top + j * ROW), lb = b.l[j];
    if (ra !== null && lb !== null) tight = Math.min(tight, ra + lb);
    const near = [-1, 0, 1].map((k) => (a.r[j + k] ?? 1e6) + (b.l[j + k] ?? 1e6));
    tight = Math.min(tight, ...near.filter((n) => n < 1e6));
    if (y < 0 || y > p.H) return;
    const zone = p.hasSmall ? (y <= p.X ? 1 : ra !== null && lb !== null ? 0.8 : 0.12) : 1;
    sum += (Math.min(ra ?? cap, cap) + Math.min(lb ?? cap, cap)) * zone; weight += zone;
  });
  const floor = Math.max(target * 0.42, 34);
  return touch ? -tight - touch : Math.max(target * 1.12 - sum / weight, Number.isFinite(tight) ? floor - tight : -target);
}

const shear = (s, dx, lean, size = 1) => {
  const move = ([x, y]) => [x * size + dx + y * lean * size, -y * size];
  return { ...s, segs: mapPath(s.segs, move), ...(s.at ? { at: move(s.at), r: s.r * size } : {}) };
};

export function cased(text, how) {
  if (how === 'upper') return text.replace(/ß/g, 'SS').toLocaleUpperCase('en');
  if (how === 'lower') return text.toLocaleLowerCase('en');
  if (how === 'title') return text.toLocaleLowerCase('en').replace(/(^|[\s\-/])(\p{L})/gu, (m, a, b) => a + b.toLocaleUpperCase('en'));
  return text;
}

const raise = (s, dy) => ({ ...s, segs: mapPath(s.segs, ([x, y]) => [x, y + dy]), ...(s.at ? { at: [s.at[0], s.at[1] + dy] } : {}) });
const RIGHT_STEM = /[HIMNUJdhmnuail]/, LEFT_STEM = /[BDEFHIKLMNPRUbhkmnpril]/;

export function setLine(text, p, { track = 1, moves = [], extra = {} } = {}) {
  const lean = Math.tan((p.slant * Math.PI) / 180), chars = [...text], placed = [];
  let x = 0, before = null, word = 0;
  chars.forEach((ch, i) => {
    if (/\s/.test(ch)) { x += p.H * lerp(0.24, 0.32, clamp(p.width - 0.8, 0, 1)) + (before ? 0 : 0); before = null; word = 1; return; }
    let g = glyph(ch, p);
    for (const move of moves) {
      if (move.index !== i) continue;
      if (move.shape) g = { ...g, ...move.shape(g, p) };
      if (move.lift) g = { ...g, strokes: g.strokes.map((s) => raise(s, move.lift * p.H)), extras: (g.extras || []).map((e) => ({ ...e, at: [e.at[0], e.at[1] + move.lift * p.H] })) };
    }
    const edge = profile(g, p), touch = moves.some((m) => m.touch === i);
    if (before) x += gapBetween(before.edge, edge, p, track, touch && (RIGHT_STEM.test(before.ch) && LEFT_STEM.test(ch) ? g.w : g.w * 0.3)) + (extra[i] || 0);
    else if (word) x += 0;
    placed.push({ ...g, index: i, x, edge });
    before = { edge, ch };
    x += g.W;
  });
  return { width: x, glyphs: placed.map(({ edge, ...g }) => ({ ...g, strokes: g.strokes.map((s) => shear(s, g.x, lean)), extras: (g.extras || []).map((e) => ({ ...e, at: [e.at[0] + g.x + e.at[1] * lean, -e.at[1]] })) })) };
}

export function meetings(g) {
  const list = [];
  const strokes = g.strokes.filter((s) => s.role !== 'dot' && s.role !== 'accent');
  strokes.forEach((s, i) => {
    if (s.closed) return;
    const line = trace(s.segs, 16);
    for (const [end, o] of [['start', line[0]], ['end', line.at(-1)]]) {
      let best = null;
      strokes.forEach((t, k) => {
        const walk = trace(t.segs, 16), total = walk.at(-1).s;
        for (const q of walk) {
          if (t === s && Math.min(Math.abs(q.s - (end === 'start' ? 0 : total)), total) < g.w * 2.2) continue;
          if (t !== s && !t.closed && ((t.start === 'join' && q.s < g.w * 0.6) || (t.end === 'join' && total - q.s < g.w * 0.6))) continue;
          const l = far(q.p, o.p);
          if (l < g.w * 0.8 && (!best || l < best.far)) best = { far: l, host: k, p: q.p, d: q.d, s: q.s, total, dot: q };
        }
      });
      if (best) list.push({ stroke: i, end, at: o.p, ...best, along: Math.abs(cross(o.d, best.d)) < 0.3 });
    }
  });
  return { strokes, list };
}
