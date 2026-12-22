import { add, cross, cutPath, dot, far, left, meet, oval, pathLength, placeAlong, runsOf, same, sub, trace, unit } from './geometry.mjs';
import { meetings } from './setting.mjs';
import { area, face, line, plainLayers, rotate, splitCrossings } from './strokes.mjs';

const paths = (glyphs) => glyphs.flatMap((g) => g.strokes.filter((s) => s.role !== 'dot'));
const dots = (glyphs) => glyphs.flatMap((g) => g.strokes.filter((s) => s.role === 'dot'));
const nudge = (segs, dx, dy) => segs.map((s) => s.map(([x, y]) => [x + dx, y + dy]));

function strokesOut(paint, width, list, dx = 0, dy = 0) {
  return [...new Set(list.map((s) => s.fine || 1))].flatMap((fine) => [false, true].map((closed) => {
    const alike = list.filter((s) => (s.fine || 1) === fine && Boolean(s.closed) === closed);
    return alike.length ? line(paint, width * fine, alike.map((s) => nudge(s.segs, dx, dy)), closed ? { closed: true } : {}) : null;
  })).filter(Boolean);
}

function metal(kind, o, w, isEnd) {
  const out = isEnd ? o.d : [-o.d[0], -o.d[1]];
  if (kind === 'level') return [add(o.p, [0, (Math.sign(out[1]) * w) / 2]), [1, 0]];
  if (kind === 'plumb') return [add(o.p, [(Math.sign(out[0]) * w) / 2, 0]), [0, 1]];
  if (kind === 'join') return [o.p, left(out)];
  return [add(o.p, out, w / 2), left(out)];
}

const chords = (segs) => {
  const pts = [segs[0][0]];
  for (const s of segs) { const q = s.at(-1); if (far(q, pts.at(-1)) > 2) pts.push(q); }
  return pts.filter((q, i) => !i || i === pts.length - 1 || Math.abs(cross(unit(sub(q, pts[i - 1])), unit(sub(pts[i + 1], q)))) > 0.01);
};

function ribbon(glyphs, ctx) {
  const out = [];
  for (const g of glyphs) {
    const tucked = [...g.strokes].sort((a, b) => (b.start === 'join' || b.end === 'join') - (a.start === 'join' || a.end === 'join'));
    for (const s of tucked) {
      const w = g.w * (s.fine || 1);
      if (s.role === 'dot') { const r = s.r * 0.92; out.push({ tone: 'accent', pts: [add(s.at, [-r, -r]), add(s.at, [r, -r]), add(s.at, [r, r]), add(s.at, [-r, r])] }); continue; }
      const pts = chords(s.segs);
      if (s.closed) { pts.pop(); if (Math.abs(cross(unit(sub(pts[1], pts[0])), unit(sub(pts[0], pts.at(-1))))) < 0.01) pts.shift(); }
      const n = pts.length, sides = s.closed ? n : n - 1, dirs = Array.from({ length: sides }, (_, i) => unit(sub(pts[(i + 1) % n], pts[i])));
      const crease = (i) => { const a = dirs[(i - 1 + sides) % sides], b = dirs[i % sides], u = add(a, b); return [pts[i % n], Math.hypot(...u) < 0.05 ? left(b) : unit(u)]; };
      dirs.forEach((d, i) => {
        const a = pts[i], normal = left(d);
        const from = !s.closed && i === 0 ? metal(s.start, { p: a, d }, w, false) : crease(i), to = !s.closed && i === sides - 1 ? metal(s.end, { p: pts[i + 1], d }, w, true) : crease(i + 1);
        const corner = (side, [q, e]) => { const plain = add(q, normal, (side * w) / 2), hit = meet(add(a, normal, (side * w) / 2), d, q, e); return hit && far(hit, plain) < w * 2.2 ? hit : plain; };
        out.push({ tone: s.role === 'accent' || (i + (tucked.length > 1 && s.start === 'join' ? 1 : 0)) % 2 ? 'accent' : 'ink', pts: [corner(1, from), corner(1, to), corner(-1, to), corner(-1, from)] });
      });
    }
  }
  return out.map((o) => ({ paint: o.tone, paths: [same(face(o.pts))] }));
}

const joints = (g) => {
  const { strokes, list } = meetings(g), corners = [], free = [], bends = [];
  strokes.forEach((s, i) => {
    const runs = runsOf(s.segs, s.closed);
    runs.forEach((run, k) => { const next = runs[k + 1] || (s.closed && runs.length > 1 ? runs[0] : null); if (next) corners.push({ p: run.at(-1).at(-1), a: trace(run).at(-1).d, b: trace(next)[0].d }); });
    if (!s.closed) {
      const walk = trace(s.segs, 10);
      for (const [end, o, sign] of [['start', walk[0], -1], ['end', walk.at(-1), 1]]) if (s[end] !== 'join' && !list.some((m) => m.stroke === i && m.end === end)) free.push({ p: o.p, d: [o.d[0] * sign, o.d[1] * sign], kind: s[end], stroke: s });
    }
    const line2 = s.segs;
    line2.forEach((seg, k) => {
      const next = line2[k + 1] || (s.closed ? line2[0] : null);
      if (next && seg.length !== next.length) { const o = trace([seg], 10).at(-1); bends.push({ p: o.p, d: o.d }); }
    });
  });
  return { tees: list.filter((m) => strokes[m.stroke][m.end] === 'join'), corners, free, bends };
};

const across = (p, d, half) => [[add(p, left(d), half), add(p, left(d), -half)]];

function wire(glyphs, ctx) {
  const w = glyphs[0].w, coils = [], strands = paths(glyphs);
  for (const g of glyphs) {
    const j = joints(g);
    for (const t of j.tees) {
      const s = meetings(g).strokes[t.stroke], away = t.end === 'start' ? 1 : -1, walk = trace(s.segs, 8), total = walk.at(-1).s;
      const steps = [0.9, 1.35, 1.8, 2.25].map((k) => k * w).filter((k) => k < total * 0.45).map((k) => (away > 0 ? k : total - k)).sort((a, b) => a - b);
      for (const o of placeAlong(s.segs, steps)) coils.push([[add(o.p, rotate(left(o.d), 0.22), w * 0.84), add(o.p, rotate(left(o.d), 0.22), -w * 0.84)]]);
    }
  }
  return [
    ...strokesOut('ink', w, strands),
    ...dots(glyphs).map((s) => line('ink', w * 0.8, [oval(...s.at, s.r * 0.72)], { closed: true })),
    ...strokesOut('ink/ground/52', w * 0.16, strands, -w * 0.15, -w * 0.17),
    line('accent', w * 0.34, coils),
  ];
}

function rope(glyphs, ctx) {
  const w = glyphs[0].w, twists = [], bands = [], caps = [];
  for (const g of glyphs) {
    for (const s of g.strokes) {
      if (s.role === 'dot') continue;
      const total = pathLength(s.segs), n = Math.max(3, Math.round(total / (w * 0.46))), stops = Array.from({ length: n }, (_, i) => ((i + (s.closed ? 0 : 0.5)) / n) * total);
      for (const o of placeAlong(s.segs, stops)) {
        const n1 = left(o.d), a = add(add(o.p, n1, w * 0.47), o.d, -w * 0.4), b = add(add(o.p, n1, -w * 0.47), o.d, w * 0.4);
        twists.push([[a, add(a, o.d, w * 0.42), add(b, o.d, -w * 0.42), b]]);
      }
    }
    for (const e of joints(g).free) for (const k of [-0.05, 0.2, 0.45]) bands.push(across(add(e.p, e.d, -k * w), e.d, w * 0.5));
  }
  const strands = paths(glyphs);
  return [
    ...strokesOut('ink', w, strands),
    ...dots(glyphs).map((s) => area('ink', [oval(...s.at, s.r)])),
    line('ink/ground/86', w * 0.085, twists, { cap: 'butt' }),
    line('accent', w * 0.27, bands, { cap: 'butt' }),
  ];
}

function neon(glyphs, ctx) {
  const w = glyphs[0].w, tubes = [], dim = [], ends = [], clips = [];
  for (const raw of glyphs) {
    const g = raw, { strokes, list } = meetings(g);
    for (const s of g.strokes) {
      if (s.role === 'dot') { tubes.push({ segs: oval(...s.at, s.r * 0.66), closed: true }); continue; }
      const total = pathLength(s.segs), i = strokes.indexOf(s);
      const back = (end) => (s[end] === 'join' && list.some((m) => m.stroke === i && m.end === end) ? w * 1.5 : 0);
      const a = back('start'), b = back('end');
      if (a) dim.push(cutPath(s.segs, 0, a + w * 0.2));
      if (b) dim.push(cutPath(s.segs, total - b - w * 0.2, total));
      const lit = a || b ? cutPath(s.segs, a, total - b) : s.segs;
      tubes.push({ segs: lit, closed: s.closed });
      if (!s.closed && lit.length) {
        const walk = trace(lit, 10);
        for (const [o, sign] of [[walk[0], 1], [walk.at(-1), -1]]) ends.push([[add(o.p, o.d, -sign * w * 0.12), add(o.p, o.d, sign * w * 0.5)]]);
        if (total > ctx.p.H * 0.45 && s.role !== 'accent') for (const o of placeAlong(lit, [pathLength(lit) * 0.24, pathLength(lit) * 0.76])) clips.push(across(o.p, o.d, w * 0.86));
      }
    }
  }
  return [
    line('ink/ground/70', w * 0.55, dim),
    line('ink/ground/58', w * 0.3, clips),
    ...strokesOut('ink', w, tubes),
    line('ink/dark/45', w, ends),
    ...strokesOut('ink/light/82', w * 0.3, tubes),
  ];
}

function pipe(glyphs, ctx) {
  const w = glyphs[0].w, collars = [], thin = [], strands = paths(glyphs), stubs = [];
  for (const raw of glyphs) {
    const g = splitCrossings(raw), j = joints(g), { strokes } = meetings(g), seen = [];
    const collar = (p, d, k = 0.7) => { if (seen.some((q) => far(q, p) < w * 0.7)) return; seen.push(p); collars.push(across(p, d, w * k)); };
    for (const t of j.tees) {
      const s = strokes[t.stroke], total = pathLength(s.segs), o = placeAlong(s.segs, [t.end === 'start' ? w * 0.95 : total - w * 0.95])[0];
      collar(o.p, o.d);
      const host = strokes[t.host], long = pathLength(host.segs);
      for (const at of [t.s - w * 0.95, t.s + w * 0.95]) if (host.closed || (at > w * 0.6 && at < long - w * 0.6)) { const q = placeAlong(host.segs, [(at + long) % long])[0]; collar(q.p, q.d); }
    }
    for (const c of j.corners) { collar(add(c.p, c.a, -w * 0.95), c.a); collar(add(c.p, c.b, w * 0.95), c.b); }
    for (const b of j.bends) collar(b.p, b.d);
    for (const e of j.free) { stubs.push([[e.p, add(e.p, e.d, w * 0.5)]]); collar(add(e.p, e.d, w * 0.34), e.d, 0.74); }
  }
  return [
    ...strokesOut('ink', w, strands).map((l) => ({ ...l, cap: 'butt' })),
    line('ink', w, stubs, { cap: 'butt' }),
    ...dots(glyphs).map((s) => area('ink', [oval(...s.at, s.r)])),
    ...strokesOut('ink/light/46', w * 0.15, strands, -w * 0.16, -w * 0.18).map((l) => ({ ...l, cap: 'butt' })),
    line('accent', w * 0.34, collars, { cap: 'butt' }),
    line('accent/light/45', w * 0.09, collars.map(([[a, b]]) => [[add(a, sub(b, a), 0.12), add(a, sub(b, a), 0.42)]]), { cap: 'butt' }),
  ];
}

const boxAround = (glyphs, pad) => {
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const g of glyphs) for (const s of g.strokes) for (const [x, y] of s.role === 'dot' ? [add(s.at, [-s.r, -s.r]), add(s.at, [s.r, s.r])] : s.segs.flat()) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
  return [x0 - pad, y0 - pad, x1 - x0 + pad * 2, y1 - y0 + pad * 2];
};

function groove(glyphs, ctx) {
  const w = glyphs[0].w, n = ctx.lines, group = [], strands = paths(glyphs), step = w / (2 * n - 1);
  for (let k = 0; k < n; k++) {
    const wide = w - k * 2 * step * (n > 2 ? 1 : 1);
    if (wide <= 0) break;
    group.push(...strokesOut('on', wide, strands).map((l) => ({ ...l, on: k % 2 === 0 })));
  }
  for (const s of dots(glyphs)) for (let k = 0; k < n; k++) { const r = s.r * (1 - (2 * k * step) / w); if (r > 0) group.push({ paths: [oval(...s.at, r)], on: k % 2 === 0 }); }
  return [{ paint: 'ink', group, box: boxAround(glyphs, w) }];
}

function circuit(glyphs, ctx) {
  const w = glyphs[0].w, tracks = [], pads = [], vias = [], ring = (e) => add(e.p, e.d, -w * 0.12);
  for (const g of glyphs) {
    const j = joints(g);
    for (const s of g.strokes) {
      if (s.role === 'dot') { pads.push(oval(...s.at, s.r)); continue; }
      const total = pathLength(s.segs), walk = placeAlong(s.segs, Array.from({ length: Math.ceil(total / 5) + 1 }, (_, i) => Math.min(total, i * 5)));
      const clear = (list, run) => {
        const e = j.free.find((q) => q.stroke === s && far(q.p, list[0].p) < 1), at = e && ring(e);
        return e ? run(list.find((o) => far(o.p, at) > w * 1.08) || list[0]) : 0;
      };
      const a = clear(walk, (o) => o.s), b = clear([...walk].reverse(), (o) => total - o.s);
      tracks.push(s.closed ? s : { ...s, segs: cutPath(s.segs, a, total - b) });
    }
    for (const e of j.free) if (e.stroke.role !== 'accent') pads.push(oval(...ring(e), w * 0.86));
    for (const t of j.tees) vias.push(oval(...t.p, w * 0.92));
    for (const c of j.corners) if (!j.free.some((e) => far(ring(e), c.p) < w * 1.3)) vias.push(oval(...c.p, w * 0.5));
  }
  return [...strokesOut('ink', w, tracks), line('accent', w * 0.52, pads, { closed: true }), area('ink', vias)];
}

const shod = (glyphs, ctx, foot) => [...plainLayers(glyphs, ctx.p), ...glyphs.flatMap((g) => joints(g).free.filter((e) => e.stroke.role !== 'accent').map((e) => foot(e, g.w)))];

export const LINES = {
  ribbon: {
    does: 'one flat strip folded at every corner, so the face and the back of the ribbon take turns',
    trades: ['ribbon', 'gift', 'wrap', 'fashion', 'textile', 'fabric', 'award', 'wedding', 'belt', 'strap', 'post', 'courier'],
    line: true, fold: true, weight: [0.15, 0.2],
    hand: { round: [0, 0], width: [0.86, 1.2], full: [0, 0], x: [0.7, 0.8] },
    forms: { A: ['point', 'flat'], E: ['square'], G: ['bar'], I: ['plain'], J: ['plain'], K: ['branch', 'high'], M: ['deep', 'short'], P: ['shut'], Q: ['kick', 'cross'], R: ['leg', 'stem'], Y: ['fork', 'cup'], a: ['double', 'single'], e: ['flat'], g: ['single', 'flat'], y: ['fork', 'cup'], and: ['et'] },
    cases: ['upper', 'typed', 'lower'], track: 1,
    draw: ribbon, small: (glyphs, ctx) => ribbon(glyphs, ctx).map((l) => (l.paint === 'accent' ? { ...l, paint: 'ink/accent/60' } : l)),
  },
  wire: {
    does: 'bent from one gauge of wire, with a short length wound round every joint',
    trades: ['wire', 'fence', 'florist', 'jewel', 'basket', 'bicycle', 'bike', 'spring', 'lamp', 'craft', 'studio'],
    line: true, weight: [0.055, 0.085],
    hand: { round: [0.8, 1], width: [0.86, 1.3], full: [0, 0.06], even: [0, 0.8] },
    forms: { A: ['point', 'arch'] },
    cases: ['upper', 'typed', 'lower'], track: 1,
    draw: wire, smallWeight: 0.1, small: (glyphs, ctx) => plainLayers(glyphs, ctx.p),
  },
  rope: {
    does: 'laid rope: strands twisting across the line, whipped at the ends',
    trades: ['rope', 'sail', 'climb', 'marina', 'boat', 'harbour', 'harbor', 'rigging', 'ranch', 'western', 'dock', 'ferry', 'hammock'],
    line: true, weight: [0.11, 0.15],
    hand: { round: [0.8, 1], width: [0.88, 1.25], full: [0, 0.05] },
    cases: ['upper', 'typed', 'lower'], track: 1,
    draw: rope, small: (glyphs, ctx) => shod(glyphs, ctx, (e, w) => line('accent', w, [[[add(e.p, e.d, -w * 0.55), add(e.p, e.d, w * 0.1)]]], { cap: 'butt' })),
  },
  neon: {
    does: 'bent glass tube: a hot core, painted-out returns where one length passes behind another, clips to the wall',
    trades: ['bar', 'club', 'motel', 'arcade', 'karaoke', 'night', 'cocktail', 'ramen', 'cinema', 'bowling', 'casino', 'tattoo', 'liquor'],
    line: true, weight: [0.062, 0.085], dark: true,
    hand: { round: [0.7, 1], width: [0.84, 1.24], full: [0, 0.08] },
    cases: ['typed', 'upper', 'lower'], track: 1.05,
    draw: neon, smallWeight: 0.1, small: (glyphs, ctx) => plainLayers(glyphs, ctx.p),
  },
  pipe: {
    does: 'lengths of pipe and elbows, with a collar at every bend and tee',
    trades: ['plumb', 'pipe', 'boiler', 'heating', 'drain', 'gas', 'water', 'brewery', 'mechanic', 'engine', 'hvac', 'radiator', 'sprinkler'],
    line: true, weight: [0.12, 0.155],
    hand: { round: [0.4, 0.62], width: [0.84, 1.16], full: [0, 0], x: [0.7, 0.8] },
    forms: { E: ['square'], K: ['branch', 'high', 'crotch'], and: ['et'], M: ['deep', 'short', 'arch'], A: ['arch', 'point'] },
    cases: ['upper'], track: 1.22,
    draw: pipe, small: (glyphs, ctx) => shod(glyphs, ctx, (e, w) => line('ink', w * 0.46, [across(add(e.p, e.d, w * 0.27), e.d, w * 0.84)], { cap: 'butt' })),
  },
  groove: {
    does: 'parallel lines that run side by side round every turn, like a groove in a record or lanes on a track',
    trades: ['record', 'music', 'vinyl', 'running', 'track', 'race', 'cycle', 'dance', 'radio', 'festival', 'farm', 'plough', 'topograph', 'skate'],
    line: true, weight: [0.19, 0.26],
    hand: { round: [0.7, 1], width: [0.95, 1.3], full: [0, 0.08], x: [0.74, 0.8] },
    forms: { and: ['et'] },
    cases: ['upper', 'lower', 'typed'], track: 0.9,
    draw: (glyphs, ctx) => groove(glyphs, { ...ctx, lines: ctx.traits.even > 0.5 ? 4 : 3 }),
    small: (glyphs, ctx) => groove(glyphs, { ...ctx, lines: 2 }),
  },
  circuit: {
    does: 'copper track: bends taken at an angle, a ring pad at every loose end',
    trades: ['electric', 'electronic', 'circuit', 'solder', 'battery', 'robot', 'hardware', 'charger', 'sensor', 'data centre', 'telecom', 'synth'],
    line: true, chamfer: true, weight: [0.062, 0.088],
    hand: { round: [0.36, 0.7], width: [0.84, 1.24], full: [0, 0], x: [0.7, 0.8] },
    forms: { A: ['arch', 'point', 'flat'], and: ['et'], G: ['bar', 'spur'], K: ['branch', 'high', 'crotch'], Y: ['cup', 'fork'] },
    cases: ['upper', 'typed', 'lower'], track: 1.42,
    draw: circuit, smallWeight: 0.095, small: (glyphs, ctx) => shod(glyphs, ctx, (e, w) => area('ink', [oval(...add(e.p, e.d, -w * 0.12), w * 0.84)])),
  },
};
