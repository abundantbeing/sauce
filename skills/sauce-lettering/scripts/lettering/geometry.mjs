export const lerp = (a, b, t) => a + (b - a) * t;
export const clamp = (x, lo, hi) => Math.min(hi, Math.max(lo, x));
export const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k];
export const sub = (a, b) => [a[0] - b[0], a[1] - b[1]];
export const dot = (a, b) => a[0] * b[0] + a[1] * b[1];
export const cross = (a, b) => a[0] * b[1] - a[1] * b[0];
export const size = (a) => Math.hypot(a[0], a[1]);
export const unit = (a) => { const l = size(a) || 1; return [a[0] / l, a[1] / l]; };
export const left = (a) => [-a[1], a[0]];
export const mid = (a, b, t = 0.5) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t)];
export const far = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);

export function hash(text) {
  let h = 2166136261;
  for (const ch of String(text)) { h ^= ch.codePointAt(0); h = Math.imul(h, 16777619); }
  return h >>> 0;
}

export function dice(text) {
  let a = hash(text) || 1;
  const next = () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  next.between = (lo, hi) => lo + (hi - lo) * next();
  next.pick = (list) => list[Math.floor(next() * list.length)];
  next.spread = (lo, hi) => { const r = next() * 2 - 1; return lerp(lo, hi, 0.5 + 0.5 * Math.sign(r) * Math.abs(r) ** 0.62); };
  next.chance = (n) => next() < n;
  return next;
}

const at = (s, t) => {
  if (s.length === 2) return mid(s[0], s[1], t);
  const u = 1 - t, a = u * u * u, b = 3 * u * u * t, c = 3 * u * t * t, d = t * t * t;
  return [a * s[0][0] + b * s[1][0] + c * s[2][0] + d * s[3][0], a * s[0][1] + b * s[1][1] + c * s[2][1] + d * s[3][1]];
};

const slope = (s, t) => {
  if (s.length === 2) return unit(sub(s[1], s[0]));
  const u = 1 - t;
  const g = [0, 1].map((i) => 3 * u * u * (s[1][i] - s[0][i]) + 6 * u * t * (s[2][i] - s[1][i]) + 3 * t * t * (s[3][i] - s[2][i]));
  if (size(g) > 1e-6) return unit(g);
  return t < 0.5 ? unit(sub(s[2], s[0])) : unit(sub(s[3], s[1]));
};

export function splitSeg(s, t) {
  if (s.length === 2) { const m = mid(s[0], s[1], t); return [[s[0], m], [m, s[1]]]; }
  const a = mid(s[0], s[1], t), b = mid(s[1], s[2], t), c = mid(s[2], s[3], t), d = mid(a, b, t), e = mid(b, c, t), m = mid(d, e, t);
  return [[s[0], a, d, m], [m, e, c, s[3]]];
}

export const segLength = (s) => {
  if (s.length === 2) return far(s[0], s[1]);
  let l = 0, p = s[0];
  for (let i = 1; i <= 16; i++) { const q = at(s, i / 16); l += far(p, q); p = q; }
  return l;
};

export const pathLength = (segs) => segs.reduce((n, s) => n + segLength(s), 0);

export const mapPath = (segs, fn) => segs.map((s) => s.map(fn));

export const reversePath = (segs) => segs.map((s) => [...s].reverse()).reverse();

export function cutPath(segs, from, to) {
  const out = [];
  let run = 0;
  for (const s of segs) {
    const l = segLength(s), a = run, b = run + l;
    run = b;
    if (b <= from + 1e-6 || a >= to - 1e-6) continue;
    let piece = s;
    const t1 = clamp((to - a) / l, 0, 1), t0 = clamp((from - a) / l, 0, 1);
    if (t1 < 1 - 1e-9) piece = splitSeg(piece, t1)[0];
    if (t0 > 1e-9) piece = splitSeg(piece, t0 / t1)[1];
    out.push(piece);
  }
  return out;
}

export function lengthWhere(segs, test) {
  let run = 0;
  for (const s of segs) {
    const l = segLength(s);
    for (let i = 0; i <= 64; i++) if (test(at(s, i / 64), slope(s, i / 64))) return run + (l * i) / 64;
    run += l;
  }
  return null;
}

const CORNER = Math.cos((14 * Math.PI) / 180);

export function runsOf(segs, closed = false) {
  const list = segs.filter((s) => segLength(s) > 0.5);
  if (!list.length) return [];
  const sharp = (a, b) => dot(slope(a, 1), slope(b, 0)) < CORNER;
  const runs = [[list[0]]];
  for (let i = 1; i < list.length; i++) (sharp(list[i - 1], list[i]) ? runs.push([list[i]]) : runs.at(-1).push(list[i]));
  if (closed && runs.length > 1 && !sharp(list.at(-1), list[0])) runs[0] = [...runs.pop(), ...runs[0]];
  return runs;
}

export function trace(segs, step = 22) {
  const out = [];
  let run = 0;
  segs.forEach((s, k) => {
    const l = segLength(s), n = s.length === 2 ? Math.max(1, Math.ceil(l / 90)) : Math.max(8, Math.ceil(l / step));
    let prev = s[0], gone = 0;
    for (let i = k ? 1 : 0; i <= n; i++) {
      const p = at(s, i / n);
      gone += far(prev, p); prev = p;
      out.push({ p, d: slope(s, i / n), s: run + gone, knot: i === n && k < segs.length - 1 });
    }
    run += gone;
  });
  return out;
}

export function placeAlong(segs, distances) {
  const dense = trace(segs, 9), out = [];
  let i = 1;
  for (const want of distances) {
    while (i < dense.length - 1 && dense[i].s < want) i++;
    const a = dense[i - 1], b = dense[i], t = clamp((want - a.s) / ((b.s - a.s) || 1), 0, 1);
    out.push({ p: mid(a.p, b.p, t), d: unit(mid(a.d, b.d, t)), s: want });
  }
  return out;
}

export function meet(p, d, q, e) {
  const c = cross(d, e);
  if (Math.abs(c) < 1e-6) return null;
  return add(p, d, cross(sub(q, p), e) / c);
}

export function trimSide(points, line, atEnd, reach, grow = reach) {
  const pts = atEnd ? [...points].reverse() : [...points];
  const [q, e] = line, side = (o) => cross(sub(o.p, q), e);
  if (Math.abs(side(pts[0])) < 0.01) return points;
  let out = null, run = 0;
  const hit = meet(pts[0].p, pts[0].d, q, e), ahead = hit && dot(sub(hit, pts[0].p), pts[0].d) * (atEnd ? 1 : -1) > 0 ? far(hit, pts[0].p) : Infinity;
  for (let i = 1; i < pts.length && run < Math.min(reach, ahead); i++) {
    const a = side(pts[i - 1]), b = side(pts[i]);
    if (a * b <= 0) { out = [{ p: mid(pts[i - 1].p, pts[i].p, a / (a - b)), d: pts[i].d, i: pts[i - 1].i }, ...pts.slice(i)]; break; }
    run += far(pts[i - 1].p, pts[i].p);
  }
  out ||= ahead < grow ? [{ p: hit, d: pts[0].d, i: pts[0].i }, ...pts] : pts;
  return atEnd ? out.reverse() : out;
}

const bezier = (points, u, t1, t2) => {
  const p0 = points[0], p3 = points.at(-1);
  let c00 = 0, c01 = 0, c11 = 0, x0 = 0, x1 = 0;
  points.forEach((p, i) => {
    const t = u[i], s = 1 - t, b1 = 3 * t * s * s, b2 = 3 * t * t * s, b0 = s * s * s + b1, b3 = t * t * t + b2;
    const a1 = [t1[0] * b1, t1[1] * b1], a2 = [t2[0] * b2, t2[1] * b2];
    const r = [p[0] - p0[0] * b0 - p3[0] * b3, p[1] - p0[1] * b0 - p3[1] * b3];
    c00 += dot(a1, a1); c01 += dot(a1, a2); c11 += dot(a2, a2); x0 += dot(a1, r); x1 += dot(a2, r);
  });
  const det = c00 * c11 - c01 * c01, span = far(p0, p3);
  let l = Math.abs(det) > 1e-9 ? (x0 * c11 - x1 * c01) / det : 0, r = Math.abs(det) > 1e-9 ? (c00 * x1 - c01 * x0) / det : 0;
  if (l < span * 0.05 || r < span * 0.05 || l > span * 2 || r > span * 2) l = r = span / 3;
  return [p0, add(p0, t1, l), add(p3, t2, r), p3];
};

export function smooth(points, error = 1.6, t1, t2, depth = 0) {
  const pts = points.filter((p, i) => !i || far(p, points[i - 1]) > 0.4);
  if (pts.length < 2) return [];
  if (pts.length === 2) return [[pts[0], pts[1]]];
  const span = unit(sub(pts.at(-1), pts[0]));
  if (pts.every((p) => Math.abs(cross(sub(p, pts[0]), span)) < 0.7)) return [[pts[0], pts.at(-1)]];
  t1 ||= unit(sub(pts[1], pts[0]));
  t2 ||= unit(sub(pts.at(-2), pts.at(-1)));
  const u = [0];
  for (let i = 1; i < pts.length; i++) u.push(u[i - 1] + far(pts[i], pts[i - 1]));
  const total = u.at(-1);
  let par = u.map((x) => x / total), curve, worst = 0, where = 0;
  for (let round = 0; round < 5; round++) {
    curve = bezier(pts, par, t1, t2);
    worst = 0;
    pts.forEach((p, i) => { const e = far(at(curve, par[i]), p); if (e > worst) { worst = e; where = i; } });
    if (worst < error) return [curve];
    par = par.map((t, i) => {
      const q = at(curve, t), h = 1e-3, g = sub(at(curve, Math.min(1, t + h)), at(curve, Math.max(0, t - h)));
      const speed = dot(g, g);
      return speed ? clamp(t - (dot(sub(q, pts[i]), g) / speed) * 2 * h, 0, 1) : t;
    });
  }
  if (depth > 7) return [curve];
  where = clamp(where, 1, pts.length - 2);
  const c = unit(sub(pts[where + 1], pts[where - 1]));
  return [...smooth(pts.slice(0, where + 1), error, t1, [-c[0], -c[1]], depth + 1), ...smooth(pts.slice(where), error, c, t2, depth + 1)];
}

const steady = (widths, dots, span = 60) => widths.map((w, i) => {
  let sum = 0, weight = 0;
  for (let k = i; k >= 0 && dots[i].s - dots[k].s < span; k--) { const g = 1 - (dots[i].s - dots[k].s) / span; sum += widths[k] * g; weight += g; }
  for (let k = i + 1; k < dots.length && dots[k].s - dots[i].s < span; k++) { const g = 1 - (dots[k].s - dots[i].s) / span; sum += widths[k] * g; weight += g; }
  return sum / weight;
});

const crossing = (a, b, c, d) => {
  const r = sub(b, a), t = sub(d, c), k = cross(r, t);
  if (Math.abs(k) < 1e-9) return null;
  const u = cross(sub(c, a), t) / k, v = cross(sub(c, a), r) / k;
  return u >= 0 && u <= 1 && v >= 0 && v <= 1 ? add(a, r, u) : null;
};

function unfold(side, width) {
  const first = side.findIndex((o, i) => i && dot(sub(o.p, side[i - 1].p), o.d) < -1e-6);
  if (first < 0) return side;
  let last = first;
  for (let i = first + 1; i < side.length && side[i].s - side[last].s < width * 0.6; i++) if (dot(sub(side[i].p, side[i - 1].p), side[i].d) < -1e-6) last = i;
  let lo = first, hi = last, best = null;
  while (lo > 1 && side[first].s - side[lo - 1].s < width) lo--;
  while (hi < side.length - 1 && side[hi + 1].s - side[last].s < width) hi++;
  for (let i = lo; i <= last; i++) {
    for (let j = hi; j > Math.max(i + 1, first); j--) {
      if (best && j - i <= best.j - best.i) break;
      const hit = crossing(side[i - 1].p, side[i].p, side[j - 1].p, side[j].p);
      if (hit) { best = { i, j, hit }; break; }
    }
  }
  if (!best && side[first].s - side[0].s < width) return unfold(side.slice(last), width);
  if (!best && side.at(-1).s - side[last].s < width) return side.slice(0, first);
  if (!best) return [...side.slice(0, last + 1), ...unfold(side.slice(last + 1), width)];
  const { i, j, hit } = best;
  if (far(side[0].p, hit) < width * 0.1) return unfold([{ ...side[j], p: hit }, ...side.slice(j)], width);
  if (far(side.at(-1).p, hit) < width * 0.1) return [...side.slice(0, i), { ...side[i - 1], p: hit }];
  return [...side.slice(0, i), { ...side[i], p: hit, knot: true, turn: false }, ...unfold([{ ...side[j], p: hit, turn: true }, ...side.slice(j)], width)];
}

export function sidesOf(run, width) {
  const dots = trace(run), total = dots.at(-1).s, raw = dots.map((o) => width(o.d, o.s, total));
  if (Array.isArray(raw[0])) {
    const broad = Math.max(...raw.map((w) => w[0]));
    const side = (sign) => unfold(dots.map((o, i) => {
      const n = left(o.d), [a, b] = raw[i], reach = 2 * Math.hypot(n[0] * a, n[1] * b);
      return { p: [o.p[0] + (sign * n[0] * a * a) / reach, o.p[1] + (sign * n[1] * b * b) / reach], d: o.d, knot: o.knot, s: o.s, i };
    }), broad);
    return { l: side(1), r: side(-1), dots, total, width: broad };
  }
  const widths = steady(raw, dots), broad = Math.max(...widths);
  const grow = widths.map((w, i) => { const a = Math.max(0, i - 1), b = Math.min(widths.length - 1, i + 1); return (widths[b] - widths[a]) / ((dots[b].s - dots[a].s) || 1) / 2; });
  const side = (sign) => unfold(dots.map((o, i) => ({ p: add(o.p, left(o.d), (sign * widths[i]) / 2), d: Math.abs(grow[i]) < 0.004 ? o.d : unit(add(o.d, left(o.d), sign * grow[i])), knot: o.knot, s: o.s, i })), broad);
  return { l: side(1), r: side(-1), dots, total, width: broad };
}

function fitSide(side) {
  const turns = side.findIndex((o, i) => i && o.turn);
  if (turns > 0) return [...fitSide(side.slice(0, turns)), ...fitSide(side.slice(turns).map((o, i) => (i ? o : { ...o, turn: false })))];
  const pts = side.filter((o, i) => !i || far(o.p, side[i - 1].p) > 0.3 || i === side.length - 1);
  if (pts.length < 2) return [];
  const breaks = [0], out = [];
  let run = 0;
  for (let i = 1; i < pts.length - 1; i++) { run += far(pts[i].p, pts[i - 1].p); if (pts[i].knot || run > 900) { breaks.push(i); run = 0; } }
  breaks.push(pts.length - 1);
  for (let i = 1; i < breaks.length; i++) {
    const part = pts.slice(breaks[i - 1], breaks[i] + 1), a = part[0].d, b = part.at(-1).d;
    out.push(...smooth(part.map((o) => o.p), 1.4, a, [-b[0], -b[1]]));
  }
  return out.reduce((list, seg) => {
    const last = list.at(-1);
    if (last && last.length === 2 && seg.length === 2 && Math.abs(cross(unit(sub(last[1], last[0])), unit(sub(seg[1], seg[0])))) < 0.004) list[list.length - 1] = [last[0], seg[1]];
    else list.push(seg);
    return list;
  }, []);
}

const runOf = (side) => side.reduce((n, o, i) => n + (i ? far(o.p, side[i - 1].p) : 0), 0);

function pinch(side, start, end) {
  const a = side.dots[0], b = side.dots.at(-1), from = start(a.p, a.d), to = end(b.p, b.d), hit = from && to && meet(...from, ...to);
  if (!hit || far(hit, a.p) > side.width * 1.6) return;
  for (const [k, other] of ['lr', 'rl']) {
    if (runOf(side[k]) > side.total * 0.3 || runOf(side[other]) < side.total * 0.8) continue;
    side[k] = [{ ...side[k][0], p: hit }, { ...side[k].at(-1), p: add(hit, b.d, 0.6) }];
  }
}

export function strip(segs, width, { closed = false, start = null, end = null, sharp = 3.2 } = {}) {
  const runs = runsOf(segs, closed);
  let gone = 0;
  const whole = pathLength(segs);
  const sides = runs.map((run) => { const from = gone; gone += pathLength(run); return { ...sidesOf(run, (d, s) => width(d, from + s, whole)), run }; });
  const join = (a, b) => {
    const da = a.dots.at(-1).d, db = b.dots[0].d;
    for (const k of ['l', 'r']) {
      const hit = meet(a[k].at(-1).p, da, b[k][0].p, db);
      if (!hit || far(hit, a.dots.at(-1).p) > a.width * sharp) continue;
      if (dot(sub(hit, a[k].at(-1).p), da) > 0) { a[k].push({ p: hit, d: da, i: a[k].at(-1).i }); b[k].unshift({ p: hit, d: db, i: 0 }); }
      else { a[k] = trimSide(a[k], [hit, left(da)], true, a.width * 3); b[k] = trimSide(b[k], [hit, left(db)], false, a.width * 3); }
    }
  };
  for (let i = 0; i + 1 < sides.length; i++) join(sides[i], sides[i + 1]);
  if (closed && sides.length > 1) join(sides.at(-1), sides[0]);
  const cutEnd = (side, how, isEnd) => {
    const o = isEnd ? side.dots.at(-1) : side.dots[0], line = how && how(o.p, o.d);
    if (!line) return;
    const back = Math.max(side.width * 5, side.total * 0.8);
    side.l = trimSide(side.l, line, isEnd, back, side.width * 1.7); side.r = trimSide(side.r, line, isEnd, back, side.width * 1.7);
  };
  if (!closed && sides.length) { cutEnd(sides[0], start, false); cutEnd(sides.at(-1), end, true); }
  if (!closed && sides.length === 1 && start && end) pinch(sides[0], start, end);
  return sides;
}

export function outline(segs, width, options = {}) {
  const sides = strip(segs, width, options);
  if (!sides.length) return [];
  const l = sides.flatMap((s) => fitSide(s.l)), r = reversePath(sides.flatMap((s) => fitSide(s.r)));
  return options.closed ? [contour(l), contour(r)] : [contour([...l, ...r])];
}

export function contour(segs) {
  const out = [];
  for (const s of segs) {
    if (out.length && far(out.at(-1).at(-1), s[0]) > 0.3) out.push([out.at(-1).at(-1), s[0]]);
    out.push(s);
  }
  return out;
}

export const polygon = (points) => points.map((p, i) => [p, points[(i + 1) % points.length]]);

const K = 0.5522847;
export function oval(cx, cy, rx, ry = rx) {
  return [
    [[cx + rx, cy], [cx + rx, cy + ry * K], [cx + rx * K, cy + ry], [cx, cy + ry]],
    [[cx, cy + ry], [cx - rx * K, cy + ry], [cx - rx, cy + ry * K], [cx - rx, cy]],
    [[cx - rx, cy], [cx - rx, cy - ry * K], [cx - rx * K, cy - ry], [cx, cy - ry]],
    [[cx, cy - ry], [cx + rx * K, cy - ry], [cx + rx, cy - ry * K], [cx + rx, cy]],
  ];
}

export const flat = (segs, step = 14) => {
  const pts = [];
  for (const s of segs) {
    const n = s.length === 2 ? 1 : clamp(Math.ceil(segLength(s) / step), 3, 24);
    for (let i = 0; i < n; i++) pts.push(at(s, i / n));
  }
  if (segs.length) pts.push(segs.at(-1).at(-1));
  return pts;
};

export const area = (pts) => pts.reduce((n, p, i) => n + cross(p, pts[(i + 1) % pts.length]), 0) / 2;

export const same = (contourSegs, sign = 1) => (Math.sign(area(flat(contourSegs))) === sign ? contourSegs : reversePath(contourSegs));

export function clipConvex(subject, clip) {
  let out = subject;
  const turn = Math.sign(area(clip)) || 1;
  for (let i = 0; i < clip.length && out.length; i++) {
    const a = clip[i], e = sub(clip[(i + 1) % clip.length], a), input = out;
    const inside = (p) => cross(e, sub(p, a)) * turn >= -1e-6;
    out = [];
    input.forEach((p, k) => {
      const q = input[(k + 1) % input.length], ip = inside(p), iq = inside(q);
      if (ip) out.push(p);
      if (ip !== iq) { const hit = meet(p, sub(q, p), a, e); if (hit) out.push(hit); }
    });
  }
  return out.length > 2 && Math.abs(area(out)) > 30 ? out : null;
}
