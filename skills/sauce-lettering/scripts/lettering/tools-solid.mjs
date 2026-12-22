import { add, clamp, contour, clipConvex, cross, cutPath, dot, far, left, meet, mid, outline, pathLength, reversePath, runsOf, same, strip, sub, trace, unit } from './geometry.mjs';
import { endCut, isStraight, meetings, solid, widthOf } from './setting.mjs';
import { besides, crests, face, inward, nearest, partsAt, plainLayers, rankOf, rotate, splitCrossings } from './strokes.mjs';

const LIGHT = unit([-0.75, -0.66]);

function carve(glyphs, ctx) {
  const { p } = ctx, tones = [[], [], [], [], []];
  const put = (n, pts) => { const shade = dot(n, LIGHT), k = clamp(Math.round(2 - shade * 2.3), 0, 4); tones[k].push(face(pts)); };
  for (const raw of glyphs) {
    const g = splitCrossings(raw), { list } = meetings(g), solids = g.strokes.filter((s) => s.role !== 'dot' && s.role !== 'accent');
    const hostAt = (s, end) => { const m = list.find((l) => solids[l.stroke] === s && l.end === end); return m && (s[end] === 'join' || s[end] === 'plumb' && m.far < g.w * 0.3) ? m : null; };
    const jobs = [];
    for (const s of g.strokes) {
      if (s.role === 'dot') {
        const n = 8, ring = Array.from({ length: n }, (_, i) => add(s.at, [Math.cos(((i + 0.5) * 2 * Math.PI) / n), Math.sin(((i + 0.5) * 2 * Math.PI) / n)], s.r * 1.06));
        jobs.push({ rank: 0, run: () => ring.forEach((a, i) => { const b = ring[(i + 1) % n]; put(unit(sub(mid(a, b), s.at)), [a, b, s.at]); }) });
        continue;
      }
      const joinsAt = { start: hostAt(s, 'start'), end: hostAt(s, 'end') };
      const sides = strip(s.segs, widthOf(s, g, p), { closed: s.closed, start: s.closed || joinsAt.start ? null : endCut(s.start, g), end: s.closed || joinsAt.end ? null : endCut(s.end, g) });
      sides.forEach((side, k) => {
        const first = !s.closed && k === 0, last = !s.closed && k === sides.length - 1;
        const rank = (first && joinsAt.start ? 1 : 0) + (last && joinsAt.end ? 1 : 0) + (s.over ? 1 : 0);
        jobs.push({ rank, run: () => facets(side, { first, last, joinsAt, g, closed: s.closed && sides.length === 1 }) });
      });
    }
    jobs.sort((a, b) => a.rank - b.rank).forEach((j) => j.run());
  }
  function facets(side, { first, last, joinsAt, g, closed }) {
    const dots = side.dots, picks = [0], step = Math.PI / 8, bucket = (o) => Math.floor((Math.atan2(o.d[1], o.d[0]) + step / 2) / step), bends = (i) => Math.abs(cross(dots[i].d, dots[i + 1].d)) > 0.003;
    const clear = side.width * 0.46;
    for (let i = 1; i < dots.length - 1; i++) {
      if ((first && dots[i].s < clear && !joinsAt.start) || (last && side.total - dots[i].s < clear && !joinsAt.end)) continue;
      if (bucket(dots[i]) !== bucket(dots[i - 1]) || (bends(i) !== bends(i - 1) && i - picks.at(-1) > 1)) picks.push(i);
    }
    picks.push(dots.length - 1);
    let centre = picks.map((i) => dots[i].p), ls = picks.map((i) => nearest(side.l, i)), rs = picks.map((i) => nearest(side.r, i));
    if (!closed) {
      ls[0] = side.l[0].p; rs[0] = side.r[0].p; ls[ls.length - 1] = side.l.at(-1).p; rs[rs.length - 1] = side.r.at(-1).p;
    }
    const cap = (atEnd, host) => {
      const i = atEnd ? centre.length - 1 : 0, c = centre[i], d = atEnd ? dots.at(-1).d : [-dots[0].d[0], -dots[0].d[1]];
      if (host) {
        const back = (sideW(host, g) / 2) / Math.max(0.5, Math.abs(cross(d, host.d)));
        const pull = (q, near) => (near && far(q, near) > back ? add(q, unit(sub(near, q)), back) : near || q);
        const j = atEnd ? i - 1 : 1;
        ls[i] = pull(ls[i], ls[j]); rs[i] = pull(rs[i], rs[j]);
        return;
      }
      const depth = far(ls[i], rs[i]) * 0.5 * Math.min(1, 0.92), tip = add(mid(ls[i], rs[i]), d, -depth);
      const edge = unit(sub(ls[i], rs[i])), n = Math.abs(dot(edge, d)) > 0.98 ? d : unit([edge[1], -edge[0]]);
      put(dot(n, d) < 0 ? [-n[0], -n[1]] : n, [ls[i], rs[i], tip]);
      centre[i] = tip;
    };
    if (first) cap(false, joinsAt.start);
    if (last) cap(true, joinsAt.end);
    for (let i = 1; i < centre.length; i++) {
      const d = unit(sub(ls[i], ls[i - 1])), e = unit(sub(rs[i], rs[i - 1]));
      if (far(ls[i], ls[i - 1]) > 1 || far(centre[i], centre[i - 1]) > 1) put(left(far(ls[i], ls[i - 1]) > 4 ? d : unit(sub(centre[i], centre[i - 1]))), [centre[i - 1], ls[i - 1], ls[i], centre[i]]);
      if (far(rs[i], rs[i - 1]) > 1 || far(centre[i], centre[i - 1]) > 1) { const n = left(far(rs[i], rs[i - 1]) > 4 ? e : unit(sub(centre[i], centre[i - 1]))); put([-n[0], -n[1]], [centre[i - 1], rs[i - 1], rs[i], centre[i]]); }
    }
  }
  const lit = ctx.has('accent') ? 'accent' : 'ground', far4 = ctx.has('accent') ? 100 : 62;
  return tones.map((paths, i) => ({ paint: `ink/${lit}/${Math.round((far4 * i) / 4)}`, paths: paths.map((q) => same(q)) }));
}

const sideW = (host, g) => (Math.abs(host.d[1]) > 0.7 ? g.w : g.h);


function stencil(glyphs, ctx) {
  const { p, d } = ctx, gap = p.H * (ctx.small ? 0.06 : d.between(0.034, 0.052)), lean = d.pick([0, 0, d.between(0.12, 0.34), -d.between(0.12, 0.3)]), out = [];
  for (const raw of glyphs) {
    const pre = splitCrossings(raw), g = { ...pre, strokes: pre.strokes.flatMap((s) => partsAt(s, pre)) }, { strokes, list } = meetings(g);
    for (const s of g.strokes) {
      if (s.role === 'dot' || s.role === 'accent') { out.push(...solid(s, g, p).map((c, i) => (i ? reversePath(same(c)) : same(c)))); continue; }
      const me = strokes.indexOf(s), cutAt = (end) => {
        const middle = inward(s, end, g.w);
        const near = list.filter((m) => m.stroke === me && m.end === end).filter((m) => s[end] === 'join' || rankOf(strokes[m.host]) < rankOf(s) || (rankOf(strokes[m.host]) === rankOf(s) && m.host < me && s[end] === 'level'));
        if (!near.length) return endCut(s[end], g);
        const m = near[0], host = strokes[m.host], half = (isStraight(host) ? p.pen(m.d[0], -m.d[1], !host.firm) * g.density : Math.hypot(m.d[1] * g.w, m.d[0] * g.h)) / 2;
        return besides({ p: m.p, d: m.d }, half, gap, middle);
      };
      const bridges = isStraight(s) || !['bowl', 'body', 'spine', 'eye', 'arch', 'hook'].includes(s.role) || (s.role !== 'eye' && (s.start === 'join' || s.end === 'join')) || s.segs.every((q) => q.length === 2) ? { found: [] } : crests(s);
      const slantCut = (q, sign) => () => [[q[0] + (sign * gap) / 2, q[1]], unit([lean, -1])];
      const width = widthOf(s, g, p), total = pathLength(s.segs);
      const wide = bridges.found.filter((at) => s.closed || (at > g.w * 0.7 && total - at > g.w * 0.7));
      if (!wide.length) { out.push(...outline(s.segs, width, { closed: s.closed, start: s.closed ? null : cutAt('start'), end: s.closed ? null : cutAt('end') }).map((c, i) => (s.closed && i ? reversePath(same(c)) : same(c)))); continue; }
      const stops = s.closed ? wide : [0, ...wide, total];
      const count = s.closed ? stops.length : stops.length - 1;
      for (let i = 0; i < count; i++) {
        const a = stops[i], b = s.closed && i === count - 1 ? null : stops[i + 1];
        const segs = b === null ? [...cutPath(s.segs, a, total), ...cutPath(s.segs, 0, stops[0])] : cutPath(s.segs, a, b);
        const p0 = segs[0][0], p1 = segs.at(-1).at(-1), d0 = Math.sign(trace(segs, 10)[0].d[0]) || 1, d1 = Math.sign(trace(segs, 10).at(-1).d[0]) || 1;
        out.push(...outline(segs, (dir, at, whole) => width(dir, at + a, total), { start: !s.closed && i === 0 ? cutAt('start') : slantCut(p0, d0), end: !s.closed && i === count - 1 ? cutAt('end') : slantCut(p1, -d1) }).map((c) => same(c)));
      }
    }
  }
  return [{ paint: 'ink', paths: out }];
}

function sheet(glyphs, ctx) {
  const { p, d } = ctx, pieces = [], laps = [];
  for (const g of glyphs) {
    const mine = [];
    for (const s of g.strokes) {
      if (s.role === 'dot') {
        const n = d.pick([4, 5, 6]), spin = d.between(0, 1), pts = Array.from({ length: n }, (_, i) => add(s.at, [Math.cos(spin + (i * 2 * Math.PI) / n), Math.sin(spin + (i * 2 * Math.PI) / n)], s.r * d.between(1.05, 1.3)));
        mine.push({ quads: [pts], shape: pts });
        continue;
      }
      const runs = runsOf(s.segs, s.closed);
      runs.forEach((run, k) => {
        const total = pathLength(run), curved = run.some((q) => q.length === 4), width = widthOf(s, g, p), inner = runs.length > 1 || s.closed;
        const dots = trace(run, 12), stops = [0];
        if (curved) {
          const turn = (i) => Math.abs(Math.asin(clamp(cross(dots[i - 1].d, dots[i].d), -1, 1)));
          const all = dots.reduce((n, _, i) => n + (i ? turn(i) : 0), 0), n = Math.max(2, Math.round(all / ctx.step)), each = all / n;
          let seen = 0, next = each / 2;
          for (let i = 1; i < dots.length; i++) { seen += turn(i); if (seen >= next) { stops.push(i); next += each; } }
        }
        stops.push(dots.length - 1);
        const at = [...new Set(stops)].map((i) => dots[i]);
        const grow = d.between(-0.09, 0.09);
        const near = (how, isEnd) => {
          const o = isEnd ? at.at(-1) : at[0], out = isEnd ? o.d : [-o.d[0], -o.d[1]];
          const lap = inner && !(isEnd ? k === runs.length - 1 && !s.closed : k === 0 && !s.closed);
          if (lap) return { at: add(o.p, out, g.h * 0.5), dir: rotate(left(o.d), d.between(-0.12, 0.12)) };
          if (how === 'level') return { at: o.p, dir: rotate([1, 0], d.between(-0.05, 0.05)) };
          if (how === 'join') return { at: add(o.p, out, g.w * 0.2), dir: rotate(left(o.d), d.between(-0.2, 0.2)) };
          return { at: o.p, dir: rotate(left(o.d), d.between(-0.2, 0.2)) };
        };
        const corners = at.map((o, i) => {
          const before = i ? unit(sub(o.p, at[i - 1].p)) : unit(sub(at[1].p, o.p)), after = i < at.length - 1 ? unit(sub(at[i + 1].p, o.p)) : before;
          const w = width(o.d, o.s, total), wide = (Array.isArray(w) ? Math.hypot(o.d[1] * w[0], o.d[0] * w[1]) : w) * (1 + grow * (o.s / total - 0.5) * 2) * (i && i < at.length - 1 ? d.between(0.94, 1.05) : 1);
          const bis = left(unit(add(before, after))), k2 = wide / 2 / Math.max(0.6, dot(bis, left(before)));
          return { l: add(o.p, bis, k2), r: add(o.p, bis, -k2), before, after };
        });
        if (!(s.closed && runs.length === 1)) {
          const a = near(s.start, false), b = near(s.end, true), c0 = corners[0], c1 = corners.at(-1);
          for (const key of ['l', 'r']) { c0[key] = meet(c0[key], c0.after, a.at, a.dir) || c0[key]; c1[key] = meet(c1[key], c1.before, b.at, b.dir) || c1[key]; }
        }
        const quads = corners.slice(1).map((c, i) => [corners[i].l, c.l, c.r, corners[i].r]);
        mine.push({ quads, shape: [...corners.map((c) => c.l), ...corners.map((c) => c.r).reverse()], ring: s.closed && runs.length === 1 });
      });
    }
    mine.forEach((a, i) => {
      if (a.ring) { const half = a.shape.length / 2; pieces.push(same(face(a.shape.slice(0, half - 1))), reversePath(same(face(a.shape.slice(half + 1))))); }
      else pieces.push(same(face(a.shape)));
      mine.slice(i + 1).forEach((b) => a.quads.forEach((q) => b.quads.forEach((t) => { const lap = clipConvex(q, t); if (lap) laps.push(same(face(lap))); })));
    });
  }
  return [{ paint: 'ink', paths: pieces }, { paint: 'accent', paths: laps }];
}

function brush(glyphs, ctx) {
  const { p, d } = ctx, out = [], bite = d.between(0.28, 0.5);
  const chisel = (from, to) => (q) => [q, rotate([1, 0], -d.between(from, to))];
  for (const g of glyphs) {
    for (const s of g.strokes) {
      if (s.role === 'dot') { const r = s.r, u = [Math.cos(bite), -Math.sin(bite)], n = left(u), at = (x, y) => add(add(s.at, u, x * r), n, y * r); out.push(same(contour([[at(-0.95, -0.7), at(-0.5, -1), at(0.6, -1), at(1.05, -0.62)], [at(1.05, -0.62), at(1.2, 0), at(1.1, 0.5), at(0.85, 0.85)], [at(0.85, 0.85), at(0.3, 1.05), at(-0.6, 1.02), at(-1, 0.72)], [at(-1, 0.72), at(-1.15, 0.2), at(-1.1, -0.4), at(-0.95, -0.7)]]))); continue; }
      const whole = pathLength(s.segs), ring = s.closed && runsOf(s.segs, true).length === 1;
      const runs = ring ? [cutPath(s.segs, whole * 0.235, whole * 0.765), [...cutPath(s.segs, whole * 0.735, whole), ...cutPath(s.segs, 0, whole * 0.265)]] : runsOf(s.segs, s.closed);
      runs.forEach((run, k) => {
        const start = run[0][0], stop = run.at(-1).at(-1), straight = run.every((q) => q.length === 2), upright = straight && Math.abs(stop[1] - start[1]) > Math.abs(stop[0] - start[0]);
        const flip = upright ? start[1] > stop[1] : start[0] > stop[0] + 20 && straight;
        let segs = flip ? reversePath(run) : run;
        const ends = flip ? [s.end, s.start] : [s.start, s.end], openStart = flip ? k === runs.length - 1 : k === 0, openEnd = flip ? k === 0 : k === runs.length - 1;
        const long = pathLength(segs), m = (s.fine || 1) * d.between(0.95, 1.05);
        if (straight) {
          const a = segs[0][0], b = segs.at(-1).at(-1), u = unit(sub(b, a)), n = left(u), sway = long * d.between(-0.022, 0.022);
          const past = !upright && openEnd && ends[1] !== 'join' ? g.w * d.between(0, 0.16) : 0, before = !upright && ends[0] === 'join' ? g.w * 0.1 : 0;
          const p0 = add(a, u, -before), p3 = add(b, u, past), at = far(p0, p3);
          segs = [[p0, add(add(p0, u, at / 3), n, sway), add(add(p0, u, (at * 2) / 3), n, sway * (upright ? 1 : -0.4)), p3]];
        }
        const base = widthOf({ ...s, fine: 1 }, g, p);
        const press = (t) => m * (ring ? 0.92 + 0.12 * Math.sin(Math.PI * t) : upright ? 0.95 + 0.17 * (2 * t - 1) ** 2 : 0.98 + 0.1 * t);
        const width = (dir, at, total) => { const w = base(dir, at, total), k2 = press(at / total); return Array.isArray(w) ? (upright || !straight ? w.map((v) => v * k2) : [w[0] * k2, w[1] * k2]) : w * k2; };
        const cutFor = (end, open, isEnd) => {
          if (ring || end === 'join' || end === 'square' || (!open && !upright)) return null;
          if (upright || isStraight(s)) return chisel(bite * 0.5, bite);
          return straight ? (q) => [q, rotate([0, 1], isEnd ? 0.32 : 0.24)] : null;
        };
        const [body] = outline(segs, width, { start: cutFor(ends[0], openStart, false), end: cutFor(ends[1], openEnd, true) });
        out.push(same(body));
      });
    }
  }
  return [{ paint: 'ink', paths: out }];
}

export const SOLID = {
  carve: {
    does: 'a V cut in stone: every stroke is two sloping walls that meet at a valley, mitred at the joints, one side lit',
    trades: ['stone', 'mason', 'memorial', 'monument', 'sculpt', 'granite', 'marble', 'architect', 'law', 'notary', 'winery', 'ice', 'diamond', 'jewel', 'gem'],
    weight: [0.15, 0.22],
    hand: { contrast: [0.05, 0.42], stress: [0.4, 1], round: [0.72, 1], full: [0, 0.05], width: [0.86, 1.2], even: [0, 0.7] },
    cases: ['upper', 'typed'], track: 1.12,
    draw: carve,
    small: (glyphs, ctx) => plainLayers(glyphs, ctx.p),
  },
  stencil: {
    does: 'fat letters cut from a plate: bridges hold the counters in, so every stroke is its own piece',
    trades: ['freight', 'crate', 'shipping', 'warehouse', 'brew', 'roast', 'coffee', 'spray', 'army', 'cargo', 'depot', 'gin', 'distill'],
    weight: [0.17, 0.29],
    hand: { contrast: [0.2, 0.74], stress: [0.5, 1], round: [0.4, 1], full: [0, 0.09], width: [0.78, 1.36] },
    forms: { M: ['deep', 'short', 'splay'], and: ['loop'], g: ['single', 'flat'], P: ['shut'] }, cases: ['upper', 'typed'], track: 0.9,
    draw: stencil,
    small: stencil,
  },
  cut: {
    does: 'pieces cut from sheet with a blade: straight facets, no curve anywhere, and a second colour where two pieces lap',
    trades: ['paper', 'card', 'scissor', 'collage', 'print', 'sail', 'vinyl', 'leather', 'tailor', 'theatre', 'children', 'nursery', 'gallery'],
    weight: [0.19, 0.27],
    hand: { contrast: [0, 0.3], stress: [0, 1], round: [0.6, 1], width: [0.8, 1.2] },
    cases: ['upper', 'typed', 'lower'], track: 0.8,
    draw: (glyphs, ctx) => sheet(glyphs, { ...ctx, step: 0.62 }),
    small: (glyphs, ctx) => sheet(glyphs, { ...ctx, step: 0.62 }).slice(0, 1),
  },
  brush: {
    does: 'one pull of a flat brush for each stroke: chisel starts, a little sway, the pressure lifting before the end',
    trades: ['sign', 'paint', 'bakery', 'market', 'grocer', 'taqueria', 'pizza', 'barber', 'surf', 'diner', 'fish', 'fruit', 'juice', 'flower'],
    weight: [0.14, 0.21],
    hand: { contrast: [0.16, 0.44], stress: [0.2, 0.8], round: [0.85, 1], full: [0, 0.04], width: [0.78, 1.1], slant: [4, 13] },
    cases: ['upper', 'typed', 'lower'], track: 0.88,
    draw: brush,
    small: brush,
  },
};
