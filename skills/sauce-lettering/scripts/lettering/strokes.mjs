import { add, cutPath, dot, far, left, oval, pathLength, placeAlong, polygon, reversePath, runsOf, same, sub, trace, unit } from './geometry.mjs';
import { isStraight, solid } from './setting.mjs';

export const area = (paint, paths, more = {}) => ({ paint, paths: paths.map((p) => same(p)), ...more });
export const filled = (paint, paths, more = {}) => ({ paint, paths, ...more });
export const spots = (paint, r, points) => ({ paint, stroke: r * 2, paths: points.map((q) => [[q, [q[0] + 1, q[1]]]]) });
export const line = (paint, stroke, paths, more = {}) => ({ paint, stroke, paths, ...more });
export const face = (points) => polygon(points);
export const whole = (g, p, scale) => g.strokes.flatMap((s) => solid(s, g, p, scale).map((c, i) => (s.closed && i ? reversePath(same(c)) : same(c))));

export const plainLayers = (glyphs, p, paint = 'ink') => (p.line
  ? glyphs.flatMap((g) => g.strokes.map((s) => (s.role === 'dot' ? area(paint, [oval(...s.at, s.r)]) : line(paint, g.w * (s.fine || 1), [s.segs], { closed: s.closed }))))
  : glyphs.map((g) => ({ paint, paths: whole(g, p) })));

const oneWaist = (s) => {
  if (s.role !== 'body' || s.start !== 'join' || s.end !== 'join' || s.segs.length < 4 || far(s.segs[0][0], s.segs.at(-1).at(-1)) > 4 || s.segs.at(-1).length !== 2) return s;
  return { ...s, segs: s.segs.slice(0, -1) };
};

export function splitCrossings(raw) {
  const out = [], g = { ...raw, strokes: raw.strokes.map(oneWaist) };
  g.strokes.forEach((s, i) => {
    if (!s.over && !s.through) { out.push(s); return; }
    const walk = trace(s.segs, 12);
    let hit = null;
    g.strokes.forEach((t, k) => {
      if (k === i || t.role === 'dot' || t.role === 'accent') return;
      for (const q of trace(t.segs, 12)) for (const o of walk) { const l = far(q.p, o.p); if (l < g.w && o.s > g.w * 0.8 && walk.at(-1).s - o.s > g.w * 0.8 && (!hit || l < hit.l)) hit = { l, s: o.s }; }
    });
    if (!hit) { out.push(s); return; }
    const total = pathLength(s.segs);
    out.push({ ...s, segs: cutPath(s.segs, 0, hit.s), end: 'join' }, { ...s, segs: cutPath(s.segs, hit.s, total), start: 'join' });
  });
  return { ...g, strokes: out };
}

export const nearest = (side, i) => side.reduce((best, q) => (Math.abs(q.i - i) < Math.abs(best.i - i) ? q : best), side[0]).p;

export const rankOf = (s) => (s.role === 'stem' ? 0 : isStraight(s) ? (s.firm || dot(unit(sub(s.segs.at(-1).at(-1), s.segs[0][0])), [0.7, 0.7]) ** 2 > 0.4 ? 1 : 2) : s.closed ? 1 : 3);

export const inward = (s, end, w) => { const total = pathLength(s.segs), step = Math.min(total / 2, w * 1.4); return placeAlong(s.segs, [end === 'start' ? step : total - step])[0].p; };

export const besides = (host, half, gap, from) => () => {
  const n = left(host.d), side = Math.sign(dot(sub(from, host.p), n)) || 1;
  return [add(host.p, n, side * (half + gap)), host.d];
};

export function partsAt(s, g) {
  if (s.role !== 'body') return [s];
  const runs = runsOf(s.segs, s.closed), upright = (run) => Math.abs(run[0][0][0] - run.at(-1).at(-1)[0]) < g.w * 0.3 && run.every((q) => q.length === 2);
  const post = runs.findIndex(upright);
  const bowls = runs.some((run, i) => i !== post && run.some((q) => q.length === 4));
  if (post < 0 || !bowls || runs.length < 2) return [s];
  const [a, b] = [runs[post][0][0], runs[post].at(-1).at(-1)], up = Math.sign(b[1] - a[1]), joinsBefore = s.closed || post > 0, joinsAfter = s.closed || post < runs.length - 1;
  const stemRun = { ...s, role: 'stem', closed: false, segs: [[[a[0], a[1] - (joinsBefore ? up * g.h * 0.5 : 0)], [b[0], b[1] + (joinsAfter ? up * g.h * 0.5 : 0)]]], start: 'level', end: 'level' };
  return [stemRun, ...runs.filter((_, i) => i !== post).map((segs, i) => ({ ...s, role: 'bowl', closed: false, segs, start: s.closed || i > 0 || post === 0 ? 'join' : s.start, end: s.closed || i === 0 && post > 0 ? 'join' : s.end }))];
}

export function crests(s) {
  const walk = trace(s.segs, 10), total = walk.at(-1).s, found = [];
  let from = null;
  walk.forEach((o, i) => {
    const level = Math.abs(o.d[1]) < 0.06;
    if (level && from === null) from = i;
    if ((!level || i === walk.length - 1) && from !== null) {
      const a = walk[from], b = walk[level ? i : i - 1];
      const later = a.s > 1, sooner = b.s < total - 1;
      if (s.closed || (s.role === 'eye' ? later && sooner : later || sooner)) found.push((a.s + b.s) / 2);
      from = null;
    }
  });
  if (s.closed && found.length > 2 && found[0] < 5) found.shift();
  return { found, total };
}

export const rotate = ([x, y], a) => [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a)];
