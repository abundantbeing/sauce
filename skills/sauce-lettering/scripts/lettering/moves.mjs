import { clamp, far, lerp, trace } from './geometry.mjs';
import { FLAT, OBJECTS } from './objects.mjs';

const barOf = (g) => g.strokes.findIndex((s) => s.role === 'bar');
const swapBar = (g, i, next) => ({ ...g, strokes: g.strokes.flatMap((s, k) => (k === i ? next(s) : [s])) });
const RING = /[OoQ0]/;
const COUNTER = { O: 0.5, Q: 0.5, 0: 0.5, o: 0.5, D: 0.52, C: 0.56, c: 0.56, U: 0.5, u: 0.5, b: 0.56, p: 0.56, d: 0.44, q: 0.44, G: 0.45 };
const TALL_COUNTER = /[OQ0DCUG]/;

function reseat(g, i, y) {
  return swapBar(g, i, (s) => {
    const edges = [s.segs[0][0], s.segs.at(-1).at(-1)];
    const xs = edges.map((q, k) => {
      if (s[k ? 'end' : 'start'] !== 'join') return q[0];
      const near = g.strokes.filter((t) => t !== s && t.segs.length).flatMap((t) => trace(t.segs, 8)).filter((o) => Math.abs(o.p[1] - y) < 24).sort((a, b) => Math.abs(a.p[0] - q[0]) - Math.abs(b.p[0] - q[0]));
      return near[0]?.p[0] ?? q[0];
    });
    return [{ ...s, segs: [[[xs[0], y], [xs[1], y]]] }];
  });
}

const needBar = (g, name) => { const i = barOf(g); if (i < 0) throw new Error(`"${g.ch}" has no crossbar to ${name}; try it on A, E, F, H, t or f`); return i; };
const needRing = (g, name) => { if (!RING.test(g.ch)) throw new Error(`"${name}" needs a round letter: O, Q, o or 0`); };
const spoke = (x0, y0, x1, y1, more = {}) => ({ role: 'spoke', segs: [[[x0, y0], [x1, y1]]], start: 'square', end: 'square', closed: false, ...more });

const heightOf = (g, p) => (/[a-z]/.test(g.ch) ? p.X : p.H);

export const MOVES = {
  wave: {
    about: 'the crossbar becomes a wave (water, air, sound)',
    shape(g) {
      return swapBar(g, needBar(g, 'wave'), (s) => {
        const [a, b] = [s.segs[0][0], s.segs.at(-1).at(-1)], l = b[0] - a[0], rise = clamp(l * 0.26, 60, 130), m = [(a[0] + b[0]) / 2, a[1]];
        return [{ ...s, segs: [[a, [a[0] + l * 0.17, a[1] + rise], [m[0] - l * 0.17, a[1] + rise], m], [m, [m[0] + l * 0.17, a[1] - rise], [b[0] - l * 0.17, a[1] - rise], b]] }];
      });
    },
  },
  'no-bar': { about: 'A without its crossbar: a peak, a tent, a roof', shape(g) { if (g.ch !== 'A') throw new Error('"no-bar" only reads on a capital A'); return swapBar(g, needBar(g, 'drop'), () => []); } },
  'high-bar': { about: 'the crossbar pushed up', shape: (g, p) => { const i = needBar(g, 'raise'), y = g.strokes[i].segs[0][0][1]; return reseat(g, i, Math.min(y + p.H * 0.16, p.H * 0.7)); } },
  'low-bar': { about: 'the crossbar dropped toward the foot', shape: (g, p) => { const i = needBar(g, 'lower'), y = g.strokes[i].segs[0][0][1]; return reseat(g, i, Math.max(y - p.H * 0.18, p.H * 0.13, g.h * 0.5 + p.H * 0.1)); } },
  low: { about: 'one letter hangs below the line', lift: -0.2 },
  high: { about: 'one letter climbs above the line', lift: 0.17 },
  join: { about: 'shares its edge with the next letter', joins: true },
  sweep: { about: 'the leg of R, K, k or the tail of Q runs on under the next letters', sweeps: true },
  rays: {
    about: 'O smaller, with rays round it (a sun, a lamp, a spark)',
    shape(g, p) {
      needRing(g, 'rays');
      const H = heightOf(g, p), k = 0.62, cx = g.W / 2, cy = H / 2, rx = (g.W / 2) * k, ry = (H / 2) * k;
      const strokes = g.strokes.filter((s) => s.closed).slice(0, 1).map((s) => ({ ...s, fine: 0.72, segs: s.segs.map((q) => q.map(([x, y]) => [cx + (x - cx) * k, cy + (y - cy) * k])) }));
      const at = (a, r) => [cx + Math.cos(a) * rx * r, cy + Math.sin(a) * ry * r], n = 10;
      return { ...g, strokes: [...strokes, ...Array.from({ length: n }, (_, i) => { const a = (i * 2 * Math.PI) / n + Math.PI / 2, q0 = at(a, 1.27), q1 = at(a, 1.62); return spoke(...q0, ...q1, { fine: 0.46 }); })] };
    },
  },
  hands: { about: 'O with two clock hands', shape(g, p) { needRing(g, 'hands'); const H = heightOf(g, p), c = [g.W / 2, H / 2], tall = H / 2 - g.h, wide = g.W / 2 - g.w; return { ...g, strokes: [...g.strokes, spoke(c[0], c[1] - g.h * 0.2, c[0], c[1] + tall * 0.7, { fine: Math.min(0.44, 66 / g.w) }), spoke(c[0] - g.w * 0.14, c[1], c[0] + wide * 0.72, c[1], { fine: Math.min(0.44, 66 / g.w) })] }; } },
  spokes: {
    about: 'O as a wheel',
    shape(g, p) {
      needRing(g, 'spokes');
      const H = heightOf(g, p), c = [g.W / 2, H / 2], rx = g.W / 2 - g.w * 0.8, ry = H / 2 - g.h * 0.8, lines = [];
      for (let i = 0; i < 3; i++) { const a = (i * Math.PI) / 3 + Math.PI / 2; lines.push(spoke(c[0] - Math.cos(a) * rx, c[1] - Math.sin(a) * ry, c[0] + Math.cos(a) * rx, c[1] + Math.sin(a) * ry, { fine: 0.34 })); }
      return { ...g, strokes: [...g.strokes, ...lines] };
    },
  },
  handle: {
    about: 'U as a cup',
    shape(g, p) {
      if (!/[Uu]/.test(g.ch)) throw new Error('"handle" needs a U');
      const H = heightOf(g, p), x = g.W - g.w / 2, r = H * 0.2, y = H * 0.62, k = 0.5523 * r;
      const segs = [[[x, y + r], [x + r * 0.5, y + r], [x + r * 1.15, y + k * 1.2], [x + r * 1.15, y]], [[x + r * 1.15, y], [x + r * 1.15, y - k * 1.2], [x + r * 0.5, y - r], [x, y - r]]];
      return { ...g, W: g.W + r * 1.15 + g.w * 0.12, strokes: [...g.strokes, { role: 'hook', segs, start: 'join', end: 'join', closed: false, fine: 0.54 }] };
    },
  },
  candle: {
    about: 'I, i or l shortened, with a flame above it',
    shape(g, p) {
      if (!/[Iil1]/.test(g.ch)) throw new Error('"candle" needs an I, i, l or 1');
      const top = g.ch === 'i' ? p.X : p.H * 0.72, size = Math.max(g.w * 1.5, p.H * 0.24);
      const strokes = g.strokes.filter((s) => s.role !== 'dot').map((s) => ({ ...s, segs: s.segs.map((q) => q.map(([x, y]) => [x, Math.min(y, top - p.e)])) }));
      return { ...g, strokes, extras: [{ name: 'flame', at: [g.W / 2, top + size * 0.56], size }] };
    },
  },
};

for (const name of Object.keys(OBJECTS)) {
  MOVES[name] = {
    about: `a ${name} in place of a dot, on the crossbar, or in the counter`,
    shape(g, p) {
      const wide = 1 / (FLAT[name] || 1), dot = g.strokes.findIndex((s) => s.role === 'dot');
      if (dot >= 0 && /[ij!?.]/.test(g.ch)) {
        const d = g.strokes[dot], size = d.r * 2.9 * Math.min(wide, 1.35);
        return { ...g, strokes: g.strokes.filter((_, i) => i !== dot), extras: [{ name, at: [d.at[0], d.at[1] + (g.ch === 'i' || g.ch === 'j' ? size * 0.12 : 0)], size }] };
      }
      const bar = barOf(g);
      if (bar >= 0 && /[AHEF]/.test(g.ch)) {
        const s = g.strokes[bar], [a, b] = [s.segs[0][0], s.segs.at(-1).at(-1)], inner = far(a, b) - g.w * (g.ch === 'A' ? 1.15 : g.ch === 'H' ? 1.1 : 0.6);
        const size = Math.min(inner * 1.04, p.H * 0.34 * wide), y = g.ch === 'A' ? Math.max(a[1], size * (FLAT[name] || 1) * 0.42) : a[1];
        return { ...swapBar(g, bar, () => []), extras: [{ name, at: [g.ch === 'E' || g.ch === 'F' ? a[0] + g.w * 0.62 + size / 2 : (a[0] + b[0]) / 2, y], size }] };
      }
      const place = COUNTER[g.ch];
      if (!place) throw new Error(`there is no room for a ${name} in "${g.ch}"; use i, j, ?, !, a full stop, A, E, F, H or a round letter`);
      const H = TALL_COUNTER.test(g.ch) ? p.H : p.X;
      return { ...g, extras: [...(g.extras || []), { name, at: [g.W * place, H / 2], size: Math.min(g.W - g.w * 2.1, (H - g.h * 2) * wide) * 0.72 }] };
    },
  };
}

export function readCuts(text, cut) {
  if (!cut) return [];
  const chars = [...text];
  return String(cut).split(',').map((item) => {
    const [where, idea] = item.split(':').map((x) => x.trim());
    const letter = where && [...where][0], nth = Number(where?.slice(letter?.length) || 1);
    const move = MOVES[idea];
    if (!move) throw new Error(`unknown cut "${idea || item}"; use <letter>:<move> with one of ${Object.keys(MOVES).join(', ')}`);
    let seen = 0;
    const same = (a, b) => a === b || a.toLocaleLowerCase('en') === b.toLocaleLowerCase('en');
    const index = chars.findIndex((c) => same(c, letter) && ++seen === nth);
    if (index < 0) throw new Error(`the name has no "${where}" to cut`);
    if (move.sweeps && !/[RKkQ]/.test(chars[index])) throw new Error('"sweep" needs an R, K, k or Q');
    return { index, idea, ...move, ...(move.joins ? { touch: index + 1 } : {}) };
  });
}

export function sweepOut(glyphs, index, p) {
  const at = glyphs.findIndex((g) => g.index === index), g = glyphs[at];
  let last = at;
  while (last + 1 < glyphs.length && last - at < 3 && !/[gjpqyQJ,]/.test(glyphs[last + 1].ch)) last++;
  const reach = Math.max(glyphs[last].x + glyphs[last].W * 0.9, g.x + g.W + p.H * 0.35), y = p.H * 0.16;
  const pick = g.strokes.map((s, i) => [s, i]).filter(([s]) => ['leg', 'diag', 'tail'].includes(s.role) || (g.ch === 'Q' && !s.closed)).sort((a, b) => b[0].segs.at(-1).at(-1)[0] - a[0].segs.at(-1).at(-1)[0])[0];
  if (!pick) return glyphs;
  const [s, i] = pick, a = s.segs[0][0], b = s.segs.at(-1).at(-1), drop = lerp(a[1], b[1], 0.62), over = lerp(a[0], b[0], 0.62);
  const segs = [[a, [lerp(a[0], over, 0.6), lerp(a[1], drop, 0.6)], [lerp(over, b[0], 0.7), y], [Math.max(b[0], over) + p.H * 0.12, y]], [[Math.max(b[0], over) + p.H * 0.12, y], [Math.max(b[0], over) + p.H * 0.3, y], [reach - p.H * 0.2, y], [reach, y - p.H * 0.02]]];
  const strokes = g.strokes.map((t, k) => (k === i ? { ...s, role: 'tail', segs, end: 'plumb' } : t));
  return glyphs.map((q, k) => (k === at ? { ...q, strokes } : q));
}
