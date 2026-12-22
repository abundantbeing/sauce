import { add, clamp, clipConvex, cutPath, dot, far, flat, left, lerp, meet, oval, outline, pathLength, placeAlong, reversePath, runsOf, same, sub, trace, unit } from './geometry.mjs';
import { endCut, isStraight, meetings, solid, widthOf } from './setting.mjs';
import { spansAt } from './raster.mjs';
import { area, besides, face, filled, inward, line, spots, partsAt, plainLayers, rotate, splitCrossings, whole } from './strokes.mjs';

function tucked(g) {
  const { strokes, list } = meetings(g), out = [], seen = new Set();
  const lay = (s) => {
    if (seen.has(s)) return;
    seen.add(s);
    for (const m of list) if (strokes[m.host] === s && strokes[m.stroke] !== s && strokes[m.stroke][m.end] === 'join') lay(strokes[m.stroke]);
    out.push(s);
  };
  strokes.forEach(lay);
  return [...out, ...g.strokes.filter((s) => !out.includes(s))];
}

const thick = (width, o, total) => { const w = width(o.d, o.s, total); return Array.isArray(w) ? Math.hypot(o.d[1] * w[0], o.d[0] * w[1]) : w; };
const silhouette = (g, p) => whole(g, p).map((c) => flat(c, 12));

function hostCut(g, strokes, list, s, end, gap, p) {
  const i = strokes.indexOf(s), m = list.find((n) => n.stroke === i && n.end === end);
  if (!m || m.along || s[end] !== 'join') return endCut(s[end], g);
  const host = strokes[m.host], half = (isStraight(host) ? p.pen(m.d[0], -m.d[1], !host.firm) * g.density : Math.hypot(m.d[1] * g.w, m.d[0] * g.h)) / 2;
  return besides({ p: m.p, d: m.d }, half, gap, inward(s, end, g.w));
}

function laid(s, width) {
  const runs = runsOf(s.segs, s.closed), whole2 = pathLength(s.segs), ends = runs.map((run) => [trace(run, 10)[0], trace(run, 10).at(-1)]);
  let gone = 0;
  return runs.map((run, k) => {
    const long = pathLength(run), at = gone, wrap = s.closed && runs.length > 1;
    gone += long;
    const reach = (mine, other) => {
      if (!other) return 0;
      const half = (Math.abs(other.d[1]) > 0.7 ? thick(width, { d: [0, 1], s: at }, whole2) : thick(width, { d: [1, 0], s: at }, whole2)) / 2;
      return Math.abs(mine.d[1]) > Math.abs(other.d[1]) ? half : -half;
    };
    const before = k ? ends[k - 1][1] : wrap ? ends.at(-1)[1] : null, after = k < runs.length - 1 ? ends[k + 1][0] : wrap ? ends[0][0] : null;
    const a = reach(ends[k][0], before), b = reach(ends[k][1], after);
    return { run, from: -a, total: long + a + b, gone: at, first: !before && !s.closed, last: !after && !s.closed };
  });
}

function stitch(glyphs, ctx) {
  const { p } = ctx, pitch = p.H * 0.0255, layers = [];
  for (const g of glyphs) {
    const order = tucked(g);
    for (const s of order) {
      const under = solid(s, g, p, 0.94).map((c, i) => (s.closed && s.role !== 'dot' && i ? reversePath(same(c)) : same(c)));
      const threads = [], shine = [];
      if (s.role === 'dot') {
        for (let y = -s.r; y <= s.r; y += pitch) { const x = Math.sqrt(Math.max(0, s.r * s.r - y * y)); if (x > 6) ((threads.length + shine.length) % 5 === 2 ? shine : threads).push([[add(s.at, [-x, y + x * 0.1]), add(s.at, [x, y - x * 0.1])]]); }
      } else {
        const width = widthOf(s, g, p), whole2 = pathLength(s.segs);
        for (const { run, from, total, gone } of laid(s, width)) {
          const n = Math.max(2, Math.round(total / pitch)), at = placeAlong(run, Array.from({ length: n }, (_, i) => ((i + 0.5) / n) * total + from));
          const long = pathLength(run), a = trace(run, 10)[0], b = trace(run, 10).at(-1);
          at.forEach((o, i) => {
            const want = ((i + 0.5) / n) * total + from, q = want < 0 ? { ...o, p: add(a.p, a.d, want) } : want > long ? { ...o, p: add(b.p, b.d, want - long) } : o;
            const tilt = isStraight(s), nrm = tilt ? [Math.sign(left(o.d)[0]) || 1, 0.06] : rotate(left(o.d), 0.1), half = (thick(width, { ...o, s: gone + clamp(want, 0, long) }, whole2) / 2 / (tilt ? Math.max(0.4, Math.abs(o.d[1])) : 1)) * (i % 2 ? 1.015 : 0.99);
            (i % 5 === 2 ? shine : threads).push([[add(q.p, nrm, half), add(q.p, nrm, -half)]]);
          });
        }
      }
      layers.push(filled('accent', under), line('ink', pitch * 0.78, threads), line('ink/light/34', pitch * 0.78, shine));
    }
  }
  return layers;
}

function courses(glyphs, ctx, { rows, bond = 0.5, ratio = 2.5 }) {
  const { p, d } = ctx, high = p.H / rows, joint = high * 0.13, long = high * ratio, tones = [[], [], []];
  const edge = (y, polys) => spansAt(polys, y);
  for (const g of glyphs) {
    const polys = silhouette(g, p), ys = polys.flat().map((q) => q[1]), top = Math.floor(Math.min(...ys) / high - 0.3), bottom = Math.ceil(Math.max(...ys) / high + 0.3);
    for (let r = top; r < bottom; r++) {
      const spans = edge((r + 0.5) * high, polys), phase = (((r % 2) + 2) % 2) * long * bond;
      for (const [x0, x1] of spans) {
        if (x1 - x0 < high * 0.45) continue;
        const cuts = [x0];
        for (let x = Math.ceil((x0 - phase) / long) * long + phase; x < x1; x += long) if (x - cuts.at(-1) > long * 0.34 && x1 - x > long * 0.34) cuts.push(x);
        cuts.push(x1);
        for (let i = 1; i < cuts.length; i++) {
          const a = cuts[i - 1] + (i > 1 ? joint / 2 : 0), b = cuts[i] - (i < cuts.length - 1 ? joint / 2 : 0), y = r * high + joint / 2, h = high - joint;
          tones[d.pick([0, 0, 0, 1, 1, 2])].push(face([[a, y], [b, y], [b, y + h], [a, y + h]]));
        }
      }
    }
  }
  return [area('ink', tones[0]), area(ctx.has('accent') ? 'ink/accent/42' : 'ink/ground/20', tones[1]), area(ctx.has('accent') ? 'accent' : 'ink/dark/28', tones[2])];
}

function steps(glyphs, ctx, rows) {
  const high = ctx.p.H / rows, blocks = [];
  for (const g of glyphs) {
    const polys = silhouette(g, ctx.p), ys = polys.flat().map((q) => q[1]);
    for (let r = Math.floor(Math.min(...ys) / high + 0.4); r < Math.ceil(Math.max(...ys) / high - 0.4); r++) for (const [a, b] of spansAt(polys, (r + 0.5) * high)) if (b - a > high * 0.4) blocks.push(face([[a, r * high], [b, r * high], [b, (r + 1) * high + 1], [a, (r + 1) * high + 1]]));
  }
  return [area('ink', blocks)];
}

function tesserae(glyphs, ctx) {
  const { p, d } = ctx, layers = [];
  for (const raw of glyphs) {
    const g = splitCrossings(raw), order = tucked(g);
    for (const s of order) {
      const tones = [[], [], []], put = (pts) => tones[d.pick([0, 0, 0, 1, 1, 2])].push(face(pts));
      const grout = solid(s, g, p).map((c, i) => (s.closed && s.role !== 'dot' && i ? reversePath(same(c)) : same(c)));
      const tile = ctx.tile, gap = ctx.plain ? p.H * 0.03 : tile * 0.12;
      if (s.role === 'dot') {
        const n = 5;
        for (let i = 0; i < n; i++) { const a = (i * 2 * Math.PI) / n, b = ((i + 1) * 2 * Math.PI) / n, at = (t, r) => add(s.at, [Math.cos(t), Math.sin(t)], r); put([at(a + 0.12, s.r * 0.9), at(b - 0.12, s.r * 0.9), at((a + b) / 2, s.r * 0.2)]); }
      } else {
        const width = widthOf(s, g, p), whole2 = pathLength(s.segs);
        laid(s, width).forEach(({ run, from, total, gone, first, last }) => {
          const n = Math.max(1, Math.round(total / tile)), long = pathLength(run), o0 = trace(run, 10)[0], o1 = trace(run, 10).at(-1);
          const wants = Array.from({ length: n + 1 }, (_, i) => (i / n) * total + from);
          const stops = placeAlong(run, wants).map((o, i) => (wants[i] < 0 ? { ...o, p: add(o0.p, o0.d, wants[i]), s: 0 } : wants[i] > long ? { ...o, p: add(o1.p, o1.d, wants[i] - long), s: long } : o));
          for (let i = 0; i < n; i++) {
            const a = stops[i], b = stops[i + 1];
            if (far(a.p, b.p) < tile * 0.3) continue;
            const wa = thick(width, { ...a, s: gone + a.s }, whole2), wb = thick(width, { ...b, s: gone + b.s }, whole2), rows = Math.max(1, Math.round((wa + wb) / 2 / tile));
            for (let r = 0; r < rows; r++) {
              const f0 = r / rows - 0.5, f1 = (r + 1) / rows - 0.5, trim = gap / Math.max(wa, 1), along = gap / 2;
              const q = (o, w, f, dir) => add(add(o.p, left(o.d), w * f), o.d, dir * along);
              let quad = [q(a, wa, f0 + trim / 2, 1), q(b, wb, f0 + trim / 2, -1), q(b, wb, f1 - trim / 2, -1), q(a, wa, f1 - trim / 2, 1)];
              for (const [end, idx] of [['start', 0], ['end', n - 1]]) {
                const cut = !s.closed && i === idx && (end === 'start' ? first : last) && endCut(s[end], g);
                if (!cut) continue;
                const o = end === 'start' ? trace(s.segs, 10)[0] : trace(s.segs, 10).at(-1), [cp, cd] = cut(o.p, o.d);
                quad = quad.map((pt, v) => ((end === 'start' ? v === 0 || v === 3 : v === 1 || v === 2) ? meet(pt, o.d, add(cp, o.d, end === 'start' ? along : -along), cd) || pt : pt));
              }
              put(quad);
            }
          }
        });
      }
      if (ctx.plain) { layers.push(area('ink', tones.flat())); continue; }
      layers.push(filled(ctx.has('accent') ? 'accent' : 'ink/ground/72', grout), area('ink', tones[0]), area('ink/light/24', tones[1]), area(ctx.has('third') ? 'third' : 'ink/dark/26', tones[2]));
    }
  }
  return layers;
}

function punch(glyphs, ctx) {
  const holes = [], fine = [], pins = [], w = glyphs[0].w;
  for (const g of glyphs) {
    const seen = [], pitch = g.w * ctx.pitch;
    const put = (q, r) => { if (seen.some((o) => far(o, q) < pitch * 0.74)) return; seen.push(q); (r < g.w / 2 ? fine : holes).push(q); if (ctx.rim) pins.push(q); };
    const runs = g.strokes.filter((s) => s.role !== 'dot').flatMap((s) => runsOf(s.segs, s.closed).map((run) => ({ run, s, total: pathLength(run), ring: s.closed && runsOf(s.segs, true).length === 1 })));
    for (const { run } of runs) { put(run[0][0], g.w / 2); put(run.at(-1).at(-1), g.w / 2); }
    for (const { run, total, ring, s } of runs.sort((a, b) => b.total - a.total)) {
      const n = Math.max(1, Math.round(total / pitch)), r = (g.w / 2) * (s.role === 'accent' ? 0.86 : 1);
      for (const o of placeAlong(run, Array.from({ length: n - (ring ? 0 : 1) }, (_, i) => ((i + 1) / n) * total))) put(o.p, r);
    }
    for (const s of g.strokes) if (s.role === 'dot') holes.push(s.at);
  }
  return [spots('ink', w / 2, holes), spots('ink', w * 0.43, fine), ...(pins.length ? [spots('accent', w * 0.17, pins)] : [])];
}

function icing(glyphs, ctx) {
  const wide = [], slim = [], creases = [], glints = [], w = glyphs[0].w;
  for (const g of glyphs) {
    const pitch = w * 0.52;
    for (const s of g.strokes) {
      if (s.role === 'dot') { wide.push(s.at); glints.push(add(s.at, [-s.r * 0.26, -s.r * 0.34])); continue; }
      const total = pathLength(s.segs), n = Math.max(2, Math.round(total / pitch)), at = placeAlong(s.segs, Array.from({ length: n + (s.closed ? 0 : 1) }, (_, i) => (i / n) * total));
      at.forEach((o, i) => {
        (i % 2 ? slim : wide).push(o.p);
        const nrm = left(o.d), back = add(o.p, o.d, -w * 0.02);
        if (i < at.length - 1 || s.closed) {
          creases.push([[add(back, nrm, w * 0.44), add(add(back, nrm, w * 0.2), o.d, w * 0.5), add(add(back, nrm, -w * 0.2), o.d, w * 0.5), add(back, nrm, -w * 0.44)]]);
          if (i % 2 === 0) glints.push(add(o.p, [-w * 0.12, -w * 0.17]));
        }
      });
    }
  }
  return [spots('ink', w * 0.55, wide), spots('ink', w * 0.5, slim), line(ctx.has('accent') ? 'accent' : 'ink/dark/24', w * 0.075, creases), spots('ink/light/78', w * 0.065, glints)];
}

function plank(glyphs, ctx) {
  const { p, d } = ctx, seam = p.H * (ctx.seam || 0.011), boards = [[], []], grain = [], pegs = [];
  for (const raw of glyphs) {
    const g = splitCrossings(raw), { strokes, list } = meetings(g);
    for (const s of g.strokes) {
      if (s.role === 'dot') { const r = s.r * 0.92; boards[1].push(face([add(s.at, [-r, -r]), add(s.at, [r, -r]), add(s.at, [r, r]), add(s.at, [-r, r])])); pegs.push(oval(...s.at, r * 0.28)); continue; }
      const width = widthOf(s, g, p), runs = runsOf(s.segs, s.closed), whole2 = pathLength(s.segs);
      let gone = 0;
      runs.forEach((run, k) => {
        const total = pathLength(run), dots = trace(run, 10), stops = [0];
        const curved = run.some((q) => q.length === 4);
        if (curved) {
          const turn = (i) => Math.abs(Math.asin(clamp(dots[i - 1].d[0] * dots[i].d[1] - dots[i - 1].d[1] * dots[i].d[0], -1, 1))), all = dots.reduce((n, _, i) => n + (i ? turn(i) : 0), 0), n = Math.max(2, Math.round(all / 0.56)), each = all / n;
          let seen = 0, next = each / 2;
          for (let i = 1; i < dots.length; i++) { seen += turn(i); if (seen >= next) { stops.push(i); next += each; } }
        }
        stops.push(dots.length - 1);
        const at = [...new Set(stops)].map((i) => dots[i]), ring = s.closed && runs.length === 1;
        const dirs = at.slice(1).map((o, i) => unit(sub(o.p, at[i].p)));
        const first = k === 0 && !s.closed, last = k === runs.length - 1 && !s.closed;
        const cutLine = (i) => {
          if (ring && (i === 0 || i === at.length - 1)) return [at[0].p, left(unit(add(dirs[0], dirs.at(-1))))];
          if (i > 0 && i < at.length - 1) return [at[i].p, left(unit(add(dirs[i - 1], dirs[i])))];
          const isEnd = i > 0, own = isEnd ? last : first, o = at[i];
          if (own) { const how = hostCut(g, strokes, list, s, isEnd ? 'end' : 'start', seam * 0.4, p); return how ? how(o.p, o.d) : [o.p, left(o.d)]; }
          const other = runs[(k + (isEnd ? 1 : runs.length - 1)) % runs.length], od = isEnd ? trace(other, 20)[0].d : trace(other, 20).at(-1).d;
          return [o.p, unit(isEnd ? sub(od, o.d) : sub(o.d, od))];
        };
        dirs.forEach((dir, i) => {
          const nrm = left(dir), a = at[i], b = at[i + 1], w = thick(width, { d: dir, s: gone + (a.s + b.s) / 2 }, whole2) * (curved ? 1 : 1);
          const ca = cutLine(i), cb = cutLine(i + 1), pad = seam / 2;
          const corner = (side, [q, e], sign) => { const plain = add(add(sign > 0 ? a.p : b.p, nrm, (side * w) / 2), dir, sign * pad), hit = meet(plain, dir, add(q, dir, sign * pad), e); return hit && far(hit, plain) < w * 2.4 ? hit : plain; };
          const quad = [corner(1, ca, 1), corner(1, cb, -1), corner(-1, cb, -1), corner(-1, ca, 1)];
          boards[(i + k + (s.role === 'bar' ? 1 : 0)) % 2].push(face(quad));
          const long = far(a.p, b.p);
          for (const t of long > w * 1.6 ? [d.between(0.2, 0.34), d.between(0.46, 0.58), d.between(0.68, 0.82)] : [d.between(0.3, 0.42), d.between(0.6, 0.74)]) {
            const p0 = add(quad[0], sub(quad[3], quad[0]), t), p1 = add(quad[1], sub(quad[2], quad[1]), t), g0 = d.between(0.03, 0.22), g1 = d.between(0.03, 0.22), q0 = add(p0, sub(p1, p0), g0), q1 = add(p1, sub(p0, p1), g1), bow = w * d.between(-0.06, 0.06);
            grain.push([[q0, add(add(q0, sub(q1, q0), 0.33), nrm, bow), add(add(q0, sub(q1, q0), 0.66), nrm, -bow), q1]]);
          }
          if (!curved || long > w * 1.6) for (const [line2, sign, on] of [[ca, 1, !first || s.start === 'join'], [cb, -1, !last || s.end === 'join']]) if (on) { const base = meet(a.p, dir, line2[0], line2[1]) || a.p; if (far(base, sign > 0 ? a.p : b.p) < w * 1.4) pegs.push(oval(...add(base, dir, sign * w * 0.36), w * 0.085)); }
        });
        gone += total;
      });
    }
  }
  return [area('ink', boards[0]), area(ctx.has('accent') ? 'ink/accent/34' : 'ink/ground/16', boards[1]), line(ctx.has('accent') ? 'accent' : 'ink/dark/34', p.H * 0.0075, grain), area(ctx.has('accent') ? 'accent' : 'ink/dark/50', pegs)];
}

function truss(glyphs, ctx) {
  const { p } = ctx, rails = [], web = [], plates = [], bolts = [], bar = ctx.bar * p.H;
  for (const raw of glyphs) {
    const g = splitCrossings(raw), { strokes, list } = meetings(g);
    for (const s of g.strokes) {
      if (s.role === 'dot') { plates.push(oval(...s.at, s.r * 0.95)); bolts.push(oval(...s.at, s.r * 0.36)); continue; }
      const i = strokes.indexOf(s), total = pathLength(s.segs), reach = g.w / 2, width = widthOf(s, g, p, (g.w - bar) / g.w);
      const cut = (end) => { const how = endCut(s[end], g); if (how) return how; const m = list.find((n) => n.stroke === i && n.end === end); return m && !m.along && s[end] === 'join' ? besides({ p: m.p, d: m.d }, reach - bar / 2, 0, inward(s, end, g.w)) : null; };
      const loops = outline(s.segs, width, { closed: s.closed, start: s.closed ? null : cut('start'), end: s.closed ? null : cut('end') });
      rails.push(...loops);
      const n = Math.max(2, Math.round(total / (g.w * 0.62))), lean = isStraight(s) ? (() => { const d = unit(sub(s.segs.at(-1).at(-1), s.segs[0][0])); return (reach * Math.abs(d[0])) / Math.max(0.4, Math.abs(d[1])); })() : 0, from = s.start === 'join' ? reach : lean, to = total - (s.end === 'join' ? reach : lean);
      const at = placeAlong(s.segs, Array.from({ length: n + 1 }, (_, k) => lerp(from, to, k / n)));
      const pts = at.map((o, k) => add(o.p, left(o.d), ((k % 2 ? 1 : -1) * (thick(width, o, total))) / 2));
      web.push(pts.slice(1).map((q, k) => [pts[k], q]));
      for (const run of runsOf(s.segs, s.closed).slice(s.closed ? 0 : 1)) if (runsOf(s.segs, s.closed).length > 1) { plates.push(oval(...run[0][0], g.w * 0.26)); bolts.push(oval(...run[0][0], g.w * 0.1)); }
      for (const m of list.filter((q) => q.stroke === i && s[q.end] === 'join')) { plates.push(oval(...m.p, g.w * 0.26)); bolts.push(oval(...m.p, g.w * 0.1)); }
    }
  }
  return [line(ctx.has('accent') ? 'accent' : 'ink', bar * 0.72, web, { join: 'round' }), line('ink', bar, rails, { closed: true, join: 'miter' }), area('ink', plates), area('ink/ground/88', bolts)];
}

function inlay(glyphs, ctx) {
  const { p, d } = ctx, layers = [], names = ['accent', 'third', 'fourth'], wall = ctx.wall * p.H;
  glyphs.forEach((raw, index) => {
    const g0 = splitCrossings(raw), g = { ...g0, strokes: g0.strokes.flatMap((s) => partsAt(s, g0)) }, { strokes, list } = meetings(g);
    const order = tucked(g);
    let turn = index;
    for (const s of order) {
      layers.push(filled('ink', solid(s, g, p).map((c, i) => (s.closed && s.role !== 'dot' && i ? reversePath(same(c)) : same(c)))));
      const cells = { accent: [], third: [], fourth: [] };
      if (s.role === 'dot') { layers.push(area(names[turn++ % 3], [oval(...s.at, Math.max(s.r - wall, s.r * 0.4))])); continue; }
      if (g.w * (s.fine || 1) < wall * 3.4) continue;
      const width = widthOf(s, g, p), total = pathLength(s.segs), inner = (dir, at, long) => { const w = width(dir, at, long); return Array.isArray(w) ? w.map((v) => Math.max(v - wall * 2, v * 0.3)) : Math.max(w - wall * 2, w * 0.3); };
      const long = g.w * d.between(1.15, 1.7), n = Math.max(1, Math.round(total / long)), stops = Array.from({ length: n + 1 }, (_, i) => (i / n) * total);
      for (let i = 0; i < n; i++) {
        const segs = cutPath(s.segs, stops[i], stops[i + 1]), a = trace(segs, 10)[0], b = trace(segs, 10).at(-1);
        const edge = (end, o, sign) => {
          if ((end === 'start' ? i > 0 : i < n - 1) || s.closed) return () => [add(o.p, o.d, (sign * wall) / 2), left(o.d)];
          const own = list.find((m) => m.stroke === strokes.indexOf(s) && m.end === end);
          if (s[end] === 'join' && own && own.host !== own.stroke) return null;
          const how = hostCut(g, strokes, list, s, end, wall * 0.55, p);
          if (s[end] === 'join' && how) return how;
          const line2 = how ? how(o.p, o.d) : [o.p, left(o.d)];
          return () => [add(line2[0], o.d, sign * wall), line2[1]];
        };
        cells[names[turn++ % 3]].push(...outline(segs, (dir, at) => inner(dir, at + stops[i], total), { start: edge('start', a, 1), end: edge('end', b, -1) }).map((c) => same(c)));
      }
      layers.push(...names.map((name) => area(name, cells[name])));
    }
  });
  return layers;
}

function engrave(glyphs, ctx) {
  const { p } = ctx, pitch = p.H * ctx.pitch, bands = [[], [], []], rim = [];
  for (const g of glyphs) {
    const polys = silhouette(g, p), ys = polys.flat().map((q) => q[1]), y0 = Math.min(...ys), y1 = Math.max(...ys);
    for (let y = Math.ceil(y0 / pitch) * pitch; y < y1 - pitch * 0.2; y += pitch) {
      const share = clamp((y + p.H) / p.H, 0, 1), band = share < 0.34 ? 0 : share < 0.68 ? 1 : 2;
      for (const [a, b] of spansAt(polys, y)) if (b - a > pitch * 0.5) bands[band].push([[[a, y], [b, y]]]);
    }
    rim.push(...whole(g, p));
  }
  return [...bands.map((b, i) => line(i === 2 && ctx.has('accent') ? 'ink' : 'ink', pitch * [0.4, 0.52, 0.66][i], b, { cap: 'butt' }))];
}

function tape(glyphs, ctx) {
  const { p, d } = ctx, strips = [], laps = [];
  for (const g of glyphs) {
    const mine = [];
    for (const s of g.strokes) {
      const w = g.w * (s.fine || 1);
      const lay = (a, b, over) => {
        const u = rotate(unit(sub(b, a)), d.between(-0.025, 0.025)), n = left(u), p0 = add(a, u, -over[0]), p1 = add(b, u, over[1]), teeth = 5, zig = (q, sign) => Array.from({ length: teeth * 2 + 1 }, (_, i) => add(add(q, n, w / 2 - (w * i) / (teeth * 2)), u, sign * (i % 2 ? w * 0.075 : 0)));
        const near = zig(p1, 1), start = zig(p0, -1).reverse();
        const quad = [add(p0, n, w / 2), add(p1, n, w / 2), add(p1, n, -w / 2), add(p0, n, -w / 2)];
        mine.push({ body: ctx.small ? quad : [...near, ...start], quad });
      };
      if (s.role === 'dot') { lay(add(s.at, [-s.r * 0.8, 0]), add(s.at, [s.r * 0.8, 0]), [0, 0]); continue; }
      const runs = runsOf(s.segs, s.closed);
      runs.forEach((run, k) => {
        const dots = trace(run, 10), curved = run.some((q) => q.length === 4), ring = s.closed && runs.length === 1, inA = s.closed || k > 0, inB = s.closed || k < runs.length - 1;
        if (!curved) { lay(run[0][0], run.at(-1).at(-1), [inA ? w * 0.5 : s.start === 'join' ? w * 0.3 : 0, inB ? w * 0.5 : s.end === 'join' ? w * 0.3 : 0]); return; }
        const turn = (i) => Math.abs(Math.asin(clamp(dots[i - 1].d[0] * dots[i].d[1] - dots[i - 1].d[1] * dots[i].d[0], -1, 1))), all = dots.reduce((n, _, i) => n + (i ? turn(i) : 0), 0), n = Math.max(2, Math.round(all / 0.6)), each = all / n, stops = [0];
        let seen = 0, next = each / 2;
        for (let i = 1; i < dots.length; i++) { seen += turn(i); if (seen >= next) { stops.push(i); next += each; } }
        stops.push(dots.length - 1);
        const at = [...new Set(stops)].map((i) => dots[i].p).filter((q, i, all2) => !i || far(q, all2[i - 1]) > w * 0.2);
        for (let i = 1; i < at.length; i++) lay(at[i - 1], at[i], [i > 1 || ring ? w * 0.16 : inA ? w * 0.5 : 0, i < at.length - 1 || ring ? w * 0.16 : inB ? w * 0.5 : 0]);
      });
    }
    mine.forEach((a, i) => { strips.push(same(face(a.body))); mine.slice(i + 1).forEach((b) => { const lap = clipConvex(a.quad, b.quad); if (lap) laps.push(same(face(lap))); }); });
  }
  return [area('ink', strips), area(ctx.has('accent') ? 'accent' : 'ink/dark/30', laps)];
}

export const UNITS = {
  stitch: {
    does: 'satin stitch: threads laid side by side across each stroke over a coloured underlay, turning with the curve',
    trades: ['embroider', 'sew', 'tailor', 'cap', 'workwear', 'knit', 'quilt', 'denim', 'uniform', 'textile', 'baseball', 'scout', 'upholster'],
    weight: [0.15, 0.21], hand: { contrast: [0, 0.2], round: [0.7, 1], width: [0.86, 1.16], full: [0, 0.05] },
    cases: ['typed', 'upper', 'lower'], track: 1, draw: stitch,
    small: (glyphs, ctx) => plainLayers(glyphs, ctx.p),
  },
  brick: {
    does: 'laid in courses: whole and cut bricks in a running bond that lines up across the whole name',
    trades: ['brick', 'builder', 'build', 'bricklay', 'construction', 'property', 'housing', 'oven', 'pizza', 'chimney', 'contractor', 'restoration'],
    weight: [0.2, 0.26], hand: { contrast: [0, 0], round: [0.36, 0.9], width: [1, 1.28], waist: [0.46, 0.56], full: [0, 0.03] }, flat: true,
    cases: ['upper'], track: 0.8,
    draw: (glyphs, ctx) => courses(glyphs, ctx, { rows: ctx.traits.even > 0.5 ? 14 : 12 }),
    smallMost: 0.23, small: (glyphs, ctx) => steps(glyphs, ctx, 11),
  },
  tile: {
    does: 'small tiles set along the stroke, wedge shaped where it turns, with the grout showing between them',
    trades: ['tile', 'bath', 'pool', 'swim', 'spa', 'mosaic', 'hammam', 'metro', 'kitchen', 'trattoria', 'ceramic', 'laundry'],
    weight: [0.18, 0.24], hand: { contrast: [0, 0.12], round: [0.7, 1], width: [0.9, 1.24], full: [0, 0.05] },
    forms: { mouth: ['mouth'] },
    cases: ['upper', 'typed'], track: 1,
    draw: (glyphs, ctx) => tesserae(glyphs, { ...ctx, tile: glyphs[0].w / 2.6 }),
    small: (glyphs, ctx) => tesserae(glyphs, { ...ctx, tile: glyphs[0].w, plain: true }),
  },
  punch: {
    does: 'round holes punched along the stroke at an even pitch, one always landing on each corner',
    trades: ['ticket', 'punch', 'print', 'office', 'data', 'code', 'film', 'theatre', 'fair', 'perforat', 'bulb', 'light', 'show', 'button', 'bubble', 'bead'],
    line: true, weight: [0.092, 0.115], hand: { round: [0.6, 1], width: [0.95, 1.3], full: [0, 0.05], x: [0.72, 0.8] }, forms: { and: ['et', 'loop'] },
    cases: ['upper', 'lower', 'typed'], track: 1.15,
    draw: (glyphs, ctx) => punch(glyphs, { ...ctx, pitch: 1.12, rim: ctx.has('accent') }),
    smallWeight: 0.13, small: (glyphs, ctx) => punch(glyphs, { ...ctx, pitch: 1.02, rim: false }),
  },
  icing: {
    does: 'piped from a star tip: a run of soft shells, each one tucked behind the next',
    trades: ['cake', 'bakery', 'patisserie', 'pastry', 'dessert', 'ice cream', 'gelato', 'sweet', 'candy', 'donut', 'doughnut', 'confection', 'cream'],
    line: true, weight: [0.13, 0.17], hand: { round: [0.85, 1], width: [0.9, 1.2], full: [0, 0.05], branch: [0, 0.5] },
    cases: ['typed', 'lower', 'upper'], track: 1.02, draw: icing,
    small: (glyphs, ctx) => plainLayers(glyphs, ctx.p),
  },
  plank: {
    does: 'sawn boards: a mitre at each corner, staves round each curve, pegs through the joints and grain along the length',
    trades: ['wood', 'timber', 'joiner', 'carpent', 'furniture', 'cabin', 'boat', 'barn', 'floor', 'deck', 'sauna', 'lumber', 'orchard', 'farm'],
    weight: [0.19, 0.26], hand: { contrast: [0, 0.1], round: [0.55, 1], width: [0.9, 1.2], full: [0, 0] },
    cases: ['upper', 'typed'], track: 0.92, draw: plank,
    small: (glyphs, ctx) => plank(glyphs, { ...ctx, seam: 0.03 }).slice(0, 2).map((l) => ({ ...l, paint: 'ink' })),
  },
  truss: {
    does: 'steel lattice: two rails, a zigzag between them, and a bolted plate at every joint',
    trades: ['steel', 'crane', 'bridge', 'scaffold', 'engineer', 'metal', 'weld', 'rig', 'fairground', 'rail', 'tower', 'demolition', 'haulage'],
    weight: [0.17, 0.22], hand: { contrast: [0, 0], round: [0.6, 1], width: [0.95, 1.26], full: [0, 0.04] }, flat: true,
    cases: ['upper'], track: 1.02, draw: (glyphs, ctx) => truss(glyphs, { ...ctx, bar: 0.026 }),
    small: (glyphs, ctx) => plainLayers(glyphs, ctx.p),
  },
  inlay: {
    does: 'enamel in metal cells: the stroke is a tray with thin walls, each cell filled with its own colour',
    trades: ['enamel', 'watch', 'badge', 'medal', 'stained glass', 'glass', 'chapel', 'perfume', 'cosmetic', 'pharmacy', 'deco', 'hotel', 'motor'],
    weight: [0.21, 0.28], hand: { contrast: [0, 0.3], stress: [0, 0.6], round: [0.75, 1], width: [0.9, 1.24], full: [0, 0.05] },
    cases: ['upper', 'typed'], track: 0.9, draw: (glyphs, ctx) => inlay(glyphs, { ...ctx, wall: 0.026 }),
    small: (glyphs, ctx) => [filled('ink', glyphs.flatMap((g) => whole(g, ctx.p)))],
  },
  engrave: {
    does: 'ruled lines only, no outline: the letter is where the lines are, and they swell toward the foot',
    trades: ['bank', 'finance', 'insurance', 'account', 'legal', 'stamp', 'mint', 'bond', 'invest', 'audit', 'archive', 'university', 'weather', 'ocean'],
    weight: [0.21, 0.28], hand: { contrast: [0.05, 0.34], stress: [0.3, 1], round: [0.8, 1], width: [0.88, 1.2], full: [0, 0.05] },
    cases: ['upper', 'typed'], track: 1, draw: (glyphs, ctx) => engrave(glyphs, { ...ctx, pitch: 0.04 }),
    small: (glyphs, ctx) => engrave(glyphs, { ...ctx, pitch: 0.11 }).map((l) => ({ ...l, stroke: ctx.p.H * 0.082 })),
  },
  tape: {
    does: 'strips torn off a roll: toothed ends, corners run past each other, curves built from short overlapping lengths',
    trades: ['tape', 'pack', 'moving', 'removal', 'studio', 'zine', 'skate', 'art school', 'event', 'gig', 'repair', 'parcel', 'stationery'],
    weight: [0.15, 0.2], hand: { contrast: [0, 0], round: [0.7, 1], width: [0.86, 1.2], full: [0, 0.04] }, line: false,
    cases: ['upper', 'typed', 'lower'], track: 0.95, draw: tape,
    small: (glyphs, ctx) => tape(glyphs, ctx).slice(0, 1),
  },
};
