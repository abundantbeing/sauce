const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const RAD = Math.PI / 180;

export function rng(seed) {
  let s = (seed >>> 0) || 1;
  return () => {
    s += 0x6D2B79F5;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function noise1(seed) {
  const r = rng(seed);
  const v = Array.from({ length: 1024 }, r);
  const n = (x) => { const i = Math.floor(x), f = x - i, u = f * f * (3 - 2 * f); return lerp(v[i & 1023], v[(i + 1) & 1023], u); };
  return (x, oct = 4) => {
    let a = 0, amp = 0.5, fr = 1, norm = 0;
    for (let o = 0; o < oct; o++) { a += amp * n(x * fr + o * 31.7); norm += amp; amp *= 0.5; fr *= 2.03; }
    return a / norm;
  };
}

const G = (v) => `rgb(${v | 0},${v | 0},${v | 0})`;
const GA = (v, a) => `rgba(${v | 0},${v | 0},${v | 0},${a})`;

const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const mul = (a, s) => [a[0] * s, a[1] * s, a[2] * s];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const norm = (a) => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };

export const HOUSES = [
  {
    id: 'alvik', name: 'Hus Ålvik', place: 'Ålvik', year: 2023, area: '128', volume: '58', pitch: 27, timber: 'cross-laminated spruce, spruce cladding',
    text: 'A family house on a steep plot above the fjord. Two floors step down the rock, and the living room looks straight up the Hardangerfjord.',
    site: 'fjord', kind: 'clt', seed: 11,
    vols: [{ w: 7.6, len: 14, eave: 3.2, pitch: 27, win: [
      { f: 'front', u: [0.7, 6.9], h: [0.35, 2.85], lit: 1, mull: 5 },
      { f: 'front', gable: 1, u: [1.6, 6.0], h: [3.35, 0], lit: 0.9, mull: 3 },
      { f: 'right', u: [2.2, 3.6], h: [0.9, 2.5], lit: 1 },
      { f: 'right', u: [5.0, 9.6], h: [1.9, 2.6], lit: 0.85, mull: 4 },
      { f: 'right', u: [11.2, 12.4], h: [0.4, 2.5], lit: 0 },
      { f: 'left', u: [3, 5], h: [1, 2.4], lit: 1 },
    ] }],
  },
  {
    id: 'kvamskogen', name: 'Hytte Kvamskogen', place: 'Kvamskogen', year: 2019, area: '68', volume: '34', pitch: 38, timber: 'laft, round spruce logs',
    text: 'A log cabin on the mountain plateau, 600 metres up. The roof is steep so the snow slides off, and the logs were felled two valleys away.',
    site: 'plateau', kind: 'log', seed: 23, snow: 1,
    vols: [{ w: 6.4, len: 9.5, eave: 2.6, pitch: 38, win: [
      { f: 'front', u: [0.7, 2.3], h: [0.9, 2.1], lit: 1, mull: 2 },
      { f: 'front', u: [3.4, 4.4], h: [0, 2.1], lit: 0.7, door: 1 },
      { f: 'front', u: [4.9, 5.8], h: [0.9, 2.1], lit: 1 },
      { f: 'front', gable: 1, u: [2.6, 3.8], h: [3.2, 4.3], lit: 0.8 },
      { f: 'right', u: [2.0, 3.4], h: [0.9, 2.0], lit: 1 },
      { f: 'right', u: [6.2, 7.4], h: [0.9, 2.0], lit: 0 },
      { f: 'left', u: [3.0, 4.5], h: [0.9, 2.0], lit: 1 },
    ] }],
  },
  {
    id: 'oystese', name: 'Hus Øystese', place: 'Øystese', year: 2021, area: '162', volume: '74', pitch: 30, timber: 'cross-laminated spruce, untreated spruce cladding',
    text: 'A house in an apple orchard for a family of five. The workshop wing sits across the slope, so the trees between them keep their light.',
    site: 'orchard', kind: 'clt', seed: 37,
    vols: [
      { w: 8.4, len: 15, eave: 3.6, pitch: 30, win: [
        { f: 'front', u: [1.0, 3.6], h: [0.3, 2.6], lit: 1, mull: 2 },
        { f: 'front', u: [4.6, 7.6], h: [0.3, 2.6], lit: 1, mull: 2 },
        { f: 'front', gable: 1, u: [2.6, 5.8], h: [3.9, 0], lit: 0.9, mull: 2 },
        { f: 'right', u: [1.5, 2.7], h: [0.9, 2.5], lit: 1 },
        { f: 'right', u: [4.2, 8.8], h: [0.3, 2.6], lit: 1, mull: 4 },
        { f: 'right', u: [11.0, 12.2], h: [0.9, 2.5], lit: 0 },
        { f: 'left', u: [2, 4], h: [0.9, 2.5], lit: 1 },
      ] },
      { w: 5.2, len: 7, eave: 2.6, pitch: 30, x: -10.5, z: 6.5, rot: 90, win: [
        { f: 'front', u: [1.2, 4.0], h: [0, 2.3], lit: 0.4, door: 1 },
        { f: 'right', u: [2.0, 4.6], h: [1.0, 2.1], lit: 0.7 },
        { f: 'left', u: [2.0, 4.6], h: [1.0, 2.1], lit: 0.7 },
      ] },
    ],
  },
  {
    id: 'fyksesund', name: 'Naust Fyksesund', place: 'Fyksesund', year: 2017, area: '46', volume: '22', pitch: 42, timber: 'laft, spruce boat doors',
    text: 'A boathouse at the water with a sleeping loft under the roof. The boat goes in below, and the loft window looks down the fjord arm.',
    site: 'shore', kind: 'log', seed: 41,
    vols: [{ w: 5.4, len: 8, eave: 2.3, pitch: 42, win: [
      { f: 'front', u: [1.0, 4.4], h: [0, 2.0], lit: 0, door: 1, boat: 1 },
      { f: 'front', gable: 1, u: [2.0, 3.4], h: [2.8, 3.9], lit: 1, mull: 2 },
      { f: 'right', u: [3.0, 4.2], h: [1.0, 1.9], lit: 0.8 },
      { f: 'left', u: [3.0, 4.2], h: [1.0, 1.9], lit: 0.8 },
    ] }],
  },
  {
    id: 'torvikbygd', name: 'Hytter Tørvikbygd', place: 'Tørvikbygd', year: 2020, area: '2 × 34', volume: '31', pitch: 35, timber: 'cross-laminated spruce, one shared deck',
    text: 'Two small cabins for two sisters, eleven metres apart, joined by one deck. Each has one room, one bed alcove and one big window.',
    site: 'pines', kind: 'clt', seed: 53,
    vols: [
      { w: 4.6, len: 7.4, eave: 2.6, pitch: 35, x: -4.2, win: [
        { f: 'front', u: [0.6, 4.0], h: [0.2, 2.3], lit: 1, mull: 2 },
        { f: 'right', u: [2.0, 3.0], h: [0.8, 2.2], lit: 0.7 },
        { f: 'left', u: [2.6, 3.8], h: [0.8, 2.2], lit: 0.7 },
      ] },
      { w: 4.6, len: 7.4, eave: 2.6, pitch: 35, x: 4.4, z: 2.4, win: [
        { f: 'front', u: [0.6, 4.0], h: [0.2, 2.3], lit: 0.9, mull: 2 },
        { f: 'right', u: [3.6, 4.8], h: [0.8, 2.2], lit: 1 },
        { f: 'left', u: [2.6, 3.8], h: [0.8, 2.2], lit: 0.6 },
      ] },
    ],
  },
  {
    id: 'utne', name: 'Hus Utne', place: 'Utne', year: 2024, area: '104', volume: '47', pitch: 33, timber: 'cross-laminated spruce, spruce cladding',
    text: 'A house for a retired ferry captain, across the fjord from the studio. One floor, no steps, and a covered porch that faces the ferry quay.',
    site: 'fjord', kind: 'clt', seed: 67,
    vols: [{ w: 7, len: 12.5, eave: 3.0, pitch: 33, win: [
      { f: 'front', u: [0.8, 3.2], h: [0.3, 2.5], lit: 1, mull: 2 },
      { f: 'front', u: [4.0, 6.2], h: [0.3, 2.5], lit: 1, mull: 2 },
      { f: 'front', gable: 1, u: [2.6, 4.4], h: [3.4, 0], lit: 0.8 },
      { f: 'right', u: [1.6, 2.8], h: [0.9, 2.3], lit: 1 },
      { f: 'right', u: [5.0, 6.2], h: [0.9, 2.3], lit: 1 },
      { f: 'right', u: [8.4, 10.6], h: [0.3, 2.5], lit: 0.6, mull: 2 },
      { f: 'left', u: [3, 5], h: [0.9, 2.3], lit: 1 },
    ] }],
  },
];

export const NAUST = {
  id: 'studio', name: 'Skarv studio', site: 'shore', kind: 'log', seed: 79,
  vols: [{ w: 6.2, len: 10, eave: 2.6, pitch: 40, win: [
    { f: 'front', u: [0.8, 5.4], h: [0.2, 2.3], lit: 1, mull: 4 },
    { f: 'front', gable: 1, u: [2.2, 4.0], h: [3.0, 4.6], lit: 1, mull: 2 },
    { f: 'right', u: [2.0, 7.6], h: [1.0, 2.1], lit: 1, mull: 5 },
    { f: 'left', u: [3.0, 6.0], h: [1.0, 2.1], lit: 1 },
  ] }],
};

export const byId = (id) => HOUSES.find((h) => h.id === id) || (id === 'studio' ? NAUST : HOUSES[0]);

function camera(pos, look, fov, W, H, shiftY = 0, shiftX = 0) {
  const fwd = norm(sub(look, pos));
  const right = norm(cross([0, 1, 0], fwd));
  const up = cross(fwd, right);
  const f = (W / 2) / Math.tan((fov * RAD) / 2);
  const P = (p) => {
    const d = sub(p, pos);
    const z = Math.max(0.05, dot(d, fwd));
    return [W / 2 + shiftX + (f * dot(d, right)) / z, H / 2 + shiftY - (f * dot(d, up)) / z, z];
  };
  const fh = norm([fwd[0], 0, fwd[2]]);
  return { P, pos, fwd, f, horizon: P(add(pos, mul(fh, 1e5)))[1] };
}

function faces(house) {
  const out = [];
  for (const v of house.vols) {
    const t = Math.tan(v.pitch * RAD), hw = v.w / 2, rH = v.eave + hw * t, o = v.o ?? 0.45;
    const a = ((v.rot || 0) * RAD), c = Math.cos(a), s = Math.sin(a);
    const X = v.x || 0, Z = v.z || 0, Y = v.y || 0;
    const W = (p) => [X + p[0] * c + p[2] * s, Y + p[1], Z - p[0] * s + p[2] * c];
    const N = (n) => norm([n[0] * c + n[2] * s, n[1], -n[0] * s + n[2] * c]);
    const gableTop = (u) => v.eave + (hw - Math.abs(u - hw)) * t;
    const flat = () => v.eave;
    const mk = (id, kind, pts, n, o3, U, len, top) => {
      const face = { id, kind, vol: v, house, pts: pts.map(W), n: N(n), o: W(o3), U: N(U), V: [0, 1, 0], len, top };
      face.at = (u, h) => add(add(face.o, mul(face.U, u)), [0, h, 0]);
      out.push(face);
    };
    mk('front', 'gable', [[-hw, 0, 0], [hw, 0, 0], [hw, v.eave, 0], [0, rH, 0], [-hw, v.eave, 0]], [0, 0, -1], [-hw, 0, 0], [1, 0, 0], v.w, gableTop);
    mk('back', 'gable', [[hw, 0, v.len], [-hw, 0, v.len], [-hw, v.eave, v.len], [0, rH, v.len], [hw, v.eave, v.len]], [0, 0, 1], [hw, 0, v.len], [-1, 0, 0], v.w, gableTop);
    mk('right', 'wall', [[hw, 0, 0], [hw, 0, v.len], [hw, v.eave, v.len], [hw, v.eave, 0]], [1, 0, 0], [hw, 0, 0], [0, 0, 1], v.len, flat);
    mk('left', 'wall', [[-hw, 0, v.len], [-hw, 0, 0], [-hw, v.eave, 0], [-hw, v.eave, v.len]], [-1, 0, 0], [-hw, 0, v.len], [0, 0, -1], v.len, flat);
    const sa = Math.sin(Math.atan(t)), ca = Math.cos(Math.atan(t));
    const ey = v.eave - o * t, th = 0.32;
    mk('roofR', 'roof', [[hw + o, ey, -o], [hw + o, ey, v.len + o], [0, rH + th, v.len + o], [0, rH + th, -o]], [sa, ca, 0], [0, 0, -o], [0, 0, 1], v.len + 2 * o, flat);
    mk('roofL', 'roof', [[0, rH + th, -o], [0, rH + th, v.len + o], [-hw - o, ey, v.len + o], [-hw - o, ey, -o]], [-sa, ca, 0], [0, 0, -o], [0, 0, 1], v.len + 2 * o, flat);
    mk('fasciaF', 'fascia', [[-hw - o, ey, -o], [0, rH + th, -o], [hw + o, ey, -o], [hw + o, ey - 0.26, -o], [0, rH + th - 0.3, -o], [-hw - o, ey - 0.26, -o]], [0, 0, -1], [-hw, 0, -o], [1, 0, 0], v.w, flat);
    mk('fasciaB', 'fascia', [[hw + o, ey, v.len + o], [0, rH + th, v.len + o], [-hw - o, ey, v.len + o], [-hw - o, ey - 0.26, v.len + o], [0, rH + th - 0.3, v.len + o], [hw + o, ey - 0.26, v.len + o]], [0, 0, 1], [hw, 0, v.len + o], [-1, 0, 0], v.w, flat);
    mk('plinthF', 'plinth', [[-hw + 0.15, -0.7, 0.15], [hw - 0.15, -0.7, 0.15], [hw - 0.15, 0, 0.15], [-hw + 0.15, 0, 0.15]], [0, 0, -1], [-hw, 0, 0], [1, 0, 0], v.w, flat);
    mk('plinthR', 'plinth', [[hw - 0.15, -0.7, 0.15], [hw - 0.15, -0.7, v.len - 0.15], [hw - 0.15, 0, v.len - 0.15], [hw - 0.15, 0, 0.15]], [1, 0, 0], [hw, 0, 0], [0, 0, 1], v.len, flat);
    mk('plinthL', 'plinth', [[-hw + 0.15, -0.7, v.len - 0.15], [-hw + 0.15, -0.7, 0.15], [-hw + 0.15, 0, 0.15], [-hw + 0.15, 0, v.len - 0.15]], [-1, 0, 0], [-hw, 0, v.len], [0, 0, -1], v.len, flat);
  }
  return out;
}

const projPoly = (cam, pts) => pts.map(cam.P);
function pathPoly(ctx, poly) { ctx.beginPath(); poly.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]))); ctx.closePath(); }
function line(ctx, a, b) { ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke(); }

function windowPoly(face, w) {
  const [u0, u1] = w.u;
  if (w.gable) {
    const top = (u) => face.top(u) - 0.35;
    const pts = [[u0, w.h[0]], [u1, w.h[0]]];
    const steps = 6;
    for (let i = 0; i <= steps; i++) {
      const u = lerp(u1, u0, i / steps);
      pts.push([u, w.h[1] ? Math.min(w.h[1], top(u)) : top(u)]);
    }
    return pts.map(([u, h]) => face.at(u, h));
  }
  return [[u0, w.h[0]], [u1, w.h[0]], [u1, w.h[1]], [u0, w.h[1]]].map(([u, h]) => face.at(u, h));
}

function visible(cam, f) {
  const c = f.pts.reduce((s, p) => add(s, p), [0, 0, 0]).map((x) => x / f.pts.length);
  return dot(f.n, sub(cam.pos, c)) > 0;
}

function depthOf(cam, f) { return f.pts.reduce((s, p) => s + cam.P(p)[2], 0) / f.pts.length; }

function drawHouse(ctx, cam, house, mode, U, opt = {}) {
  const all = faces(house);
  const list = all.filter((f) => visible(cam, f)).sort((a, b) => depthOf(cam, b) - depthOf(cam, a));
  const moon = norm([-0.55, 0.55, -0.6]);
  const sun = norm(opt.sun || [-0.75, 0.45, -0.35]);
  const lit = [];
  const lw = Math.max(0.6, U * 0.9);
  for (const f of list) {
    const poly = projPoly(cam, f.pts);
    const lam = Math.max(0, dot(f.n, mode === 'night' ? moon : sun));
    let tone;
    if (mode === 'night') {
      tone = f.kind === 'roof' ? (house.snow ? 120 + 70 * lam : 16 + 30 * lam) : f.kind === 'plinth' ? 8 : f.kind === 'fascia' ? 30 : 24 + 30 * lam;
    } else if (mode === 'model') {
      tone = f.kind === 'roof' ? 168 + 70 * lam : f.kind === 'plinth' ? 120 : 150 + 80 * lam;
    } else {
      tone = f.kind === 'roof' ? 58 + 70 * lam : f.kind === 'plinth' ? 40 : f.kind === 'fascia' ? 70 + 60 * lam : 96 + 118 * lam;
    }
    if (mode === 'lines' || mode === 'sketch') {
      if (f.kind === 'plinth') continue;
      ctx.fillStyle = G(250); pathPoly(ctx, poly); ctx.fill();
      strokePoly(ctx, poly, mode, U, opt.rnd);
      if (f.kind === 'wall' || f.kind === 'gable') {
        ctx.save(); pathPoly(ctx, poly); ctx.clip();
        ctx.strokeStyle = GA(mode === 'sketch' ? 120 : 60, mode === 'sketch' ? 0.35 : 0.45); ctx.lineWidth = lw * 0.5;
        cladding(ctx, cam, f, (a, b) => mode === 'sketch' ? sketchLine(ctx, a, b, U, opt.rnd) : line(ctx, a, b), 0.6);
        ctx.restore();
      }
      for (const w of f.vol.win || []) if (w.f === f.id) {
        const wp = projPoly(cam, windowPoly(f, w));
        ctx.fillStyle = G(mode === 'sketch' ? 236 : 226); pathPoly(ctx, wp); ctx.fill();
        strokePoly(ctx, wp, mode, U * 0.8, opt.rnd);
      }
      continue;
    }
    ctx.fillStyle = G(tone); pathPoly(ctx, poly); ctx.fill();
    if (f.kind === 'wall' || f.kind === 'gable') {
      ctx.save(); pathPoly(ctx, poly); ctx.clip();
      const dark = mode === 'night' ? tone - 9 : tone - 26;
      ctx.strokeStyle = G(Math.max(0, dark)); ctx.lineWidth = lw * (house.kind === 'log' ? 1.4 : 0.7);
      cladding(ctx, cam, f, (a, b) => line(ctx, a, b), house.kind === 'log' ? 1 : 0.5);
      if (house.kind === 'log' && mode !== 'model') {
        ctx.strokeStyle = G(Math.min(255, tone + (mode === 'night' ? 8 : 20))); ctx.lineWidth = lw * 0.6;
        cladding(ctx, cam, f, (a, b) => line(ctx, [a[0], a[1] + U * 1.2], [b[0], b[1] + U * 1.2]), 1);
      }
      const shade = ctx.createLinearGradient(0, Math.min(...poly.map((p) => p[1])), 0, Math.max(...poly.map((p) => p[1])));
      shade.addColorStop(0, GA(0, mode === 'night' ? 0.25 : 0.18)); shade.addColorStop(0.18, GA(0, 0));
      ctx.fillStyle = shade; pathPoly(ctx, poly); ctx.fill();
      ctx.restore();
      if (house.kind === 'log' && mode !== 'model') logEnds(ctx, cam, f, tone, mode, U);
    }
    if (f.kind === 'roof' && mode !== 'model') {
      ctx.save(); pathPoly(ctx, poly); ctx.clip();
      ctx.strokeStyle = GA(mode === 'night' ? (house.snow ? 220 : 60) : 20, house.snow ? 0.25 : 0.4); ctx.lineWidth = lw * 0.6;
      const n = Math.round(f.len / 0.55);
      for (let i = 0; i <= n; i++) {
        const z = i / n;
        line(ctx, cam.P(lerpV(f.pts[0], f.pts[1], z)), cam.P(lerpV(f.pts[3], f.pts[2], z)));
      }
      ctx.restore();
      ctx.strokeStyle = GA(mode === 'night' ? 90 : 200, 0.5); ctx.lineWidth = lw * 0.8;
      line(ctx, cam.P(f.pts[2]), cam.P(f.pts[3]));
    }
    for (const w of f.vol.win || []) if (w.f === f.id) {
      const wp = projPoly(cam, windowPoly(f, w));
      const ys = wp.map((p) => p[1]), y0 = Math.min(...ys), y1 = Math.max(...ys);
      if (mode === 'night' && w.lit > 0) {
        const gr = ctx.createLinearGradient(0, y0, 0, y1);
        const b = 150 + 100 * w.lit;
        gr.addColorStop(0, G(b * 0.86)); gr.addColorStop(0.55, G(b)); gr.addColorStop(1, G(b * 0.92));
        ctx.fillStyle = gr; pathPoly(ctx, wp); ctx.fill();
        if (!w.door) lit.push({ wp, w, f });
        interior(ctx, cam, f, w, wp, U);
      } else if (mode === 'model') {
        ctx.fillStyle = G(34); pathPoly(ctx, wp); ctx.fill();
      } else if (mode === 'night') {
        ctx.fillStyle = G(w.boat ? 12 : 16); pathPoly(ctx, wp); ctx.fill();
        if (w.boat) boatDoor(ctx, cam, f, w, U, 34);
      } else {
        const gr = ctx.createLinearGradient(0, y0, 0, y1);
        gr.addColorStop(0, G(w.boat ? 70 : 118)); gr.addColorStop(0.5, G(w.boat ? 60 : 52)); gr.addColorStop(1, G(w.boat ? 50 : 38));
        ctx.fillStyle = gr; pathPoly(ctx, wp); ctx.fill();
        if (w.boat) boatDoor(ctx, cam, f, w, U, 40);
      }
      if (mode !== 'model') mullions(ctx, cam, f, w, mode === 'night' ? (w.lit > 0 ? 40 : 30) : 28, U);
    }
  }
  if (mode === 'night' && lit.length) glow(ctx, cam, lit, U, opt);
  return { list, lit };
}

function lerpV(a, b, t) { return [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)]; }

function cladding(ctx, cam, f, draw, dens = 1) {
  if (f.house.kind === 'log') {
    const top = Math.max(f.top(0), f.top(f.len / 2));
    for (let h = 0.24; h < top; h += 0.24 / dens) draw(cam.P(f.at(-0.05, h)), cam.P(f.at(f.len + 0.05, h)));
  } else {
    const step = 0.2 / dens;
    for (let u = step; u < f.len; u += step) draw(cam.P(f.at(u, 0)), cam.P(f.at(u, f.top(u) + 0.05)));
  }
}

function logEnds(ctx, cam, f, tone, mode, U) {
  if (f.kind !== 'wall') return;
  for (let h = 0; h < f.vol.eave - 0.05; h += 0.48) {
    for (const end of [[-0.38, 0], [f.len, f.len + 0.38]]) {
      const q = [f.at(end[0], h + 0.02), f.at(end[1], h + 0.02), f.at(end[1], h + 0.22), f.at(end[0], h + 0.22)];
      const out = add(q[0], mul(f.n, 0.12));
      const p = [...q.map((x) => cam.P(add(x, mul(f.n, 0.12))))];
      ctx.fillStyle = G(tone + (mode === 'night' ? 12 : 30)); pathPoly(ctx, p); ctx.fill();
      void out;
    }
  }
}

function interior(ctx, cam, f, w, wp, U) {
  ctx.save(); pathPoly(ctx, wp); ctx.clip();
  const r = rng(Math.round(w.u[0] * 100 + w.h[0] * 7));
  const [u0, u1] = w.u, h0 = w.h[0];
  for (let i = 0; i < 3; i++) {
    const u = lerp(u0, u1, 0.15 + r() * 0.7), hh = 0.6 + r() * 0.5, ww = 0.3 + r() * 0.8;
    const p = [f.at(u, h0), f.at(u + ww, h0), f.at(u + ww, h0 + hh), f.at(u, h0 + hh)].map((x) => cam.P(add(x, mul(f.n, -1.6))));
    ctx.fillStyle = GA(120, 0.32); pathPoly(ctx, p); ctx.fill();
  }
  const lamp = cam.P(add(f.at(lerp(u0, u1, 0.62), Math.min(w.h[1] || 2.4, 2.3) - 0.3), mul(f.n, -1.2)));
  const g = ctx.createRadialGradient(lamp[0], lamp[1], 0, lamp[0], lamp[1], U * 40);
  g.addColorStop(0, GA(255, 0.9)); g.addColorStop(1, GA(255, 0));
  ctx.fillStyle = g; pathPoly(ctx, wp); ctx.fill();
  ctx.restore();
}

function mullions(ctx, cam, f, w, tone, U) {
  ctx.strokeStyle = G(tone); ctx.lineWidth = Math.max(1, U * 1.6);
  const n = w.mull || 1;
  const [u0, u1] = w.u;
  const topAt = (u) => (w.gable ? (w.h[1] ? Math.min(w.h[1], f.top(u) - 0.35) : f.top(u) - 0.35) : w.h[1]);
  for (let i = 1; i < n; i++) { const u = lerp(u0, u1, i / n); line(ctx, cam.P(f.at(u, w.h[0])), cam.P(f.at(u, topAt(u)))); }
  ctx.lineWidth = Math.max(1, U * 2.2);
  const wp = projPoly(cam, windowPoly(f, w)); pathPoly(ctx, wp); ctx.stroke();
  if (!w.gable && !w.door && w.h[1] - w.h[0] > 1.6) line(ctx, cam.P(f.at(u0, w.h[0] + 0.5)), cam.P(f.at(u1, w.h[0] + 0.5)));
}

function boatDoor(ctx, cam, f, w, U, tone) {
  ctx.strokeStyle = G(tone); ctx.lineWidth = Math.max(1, U * 1.2);
  for (let u = w.u[0] + 0.18; u < w.u[1]; u += 0.18) line(ctx, cam.P(f.at(u, w.h[0])), cam.P(f.at(u, w.h[1])));
  ctx.lineWidth = Math.max(1, U * 2.4);
  const m = (w.u[0] + w.u[1]) / 2; line(ctx, cam.P(f.at(m, w.h[0])), cam.P(f.at(m, w.h[1])));
}

function glow(ctx, cam, lit, U, opt) {
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (const { wp, w, f } of lit) {
    const c = wp.reduce((s, p) => [s[0] + p[0] / wp.length, s[1] + p[1] / wp.length], [0, 0]);
    const span = Math.max(...wp.map((p) => p[0])) - Math.min(...wp.map((p) => p[0]));
    const g = ctx.createRadialGradient(c[0], c[1], 0, c[0], c[1], span * 0.9 + U * 30);
    g.addColorStop(0, GA(255, 0.16 * w.lit)); g.addColorStop(1, GA(255, 0));
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(c[0], c[1], span * 0.9 + U * 30, 0, Math.PI * 2); ctx.fill();
    const foot = cam.P(add(f.at((w.u[0] + w.u[1]) / 2, -0.7), mul(f.n, 2.2)));
    const rx = span * 1.1 + U * 20, ry = rx * 0.28;
    const s = ctx.createRadialGradient(foot[0], foot[1], 0, foot[0], foot[1], rx);
    s.addColorStop(0, GA(255, 0.2 * w.lit)); s.addColorStop(1, GA(255, 0));
    ctx.fillStyle = s; ctx.beginPath(); ctx.ellipse(foot[0], foot[1], rx, ry, 0, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
  void opt;
}

function strokePoly(ctx, poly, mode, U, rnd) {
  if (mode === 'sketch') {
    ctx.strokeStyle = GA(70, 0.55); ctx.lineWidth = Math.max(0.7, U * 0.9);
    for (let i = 0; i < poly.length; i++) sketchLine(ctx, poly[i], poly[(i + 1) % poly.length], U, rnd);
  } else {
    ctx.strokeStyle = G(24); ctx.lineWidth = Math.max(0.8, U * 1.3); ctx.lineJoin = 'round';
    pathPoly(ctx, poly); ctx.stroke();
  }
}

function sketchLine(ctx, a, b, U, rnd = Math.random) {
  for (let k = 0; k < 2; k++) {
    const j = () => (rnd() - 0.5) * U * 3;
    const ext = 0.04 + rnd() * 0.05;
    const ax = lerp(a[0], b[0], -ext) + j(), ay = lerp(a[1], b[1], -ext) + j();
    const bx = lerp(a[0], b[0], 1 + ext) + j(), by = lerp(a[1], b[1], 1 + ext) + j();
    const mx = (ax + bx) / 2 + j() * 1.5, my = (ay + by) / 2 + j() * 1.5;
    ctx.beginPath(); ctx.moveTo(ax, ay); ctx.quadraticCurveTo(mx, my, bx, by); ctx.stroke();
  }
}

function spruce(ctx, x, y, h, tone, rnd, opt = {}) {
  const w = h * (opt.slim || 0.32);
  ctx.fillStyle = G(tone);
  ctx.beginPath();
  ctx.moveTo(x, y - h);
  const tiers = Math.max(5, Math.round(h / 9));
  for (let i = 1; i <= tiers; i++) {
    const t = i / tiers, yy = y - h + h * t * 0.94, ww = w * Math.pow(t, 0.9) * (0.75 + rnd() * 0.45) / 2;
    ctx.lineTo(x + ww, yy); ctx.lineTo(x + ww * 0.45, yy - h * 0.02);
  }
  ctx.lineTo(x + w * 0.06, y); ctx.lineTo(x - w * 0.06, y);
  for (let i = tiers; i >= 1; i--) {
    const t = i / tiers, yy = y - h + h * t * 0.94, ww = w * Math.pow(t, 0.9) * (0.75 + rnd() * 0.45) / 2;
    ctx.lineTo(x - ww * 0.45, yy - h * 0.02); ctx.lineTo(x - ww, yy);
  }
  ctx.closePath(); ctx.fill();
  if (opt.snow) {
    ctx.fillStyle = G(opt.snow);
    for (let i = 2; i <= tiers; i++) {
      const t = i / tiers, yy = y - h + h * t * 0.94, ww = w * Math.pow(t, 0.9) * 0.42;
      ctx.beginPath(); ctx.ellipse(x - ww * 0.15, yy - h * 0.025, ww * 0.7, h * 0.012 + 0.6, -0.1, 0, Math.PI * 2); ctx.fill();
    }
  }
}

function fruitTree(ctx, x, y, h, tone, rnd, bloom) {
  ctx.lineCap = 'round';
  const tips = [];
  const branch = (x0, y0, ang, len, wdt, d) => {
    const x1 = x0 + Math.cos(ang) * len, y1 = y0 + Math.sin(ang) * len;
    ctx.strokeStyle = G(tone); ctx.lineWidth = Math.max(0.6, wdt);
    ctx.beginPath(); ctx.moveTo(x0, y0); ctx.quadraticCurveTo((x0 + x1) / 2 + (rnd() - 0.5) * len * 0.3, (y0 + y1) / 2, x1, y1); ctx.stroke();
    if (d <= 0) { tips.push([x1, y1]); return; }
    const n = 2 + (rnd() > 0.6 ? 1 : 0);
    for (let i = 0; i < n; i++) branch(x1, y1, ang + (rnd() - 0.5) * 1.3 - 0.05, len * (0.62 + rnd() * 0.18), wdt * 0.66, d - 1);
  };
  branch(x, y, -Math.PI / 2 + (rnd() - 0.5) * 0.2, h * 0.34, h * 0.045, 4);
  for (const [tx, ty] of tips) {
    const k = 3 + Math.floor(rnd() * 5);
    for (let i = 0; i < k; i++) {
      const a = rnd() * Math.PI * 2, r = rnd() * h * 0.05;
      const c = bloom ? bloom - rnd() * 40 : tone + 30 + rnd() * 30;
      ctx.fillStyle = G(c);
      ctx.beginPath(); ctx.arc(tx + Math.cos(a) * r, ty + Math.sin(a) * r * 0.8, Math.max(0.6, h * (0.009 + rnd() * 0.012)), 0, Math.PI * 2); ctx.fill();
    }
  }
}

function ridgeFn(seed, W, peaks = 4) {
  const r = rng(seed * 13 + 5), n = noise1(seed * 3 + 1);
  const P = Array.from({ length: peaks }, (_, i) => ({ c: (i + 0.2 + r() * 0.6) / peaks * 1.25 - 0.12, h: 0.45 + r() * 0.55, w: 0.18 + r() * 0.22 }));
  return (u) => {
    let m = 0.12;
    for (const p of P) m = Math.max(m, p.h * Math.pow(Math.max(0, 1 - Math.abs(u - p.c) / p.w), 1.25));
    return clamp(m + (n(u * 5, 3) - 0.5) * 0.09 + (n(u * 22, 2) - 0.5) * 0.035 + (n(u * 90, 1) - 0.5) * 0.01, 0, 1.1);
  };
}

function mountains(ctx, W, H, hy, n, opt) {
  for (const L of opt.layers) {
    const rf = ridgeFn(L.o + 3, W, L.peaks || 4);
    const pts = [];
    for (let x = -10; x <= W + 10; x += Math.max(1, W / 700)) {
      const u = x / W;
      pts.push([x, hy - H * (L.lo + (L.hi - L.lo) * rf(u))]);
    }
    const shape = () => { ctx.beginPath(); ctx.moveTo(-10, hy + 2); pts.forEach((p) => ctx.lineTo(p[0], p[1])); ctx.lineTo(W + 10, hy + 2); ctx.closePath(); };
    ctx.fillStyle = G(L.tone); shape(); ctx.fill();
    if (L.lit) {
      ctx.save(); shape(); ctx.clip();
      ctx.strokeStyle = GA(L.lit, 0.5); ctx.lineWidth = Math.max(1, W / 900);
      for (let i = 1; i < pts.length; i++) {
        const [x0, y0] = pts[i - 1], [x1, y1] = pts[i];
        if (y1 < y0) { ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x1 + W * 0.01, y1 + H * 0.05 * (L.hi - L.lo)); ctx.stroke(); }
      }
      ctx.restore();
    }
    if (L.snow) {
      ctx.save(); shape(); ctx.clip();
      const ns = noise1((L.o * 97) | 0);
      const top = Math.min(...pts.map((p) => p[1]));
      const depth = (hy - top) * (L.snowDepth || 0.5);
      ctx.beginPath();
      pts.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1] - 2) : ctx.moveTo(p[0], p[1] - 2)));
      for (let i = pts.length - 1; i >= 0; i--) {
        const [x, y] = pts[i];
        const height = 1 - (y - top) / (hy - top);
        const finger = Math.pow(ns(x / W * 9, 3), 1.6) * 0.9 + (ns(x / W * 40, 1) - 0.5) * 0.12;
        ctx.lineTo(x, y + depth * Math.pow(height, 0.7) * (0.3 + finger));
      }
      ctx.closePath();
      const g = ctx.createLinearGradient(0, top, 0, top + depth * 1.6);
      g.addColorStop(0, G(L.snow)); g.addColorStop(1, G(lerp(L.snow, L.tone, 0.55)));
      ctx.fillStyle = g; ctx.fill();
      ctx.strokeStyle = GA(L.tone, 0.3); ctx.lineWidth = Math.max(1, W / 1000) * 1.1;
      const r = rng(L.o * 7 + 2);
      for (let i = 0; i < 50; i++) {
        const x = r() * W, k = Math.floor(x / (W + 20) * pts.length), y = pts[Math.max(0, Math.min(pts.length - 1, k))][1] + r() * depth * 0.9;
        const len = depth * (0.05 + r() * 0.18);
        ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + (r() - 0.5) * len * 0.5, y + len); ctx.stroke();
      }
      ctx.restore();
    }
    L.pts = pts;
  }
}

function water(ctx, W, H, hy, y1, opt) {
  const g = ctx.createLinearGradient(0, hy, 0, y1);
  g.addColorStop(0, G(opt.far)); g.addColorStop(1, G(opt.near));
  ctx.fillStyle = g; ctx.fillRect(0, hy, W, y1 - hy);
  if (opt.reflect) {
    ctx.save(); ctx.globalAlpha = opt.reflectAlpha ?? 0.6;
    for (const L of opt.reflect) {
      ctx.fillStyle = G(L.rtone ?? L.tone);
      ctx.beginPath(); ctx.moveTo(-10, hy);
      L.pts.forEach((p) => ctx.lineTo(p[0], hy + (hy - p[1]) * 0.55)); ctx.lineTo(W + 10, hy); ctx.closePath(); ctx.fill();
    }
    ctx.restore();
  }
  const r = rng(opt.seed || 5);
  for (let i = 0; i < 260; i++) {
    const t = Math.pow(r(), 1.6), y = lerp(hy + 1, y1, t), len = W * (0.01 + r() * 0.06) * (0.3 + t);
    const x = r() * W;
    ctx.strokeStyle = GA(r() > 0.5 ? opt.ripLight : opt.ripDark, 0.35 + r() * 0.3);
    ctx.lineWidth = Math.max(0.6, (H / 700) * (0.5 + t * 1.6));
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + len, y); ctx.stroke();
  }
}

function glitter(ctx, x, hy, y1, W, H, tone, seed, widthK = 1) {
  const r = rng(seed);
  for (let i = 0; i < 140; i++) {
    const t = Math.pow(r(), 1.3), y = lerp(hy + 1, y1, t);
    const spread = W * (0.008 + t * 0.05) * widthK;
    const xx = x + (r() - 0.5) * 2 * spread, len = W * (0.004 + r() * 0.02) * (0.4 + t);
    ctx.strokeStyle = GA(tone, 0.4 + r() * 0.5); ctx.lineWidth = Math.max(0.6, H / 900 * (0.6 + t * 1.6));
    ctx.beginPath(); ctx.moveTo(xx - len / 2, y); ctx.lineTo(xx + len / 2, y); ctx.stroke();
  }
}

function terrainUnder(ctx, cam, house, W, H, opt) {
  const base = [];
  for (const f of faces(house)) if (f.kind === 'plinth') for (const p of f.pts) if (p[1] < -0.5) base.push(cam.P(p));
  const xs = base.map((p) => p[0]), ys = base.map((p) => p[1]);
  const x0 = Math.min(...xs), x1 = Math.max(...xs), yb = Math.max(...ys);
  return { x0, x1, yb, ytop: Math.min(...ys) };
}

function groundShape(ctx, W, H, prof, tone, opt = {}) {
  ctx.fillStyle = typeof tone === 'number' ? G(tone) : tone;
  ctx.beginPath(); ctx.moveTo(-10, H + 10);
  for (let x = -10; x <= W + 10; x += Math.max(2, W / 260)) ctx.lineTo(x, prof(x));
  ctx.lineTo(W + 10, H + 10); ctx.closePath(); ctx.fill();
  if (opt.texture) {
    const r = rng(opt.seed || 9);
    ctx.save(); ctx.beginPath(); ctx.moveTo(-10, H + 10);
    for (let x = -10; x <= W + 10; x += Math.max(2, W / 260)) ctx.lineTo(x, prof(x));
    ctx.lineTo(W + 10, H + 10); ctx.closePath(); ctx.clip();
    for (let i = 0; i < opt.texture; i++) {
      const x = r() * W, y0 = prof(x), y = y0 + Math.pow(r(), 1.5) * (H - y0);
      ctx.strokeStyle = GA(r() > 0.5 ? opt.light : opt.dark, 0.3 + r() * 0.4);
      ctx.lineWidth = Math.max(0.6, W / 1400) * (1 + r() * 2);
      const len = W * (0.004 + r() * 0.02);
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + len * (r() - 0.3), y - len * (0.2 + r() * 0.6)); ctx.stroke();
    }
    ctx.restore();
  }
}

function softBlur(ctx, px, fn) {
  const ok = 'filter' in ctx;
  ctx.save(); if (ok) ctx.filter = `blur(${px}px)`; fn(); ctx.restore();
}

function stars(ctx, W, hy, seed, tone) {
  const r = rng(seed);
  for (let i = 0; i < 160; i++) {
    const x = r() * W, y = Math.pow(r(), 1.4) * hy * 0.8, s = Math.max(0.5, W / 1600) * (0.4 + r() * 1.1);
    ctx.fillStyle = GA(tone, 0.3 + r() * 0.6); ctx.fillRect(x, y, s, s);
  }
}

function moonAt(ctx, x, y, R, tone) {
  const g = ctx.createRadialGradient(x, y, R * 0.9, x, y, R * 6);
  g.addColorStop(0, GA(tone, 0.22)); g.addColorStop(0.4, GA(tone, 0.06)); g.addColorStop(1, GA(tone, 0));
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, R * 6, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = G(tone); ctx.beginPath(); ctx.arc(x, y, R, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = GA(tone - 40, 0.35);
  ctx.beginPath(); ctx.arc(x - R * 0.3, y - R * 0.1, R * 0.28, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(x + R * 0.25, y + R * 0.3, R * 0.18, 0, Math.PI * 2); ctx.fill();
}

function bboxOf(cam, house) {
  let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
  for (const f of faces(house)) for (const p of f.pts) { const q = cam.P(p); x0 = Math.min(x0, q[0]); x1 = Math.max(x1, q[0]); y0 = Math.min(y0, q[1]); y1 = Math.max(y1, q[1]); }
  return { x0, x1, y0, y1 };
}

function frameCam(house, W, H, view = {}) {
  const v = house.vols[0];
  const xs = house.vols.map((q) => q.x || 0), zs = house.vols.map((q) => (q.z || 0) + q.len / 2);
  const cx = (Math.min(...xs) + Math.max(...xs)) / 2, cz = (Math.min(...zs) + Math.max(...zs)) / 2;
  const ang = (view.ang ?? -38) * RAD, eye = view.eye ?? 1.6, fov = view.fov ?? 36;
  let dist = view.dist ?? 30;
  const make = (d, sx = 0, sy = 0) => camera([cx + Math.sin(ang) * d, eye, cz - Math.cos(ang) * d], [cx, view.lookY ?? 2.2, cz], fov, W, H, sy, sx);
  let cam = make(dist);
  for (let i = 0; i < 4; i++) {
    const b = bboxOf(cam, house);
    dist *= (b.x1 - b.x0) / (W * (view.span ?? 0.46));
    cam = make(dist);
  }
  const b = bboxOf(cam, house);
  const sx = W * (view.tx ?? 0.6) - (b.x0 + b.x1) / 2;
  const sy = H * (view.ty ?? 0.74) - b.y1;
  return make(dist, sx, sy);
}

const VIEWS = {
  alvik: { ang: -40, eye: 1.2, lookY: 3, fov: 32, tx: 0.62, ty: 0.76, span: 0.5 },
  kvamskogen: { ang: -42, eye: 1.4, lookY: 2.4, fov: 34, tx: 0.6, ty: 0.78, span: 0.46 },
  oystese: { ang: -46, eye: 1.6, lookY: 2.8, fov: 34, tx: 0.58, ty: 0.76, span: 0.64 },
  fyksesund: { ang: -30, eye: 0.8, lookY: 2.6, fov: 34, tx: 0.58, ty: 0.8, span: 0.36 },
  torvikbygd: { ang: -22, eye: 1.4, lookY: 2.2, fov: 36, tx: 0.56, ty: 0.78, span: 0.62 },
  utne: { ang: -38, eye: 1.4, lookY: 2.6, fov: 34, tx: 0.6, ty: 0.76, span: 0.5 },
  studio: { ang: -30, eye: 0.8, lookY: 2.8, fov: 34, tx: 0.58, ty: 0.8, span: 0.42 },
};

function nightScene(ctx, W, H, house, opt = {}) {
  const U = W / 1000;
  const n = noise1(house.seed);
  const r = rng(house.seed * 7 + 1);
  const cam = frameCam(house, W, H, opt.view || VIEWS[house.id] || {});
  const hy = cam.horizon;
  const dusk = opt.dusk;
  const sky = ctx.createLinearGradient(0, 0, 0, hy);
  sky.addColorStop(0, G(dusk ? 52 : 12)); sky.addColorStop(0.7, G(dusk ? 96 : 30)); sky.addColorStop(1, G(dusk ? 150 : 52));
  ctx.fillStyle = sky; ctx.fillRect(0, 0, W, hy + 2);
  if (!dusk) stars(ctx, W, hy, house.seed, 210);
  const mx = W * (opt.moonX ?? 0.18), my = hy * (opt.moonY ?? 0.3);
  if (!dusk) moonAt(ctx, mx, my, W * 0.017, 236);
  const plateau = house.site === 'plateau';
  const layers = plateau
    ? [{ lo: 0.04, hi: 0.22, o: 3, peaks: 3, tone: 44, snow: 150, snowDepth: 0.9 }, { lo: 0.0, hi: 0.05, o: 9, peaks: 6, tone: 104, snow: 0 }]
    : [{ lo: 0.1, hi: 0.42, o: house.seed % 7, peaks: 4, tone: dusk ? 74 : 30, snow: dusk ? 190 : 128, snowDepth: 0.55 },
       { lo: 0.02, hi: 0.15, o: 11 + house.seed % 5, peaks: 5, tone: dusk ? 46 : 15, snow: 0, rtone: dusk ? 50 : 13 }];
  mountains(ctx, W, H, hy, n, { layers });
  const shoreY = hy + H * (opt.shore ?? 0.16);
  if (!plateau) {
    water(ctx, W, H, hy, H, { far: dusk ? 120 : 40, near: dusk ? 64 : 18, ripLight: dusk ? 150 : 60, ripDark: dusk ? 40 : 8, reflect: layers, reflectAlpha: 0.55, seed: house.seed });
    if (!dusk) glitter(ctx, mx, hy, H, W, H, 200, house.seed + 3, 0.8);
    const lights = 5 + (house.seed % 5);
    for (let i = 0; i < lights; i++) {
      const x = W * (0.08 + r() * 0.85), y = hy - 1 - r() * H * 0.01;
      ctx.fillStyle = GA(230, 0.9); ctx.fillRect(x, y, Math.max(1, U * 1.5), Math.max(1, U * 1.5));
      ctx.strokeStyle = GA(200, 0.35); ctx.lineWidth = Math.max(0.6, U);
      for (let k = 1; k < 6; k++) { const yy = hy + k * H * 0.008; ctx.beginPath(); ctx.moveTo(x - U * 2, yy); ctx.lineTo(x + U * 3, yy); ctx.stroke(); }
    }
  } else {
    const g = ctx.createLinearGradient(0, hy, 0, H);
    g.addColorStop(0, G(150)); g.addColorStop(1, G(96));
    ctx.fillStyle = g; ctx.fillRect(0, hy, W, H - hy);
  }
  const base = terrainUnder(ctx, cam, house, W, H);
  const groundTone = plateau ? 118 : dusk ? 34 : 12;
  for (let i = 0; i < 9; i++) {
    const x = W * (0.48 + r() * 0.5), y = lerp(hy, base.ytop, 0.4 + r() * 0.3);
    spruce(ctx, x, y + H * 0.02, H * (0.12 + r() * 0.14), plateau ? 22 : dusk ? 26 : 9, r, { snow: plateau ? 170 : 0 });
  }
  const knoll = (x) => {
    const inHouse = smooth(base.x0 - W * 0.22, base.x0 + W * 0.02, x) * (1 - smooth(base.x1 + W * 0.02, base.x1 + W * 0.4, x));
    const out = shoreY + (H - shoreY) * 0.18 + n(x / W * 6 + 3, 3) * H * 0.05;
    return lerp(out, base.yb - H * 0.006 + n(x / W * 9, 2) * H * 0.012, inHouse);
  };
  groundShape(ctx, W, H, knoll, groundTone, { texture: 700, seed: house.seed, light: plateau ? 180 : dusk ? 70 : 34, dark: plateau ? 80 : 4 });
  const res = drawHouse(ctx, cam, house, 'night', U, { rnd: r });
  if (!plateau && res.lit.length) {
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    for (const { wp, w } of res.lit) {
      const xs = wp.map((p) => p[0]); const x0 = Math.min(...xs), x1 = Math.max(...xs);
      for (let k = 0; k < 16; k++) {
        const y = shoreY + (k / 16) * (H - shoreY) * 0.5;
        if (y < knoll((x0 + x1) / 2) && y > hy) {
          ctx.strokeStyle = GA(180, 0.16 * w.lit * (1 - k / 16)); ctx.lineWidth = Math.max(1, U * 1.4);
          ctx.beginPath(); ctx.moveTo(x0 + (r() - 0.5) * U * 8, y); ctx.lineTo(x1 + (r() - 0.5) * U * 8, y); ctx.stroke();
        }
      }
    }
    ctx.restore();
  }
  for (let i = 0; i < 3; i++) {
    const x = base.x1 + W * (0.02 + r() * 0.1), y = knoll(x) + H * 0.01;
    spruce(ctx, x, y, H * (0.24 + r() * 0.12), plateau ? 26 : 6, r, { snow: plateau ? 180 : 0 });
  }
  softBlur(ctx, Math.max(1, U * 4), () => {
    const rr = rng(house.seed + 99);
    spruce(ctx, W * (opt.nearX ?? 0.04), H * 1.04, H * 0.95, plateau ? 24 : 3, rr, { slim: 0.28 });
    ctx.fillStyle = G(plateau ? 90 : 4);
    ctx.beginPath(); ctx.moveTo(0, H); ctx.quadraticCurveTo(W * 0.12, H * 0.86, W * 0.3, H * 0.93); ctx.quadraticCurveTo(W * 0.42, H * 0.97, W * 0.5, H); ctx.closePath(); ctx.fill();
  });
  return { cam, hy };
}

function dayScene(ctx, W, H, house, opt = {}) {
  const U = W / 1000;
  const n = noise1(house.seed + 3);
  const r = rng(house.seed * 5 + 2);
  const cam = frameCam(house, W, H, opt.view || VIEWS[house.id] || {});
  const hy = cam.horizon;
  const sky = ctx.createLinearGradient(0, 0, 0, hy);
  sky.addColorStop(0, G(198)); sky.addColorStop(1, G(238));
  ctx.fillStyle = sky; ctx.fillRect(0, 0, W, hy + 2);
  const sunX = W * 0.12, sunY = hy * 0.55;
  const sg = ctx.createRadialGradient(sunX, sunY, 0, sunX, sunY, W * 0.35);
  sg.addColorStop(0, GA(255, 0.7)); sg.addColorStop(1, GA(255, 0));
  ctx.fillStyle = sg; ctx.fillRect(0, 0, W, hy);
  const layers = [
    { lo: 0.12, hi: 0.44, o: 2 + house.seed % 7, peaks: 4, tone: 150, snow: 240, snowDepth: 0.6, lit: 190 },
    { lo: 0.03, hi: 0.15, o: 13, peaks: 5, tone: 104, snow: 0 },
  ];
  mountains(ctx, W, H, hy, n, { layers });
  const base = terrainUnder(ctx, cam, house, W, H);
  const shoreY = hy + H * (opt.shore ?? 0.08);
  water(ctx, W, H, hy, shoreY + H * 0.1, { far: 214, near: 176, ripLight: 236, ripDark: 150, reflect: layers, reflectAlpha: 0.35, seed: house.seed + 1 });
  const prof = (x) => {
    const k = smooth(base.x0 - W * 0.3, base.x0, x) * (1 - smooth(base.x1, base.x1 + W * 0.5, x));
    return lerp(shoreY + n(x / W * 5, 3) * H * 0.04, base.yb - H * 0.004, k * 0.9 + 0.1);
  };
  groundShape(ctx, W, H, prof, 150, { texture: 900, seed: house.seed + 4, light: 200, dark: 96 });
  for (let i = 0; i < 6; i++) {
    const x = W * (0.55 + r() * 0.45), y = prof(x) - H * 0.01;
    spruce(ctx, x, y, H * (0.16 + r() * 0.16), 52, r);
  }
  const orchard = house.site === 'orchard';
  for (let row = 0; row < 3; row++) for (let i = 0; i < 7; i++) {
    const x = W * (0.03 + i * 0.07 + row * 0.03 + r() * 0.02), y = prof(x) + H * (0.03 + row * 0.05);
    if (x > base.x0 - W * 0.02) continue;
    if (orchard) fruitTree(ctx, x, y, H * (0.1 + row * 0.04), 58, r, 248);
    else if (r() > 0.55) spruce(ctx, x, y, H * (0.1 + row * 0.05), 64, r);
  }
  const res = drawHouse(ctx, cam, house, 'day', U, { rnd: r, sun: [-0.8, 0.45, -0.25] });
  ctx.save();
  ctx.globalAlpha = 0.5;
  for (const f of res.list) if (f.kind === 'wall' && dot(f.n, norm([-0.8, 0.45, -0.25])) < 0) {
    const a = cam.P(f.at(0, -0.7)), b = cam.P(f.at(f.len, -0.7));
    ctx.fillStyle = G(60);
    ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.lineTo(b[0] + W * 0.06, b[1] + H * 0.015); ctx.lineTo(a[0] + W * 0.06, a[1] + H * 0.02); ctx.closePath(); ctx.fill();
  }
  ctx.restore();
  return { cam, hy };
}

function siteScene(ctx, W, H, house, opt = {}) {
  const U = W / 1000;
  const n = noise1(house.seed + 3);
  const r = rng(house.seed * 3 + 9);
  const cam = frameCam(house, W, H, opt.view || VIEWS[house.id] || {});
  const hy = cam.horizon;
  const sky = ctx.createLinearGradient(0, 0, 0, hy);
  sky.addColorStop(0, G(206)); sky.addColorStop(1, G(236));
  ctx.fillStyle = sky; ctx.fillRect(0, 0, W, hy + 2);
  const layers = [{ lo: 0.12, hi: 0.42, o: 4, peaks: 4, tone: 160, snow: 240, snowDepth: 0.6, lit: 196 }, { lo: 0.03, hi: 0.14, o: 14, peaks: 5, tone: 118, snow: 0 }];
  mountains(ctx, W, H, hy, n, { layers });
  const base = terrainUnder(ctx, cam, house, W, H);
  const shoreY = hy + H * 0.08;
  water(ctx, W, H, hy, shoreY + H * 0.1, { far: 214, near: 180, ripLight: 236, ripDark: 160, reflect: layers, reflectAlpha: 0.3, seed: house.seed + 1 });
  const prof = (x) => { const k = smooth(base.x0 - W * 0.3, base.x0, x) * (1 - smooth(base.x1, base.x1 + W * 0.5, x)); return lerp(shoreY + n(x / W * 5, 3) * H * 0.04, base.yb - H * 0.004, k * 0.9 + 0.1); };
  return { cam, hy, prof, r, U, base, shoreY };
}

function scenePerspective(mode) {
  return (ctx, W, H, house, opt = {}) => {
    if (mode === 'built') return dayScene(ctx, W, H, house, opt);
    if (mode === 'site' || mode === 'model') {
      const s = siteScene(ctx, W, H, house, opt);
      if (mode === 'model') {
        ctx.fillStyle = G(70); ctx.fillRect(0, 0, W, H);
        const g = ctx.createRadialGradient(W * 0.3, H * 0.2, 0, W * 0.3, H * 0.2, W * 0.9);
        g.addColorStop(0, GA(150, 0.8)); g.addColorStop(1, GA(20, 0));
        ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
        for (let k = 0; k < 7; k++) {
          const off = k * H * 0.035;
          ctx.fillStyle = G(196 - k * 9);
          ctx.beginPath(); ctx.moveTo(-10, H + 10);
          for (let x = -10; x <= W + 10; x += W / 120) ctx.lineTo(x, s.prof(x) + off + Math.sin(x / W * 9 + k) * H * 0.006);
          ctx.lineTo(W + 10, H + 10); ctx.closePath(); ctx.fill();
          ctx.strokeStyle = G(120 - k * 6); ctx.lineWidth = Math.max(1, s.U * 1.2);
          ctx.beginPath();
          for (let x = -10; x <= W + 10; x += W / 120) ctx.lineTo(x, s.prof(x) + off + Math.sin(x / W * 9 + k) * H * 0.006);
          ctx.stroke();
        }
        drawHouse(ctx, s.cam, house, 'model', s.U, { sun: [-0.7, 0.6, -0.4] });
        for (let i = 0; i < 5; i++) {
          const x = W * (0.6 + s.r() * 0.35), y = s.prof(x) + H * 0.02;
          ctx.fillStyle = G(160); ctx.beginPath(); ctx.moveTo(x, y - H * 0.16); ctx.lineTo(x + H * 0.03, y); ctx.lineTo(x - H * 0.03, y); ctx.closePath(); ctx.fill();
          ctx.fillStyle = G(120); ctx.beginPath(); ctx.moveTo(x, y - H * 0.16); ctx.lineTo(x + H * 0.03, y); ctx.lineTo(x, y); ctx.closePath(); ctx.fill();
        }
        return s;
      }
      groundShape(ctx, W, H, s.prof, 150, { texture: 900, seed: house.seed + 4, light: 200, dark: 96 });
      for (let i = 0; i < 6; i++) { const x = W * (0.6 + s.r() * 0.4), y = s.prof(x) - H * 0.01; spruce(ctx, x, y, H * (0.16 + s.r() * 0.16), 56, s.r); }
      const fp = house.vols[0];
      const corners = [[-fp.w / 2, 0, 0], [fp.w / 2, 0, 0], [fp.w / 2, 0, fp.len], [-fp.w / 2, 0, fp.len]].map((p) => s.cam.P([p[0], -0.6, p[2]]));
      ctx.strokeStyle = G(40); ctx.lineWidth = Math.max(0.8, s.U * 1.1);
      for (let i = 0; i < 4; i++) {
        const a = corners[i], b = corners[(i + 1) % 4];
        ctx.beginPath(); ctx.moveTo(a[0], a[1] - H * 0.01); ctx.lineTo(b[0], b[1] - H * 0.01); ctx.stroke();
      }
      for (const c of corners) {
        ctx.fillStyle = G(30); ctx.fillRect(c[0] - s.U * 1.5, c[1] - H * 0.035, s.U * 3, H * 0.035);
        ctx.fillStyle = G(240); ctx.fillRect(c[0] - s.U * 1.5, c[1] - H * 0.035, s.U * 3, H * 0.008);
      }
      for (let i = 0; i < 6; i++) { const x = W * (0.05 + s.r() * 0.35), y = s.prof(x); ctx.fillStyle = G(110); ctx.beginPath(); ctx.ellipse(x, y + H * 0.02, W * 0.03 * (0.5 + s.r()), H * 0.015, 0, 0, Math.PI * 2); ctx.fill(); }
      return s;
    }
    if (mode === 'sketch' || mode === 'lines') {
      const s = siteScene({ fillRect() {}, createLinearGradient: () => ({ addColorStop() {} }), beginPath() {}, moveTo() {}, lineTo() {}, closePath() {}, fill() {}, save() {}, restore() {}, clip() {}, stroke() {}, set fillStyle(v) {}, set strokeStyle(v) {}, set lineWidth(v) {}, set globalAlpha(v) {} }, W, H, house, opt);
      ctx.fillStyle = G(250); ctx.fillRect(0, 0, W, H);
      const rnd = rng(house.seed + (mode === 'sketch' ? 1 : 2));
      ctx.lineCap = 'round';
      if (mode === 'sketch') {
        ctx.strokeStyle = GA(110, 0.5); ctx.lineWidth = Math.max(0.7, s.U);
        for (let k = 0; k < 3; k++) { ctx.beginPath(); for (let x = 0; x <= W; x += W / 60) ctx.lineTo(x, s.prof(x) + k * H * 0.05 + (rnd() - 0.5) * s.U * 3); ctx.stroke(); }
        ctx.beginPath(); for (let x = 0; x <= W; x += W / 50) ctx.lineTo(x, s.hy - H * 0.2 * (0.5 + 0.5 * Math.sin(x / W * 4 + 1)) + (rnd() - 0.5) * s.U * 4); ctx.stroke();
        ctx.strokeStyle = GA(90, 0.6);
        for (let i = 0; i < 60; i++) { const x = rnd() * W * 0.4, y = s.prof(x) + rnd() * H * 0.2; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + s.U * 14, y - s.U * 9); ctx.stroke(); }
      } else {
        ctx.strokeStyle = G(40); ctx.lineWidth = Math.max(0.8, s.U * 1.2);
        ctx.beginPath(); for (let x = 0; x <= W; x += W / 200) ctx.lineTo(x, s.prof(x)); ctx.stroke();
        ctx.lineWidth = Math.max(0.6, s.U * 0.7); ctx.strokeStyle = G(110);
        ctx.beginPath(); ctx.moveTo(0, s.hy); ctx.lineTo(W, s.hy); ctx.stroke();
        ctx.beginPath(); for (let x = 0; x <= W; x += W / 200) ctx.lineTo(x, s.hy - H * 0.26 * (0.5 + 0.5 * Math.sin(x / W * 2.2 + 1)) * (0.6 + 0.4 * Math.sin(x / W * 9))); ctx.stroke();
        for (let k = 1; k < 7; k++) { ctx.strokeStyle = GA(110, 0.5); ctx.beginPath(); for (let x = 0; x <= W; x += W / 100) ctx.lineTo(x, s.prof(x) + k * H * 0.04 + Math.sin(x / W * 7 + k) * H * 0.008); ctx.stroke(); }
      }
      drawHouse(ctx, s.cam, house, mode, s.U, { rnd });
      return s;
    }
    return nightScene(ctx, W, H, house, opt);
  };
}

function ortho(house, W, H, opt = {}) {
  const v = house.vols[0];
  const t = Math.tan(v.pitch * RAD), rH = v.eave + (v.w / 2) * t;
  const width = opt.long ? v.len : v.w;
  const k = Math.min((W * (opt.fill ?? 0.56)) / (width + 1.2), (H * 0.56) / (rH + 1.2));
  const gx = W / 2, gy = H * (opt.groundY ?? 0.72);
  const X = (x) => gx + x * k, Y = (y) => gy - y * k;
  return { v, t, rH, k, X, Y, gx, gy };
}

function paper(ctx, W, H, tone = 248) { ctx.fillStyle = G(tone); ctx.fillRect(0, 0, W, H); }

function drawText(ctx, text, x, y, size, opt = {}) {
  ctx.font = `${opt.weight || 400} ${size}px "Spline Sans Mono", ui-monospace, monospace`;
  ctx.fillStyle = G(opt.tone ?? 40);
  ctx.textAlign = opt.align || 'left'; ctx.textBaseline = opt.base || 'alphabetic';
  ctx.fillText(text, x, y);
}

function hatch(ctx, x0, y0, x1, y1, gap, tone, width, ang = 1) {
  ctx.save(); ctx.beginPath(); ctx.rect(x0, y0, x1 - x0, y1 - y0); ctx.clip();
  ctx.strokeStyle = G(tone); ctx.lineWidth = width;
  for (let x = x0 - (y1 - y0); x < x1 + (y1 - y0); x += gap) { ctx.beginPath(); ctx.moveTo(x, y1); ctx.lineTo(x + (y1 - y0) * ang, y0); ctx.stroke(); }
  ctx.restore();
}

function terrainSection(ctx, W, H, o, house, U, opt = {}) {
  const n = noise1(house.seed + 50);
  const slope = house.site === 'fjord' ? 0.16 : house.site === 'plateau' ? 0.02 : 0.06;
  const prof = (x) => o.gy + (x - o.gx) * slope * (x < o.X(-o.v.w / 2 - 0.4) || x > o.X(o.v.w / 2 + 0.4) ? 1 : 0.4) + (n(x / W * 8) - 0.5) * H * 0.025 + o.k * 0.7;
  ctx.fillStyle = G(opt.fill ?? 236);
  ctx.beginPath(); ctx.moveTo(0, H); for (let x = 0; x <= W; x += W / 200) ctx.lineTo(x, prof(x)); ctx.lineTo(W, H); ctx.closePath(); ctx.fill();
  ctx.save(); ctx.beginPath(); ctx.moveTo(0, H); for (let x = 0; x <= W; x += W / 200) ctx.lineTo(x, prof(x)); ctx.lineTo(W, H); ctx.closePath(); ctx.clip();
  const r = rng(house.seed + 51);
  if (opt.rock) {
    ctx.strokeStyle = G(90); ctx.lineWidth = Math.max(0.6, U * 0.7);
    for (let i = 0; i < 90; i++) {
      const x = r() * W, y = prof(x) + U * 10 + r() * (H - prof(x));
      const s = U * (6 + r() * 14);
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + s, y + s * 0.2 * (r() - 0.5)); ctx.lineTo(x + s * 0.6, y + s * 0.6); ctx.closePath(); ctx.stroke();
    }
  }
  hatch(ctx, 0, o.gy - H, W, H, U * 9, 170, Math.max(0.5, U * 0.5));
  ctx.restore();
  ctx.strokeStyle = G(28); ctx.lineWidth = Math.max(1.2, U * 2.6);
  ctx.beginPath(); for (let x = 0; x <= W; x += W / 200) ctx.lineTo(x, prof(x)); ctx.stroke();
  return prof;
}

function outlineGable(ctx, o, close = true) {
  const { v, X, Y, rH } = o;
  const hw = v.w / 2;
  ctx.beginPath(); ctx.moveTo(X(-hw), Y(0)); ctx.lineTo(X(-hw), Y(v.eave)); ctx.lineTo(X(0), Y(rH)); ctx.lineTo(X(hw), Y(v.eave)); ctx.lineTo(X(hw), Y(0)); if (close) ctx.closePath();
}

function roofEdge(ctx, o, U, thick) {
  const { v, X, Y, rH, t } = o;
  const hw = v.w / 2, ov = 0.5;
  ctx.fillStyle = G(thick ? 24 : 250); ctx.strokeStyle = G(24); ctx.lineWidth = Math.max(1, U * 1.6);
  const th = thick ? 0.36 : 0.3;
  ctx.beginPath();
  ctx.moveTo(X(-hw - ov), Y(v.eave - ov * t)); ctx.lineTo(X(0), Y(rH)); ctx.lineTo(X(hw + ov), Y(v.eave - ov * t));
  ctx.lineTo(X(hw + ov), Y(v.eave - ov * t + th)); ctx.lineTo(X(0), Y(rH + th / Math.cos(Math.atan(t)))); ctx.lineTo(X(-hw - ov), Y(v.eave - ov * t + th)); ctx.closePath();
  ctx.fill(); ctx.stroke();
}

function dims(ctx, o, U, house, opt = {}) {
  const { v, X, Y, rH } = o;
  const hw = v.w / 2;
  ctx.strokeStyle = G(60); ctx.lineWidth = Math.max(0.6, U * 0.8);
  const y = Y(-0.9) + U * 40;
  line(ctx, [X(-hw), y], [X(hw), y]);
  for (const x of [-hw, hw]) { line(ctx, [X(x), y - U * 8], [X(x), y + U * 8]); line(ctx, [X(x) - U * 5, y + U * 5], [X(x) + U * 5, y - U * 5]); }
  drawText(ctx, String(Math.round(v.w * 1000)), X(0), y - U * 7, U * 13, { align: 'center', tone: 50 });
  const lx = X(hw + 1.6);
  for (const [h, label] of [[0, '±0'], [v.eave, '+' + v.eave.toFixed(2)], [rH, '+' + rH.toFixed(2)]]) {
    ctx.strokeStyle = G(60);
    line(ctx, [X(hw + 0.6), Y(h)], [lx + U * 50, Y(h)]);
    ctx.fillStyle = G(40); ctx.beginPath(); ctx.moveTo(lx, Y(h)); ctx.lineTo(lx - U * 6, Y(h) - U * 9); ctx.lineTo(lx + U * 6, Y(h) - U * 9); ctx.closePath(); ctx.fill();
    drawText(ctx, label, lx + U * 10, Y(h) - U * 4, U * 12, { tone: 50 });
  }
  const ax = X(-hw * 0.55), ay = Y(v.eave + hw * 0.45 * o.t);
  ctx.strokeStyle = G(60);
  line(ctx, [ax - U * 46, ay], [ax + U * 8, ay]);
  ctx.beginPath(); ctx.arc(ax, ay, U * 30, Math.PI, Math.PI + v.pitch * RAD, false); ctx.stroke();
  drawText(ctx, v.pitch + '°', ax - U * 62, ay - U * 10, U * 13, { tone: 40 });
  if (opt.title) {
    drawText(ctx, opt.title, X(-hw - 1.2), o.gy + (o.k * 2.4) + U * 30 > ctx.canvas.height - U * 20 ? ctx.canvas.height - U * 24 : o.gy + o.k * 2.4 + U * 30, U * 14, { tone: 30, weight: 500 });
  }
}

function elevationScene(ctx, W, H, house, opt = {}) {
  const U = W / 1000;
  paper(ctx, W, H, 248);
  const o = ortho(house, W, H, opt);
  const { v, X, Y } = o;
  const hw = v.w / 2;
  terrainSection(ctx, W, H, o, house, U, { fill: 248 });
  const tr = rng(house.seed + 70);
  for (const side of [-1, 1]) {
    const tx = X(side * (hw + 3 + tr() * 2)), ty = o.gy + o.k * 0.6, th = o.k * (5 + tr() * 4);
    ctx.strokeStyle = G(70); ctx.lineWidth = Math.max(0.7, U * 0.9);
    ctx.beginPath(); ctx.moveTo(tx, ty - th); ctx.lineTo(tx + th * 0.17, ty - th * 0.08); ctx.lineTo(tx - th * 0.17, ty - th * 0.08); ctx.closePath(); ctx.stroke();
    line(ctx, [tx, ty - th * 0.08], [tx, ty]);
    for (let k = 1; k < 6; k++) { const yy = ty - th + th * k / 6.5; line(ctx, [tx - th * 0.16 * k / 6, yy], [tx + th * 0.16 * k / 6, yy]); }
  }
  ctx.fillStyle = G(250); outlineGable(ctx, o); ctx.fill();
  ctx.save(); outlineGable(ctx, o); ctx.clip();
  ctx.strokeStyle = G(house.kind === 'log' ? 90 : 150); ctx.lineWidth = Math.max(0.5, U * (house.kind === 'log' ? 0.8 : 0.5));
  if (house.kind === 'log') for (let h = 0.24; h < o.rH; h += 0.24) line(ctx, [X(-hw), Y(h)], [X(hw), Y(h)]);
  else for (let u = -hw + 0.2; u < hw; u += 0.2) line(ctx, [X(u), Y(0)], [X(u), Y(o.rH)]);
  ctx.restore();
  ctx.fillStyle = G(80); ctx.fillRect(X(-hw + 0.15), Y(0), (v.w - 0.3) * o.k, o.k * 0.7);
  for (const w of v.win || []) if (w.f === 'front') {
    ctx.save();
    const pts = w.gable
      ? (() => { const a = []; a.push([w.u[0], w.h[0]], [w.u[1], w.h[0]]); for (let i = 0; i <= 8; i++) { const u = lerp(w.u[1], w.u[0], i / 8); const top = v.eave + (hw - Math.abs(u - hw)) * o.t - 0.35; a.push([u, w.h[1] ? Math.min(w.h[1], top) : top]); } return a; })()
      : [[w.u[0], w.h[0]], [w.u[1], w.h[0]], [w.u[1], w.h[1]], [w.u[0], w.h[1]]];
    ctx.beginPath(); pts.forEach(([u, h], i) => (i ? ctx.lineTo(X(u - hw), Y(h)) : ctx.moveTo(X(u - hw), Y(h)))); ctx.closePath();
    ctx.fillStyle = G(w.boat ? 200 : 238); ctx.fill();
    ctx.strokeStyle = G(28); ctx.lineWidth = Math.max(1, U * 1.6); ctx.stroke();
    ctx.clip();
    ctx.strokeStyle = G(170); ctx.lineWidth = Math.max(0.5, U * 0.6);
    const x0 = X(w.u[0] - hw), x1 = X(w.u[1] - hw);
    for (let x = x0; x < x1 + o.k * 3; x += o.k * 0.9) line(ctx, [x, Y(w.h[0] + 0.4)], [x - o.k * 0.5, Y(w.h[0] + 0.9)]);
    ctx.strokeStyle = G(40); ctx.lineWidth = Math.max(0.8, U * 1.1);
    const m = w.mull || (w.door ? 2 : 1);
    for (let i = 1; i < m; i++) { const x = lerp(x0, x1, i / m); line(ctx, [x, Y(w.h[0])], [x, Y(9)]); }
    if (w.boat) for (let x = x0; x < x1; x += o.k * 0.2) line(ctx, [x, Y(w.h[0])], [x, Y(w.h[1])]);
    ctx.restore();
  }
  ctx.strokeStyle = G(20); ctx.lineWidth = Math.max(1.2, U * 2.2); ctx.lineJoin = 'miter';
  outlineGable(ctx, o); ctx.stroke();
  roofEdge(ctx, o, U, false);
  if (house.kind === 'log') {
    ctx.fillStyle = G(250); ctx.strokeStyle = G(40); ctx.lineWidth = Math.max(0.6, U * 0.9);
    for (let h = 0.12; h < v.eave; h += 0.24) for (const s of [-1, 1]) { ctx.beginPath(); ctx.ellipse(X(s * (hw + 0.12)), Y(h), o.k * 0.16, o.k * 0.11, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); }
  }
  dims(ctx, o, U, house, { title: opt.title !== false ? `${house.name.toUpperCase()}   FASADE   1:100` : '' });
  return o;
}

function sectionScene(ctx, W, H, house, opt = {}) {
  const U = W / 1000;
  paper(ctx, W, H, 248);
  const o = ortho(house, W, H, opt);
  const { v, X, Y, t, rH } = o;
  const hw = v.w / 2;
  const prof = terrainSection(ctx, W, H, o, house, U, { fill: 228, rock: true });
  ctx.strokeStyle = G(120); ctx.lineWidth = Math.max(0.6, U * 0.8);
  const fw = house.kind === 'log' ? 0.24 : 0.12;
  for (const w of (v.win || []).filter((q) => q.f === 'front' && !q.gable)) ctx.strokeRect(X(w.u[0] - hw), Y(w.h[1]), (w.u[1] - w.u[0]) * o.k, (w.h[1] - w.h[0]) * o.k);
  const loft = rH > 5.2;
  if (loft) { ctx.fillStyle = G(28); ctx.fillRect(X(-hw + fw), Y(2.7), (v.w - 2 * fw) * o.k * 0.62, o.k * 0.22); }
  ctx.strokeStyle = G(110); ctx.lineWidth = Math.max(0.6, U * 0.8);
  const st = loft ? 2.7 : 0;
  if (loft) for (let i = 0; i < 12; i++) { const x = X(hw * 0.25 + i * 0.25), y = Y(i * 0.225); line(ctx, [x, y], [x + o.k * 0.25, y]); line(ctx, [x + o.k * 0.25, y], [x + o.k * 0.25, y - o.k * 0.225]); }
  void st;
  ctx.fillStyle = G(28);
  ctx.fillRect(X(-hw), Y(0.0), v.w * o.k, o.k * 0.08);
  ctx.fillRect(X(-hw), Y(-0.34), v.w * o.k, o.k * 0.06);
  for (let x = -hw + 0.2; x < hw; x += 0.6) ctx.fillRect(X(x), Y(-0.04), o.k * 0.07, o.k * 0.26);
  ctx.save(); ctx.beginPath(); ctx.rect(X(-hw), Y(-0.04), v.w * o.k, o.k * 0.26); ctx.clip();
  ctx.strokeStyle = G(130); ctx.lineWidth = Math.max(0.5, U * 0.6);
  for (let x = X(-hw); x < X(hw); x += o.k * 0.12) { ctx.beginPath(); ctx.moveTo(x, Y(-0.04)); ctx.lineTo(x + o.k * 0.06, Y(-0.3)); ctx.stroke(); }
  ctx.restore();
  for (const x of [-hw + 0.3, 0, hw - 0.3]) {
    const yb = prof(X(x));
    ctx.fillStyle = G(70); ctx.fillRect(X(x) - o.k * 0.2, Y(-0.4), o.k * 0.4, Math.max(o.k * 0.2, yb - Y(-0.4) + o.k * 0.2));
    ctx.strokeStyle = G(20); ctx.lineWidth = Math.max(0.8, U); ctx.strokeRect(X(x) - o.k * 0.2, Y(-0.4), o.k * 0.4, Math.max(o.k * 0.2, yb - Y(-0.4) + o.k * 0.2));
  }
  if (house.kind === 'log') {
    for (const s of [-1, 1]) {
      for (let h = 0.12; h < v.eave; h += 0.24) {
        ctx.fillStyle = G(26); ctx.beginPath(); ctx.ellipse(X(s * (hw - 0.12)), Y(h), o.k * 0.13, o.k * 0.12, 0, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = G(200); ctx.lineWidth = Math.max(0.4, U * 0.5); ctx.beginPath(); ctx.arc(X(s * (hw - 0.12)), Y(h), o.k * 0.06, 0, Math.PI * 2); ctx.stroke();
      }
    }
  } else {
    for (const s of [-1, 1]) {
      const xo = s < 0 ? X(-hw) : X(hw - 0.12);
      ctx.fillStyle = G(26); ctx.fillRect(xo, Y(v.eave), o.k * 0.12, v.eave * o.k);
      const xi = s < 0 ? X(-hw - 0.22) : X(hw + 0.02);
      ctx.save(); ctx.beginPath(); ctx.rect(xi, Y(v.eave), o.k * 0.2, v.eave * o.k); ctx.clip();
      ctx.strokeStyle = G(70); ctx.lineWidth = Math.max(0.5, U * 0.6);
      ctx.beginPath(); for (let y = Y(v.eave); y < Y(0); y += o.k * 0.1) { ctx.lineTo(xi, y); ctx.lineTo(xi + o.k * 0.2, y + o.k * 0.05); } ctx.stroke();
      ctx.restore();
      ctx.strokeStyle = G(28); ctx.lineWidth = Math.max(0.7, U); ctx.strokeRect(xi, Y(v.eave), o.k * 0.2, v.eave * o.k);
      const xc = s < 0 ? X(-hw - 0.26) : X(hw + 0.24);
      line(ctx, [xc, Y(0)], [xc, Y(v.eave)]);
    }
  }
  const ov = 0.5, th = 0.36;
  ctx.fillStyle = G(26);
  for (const s of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(X(s * (hw + ov)), Y(v.eave - ov * t)); ctx.lineTo(X(0), Y(rH)); ctx.lineTo(X(0), Y(rH - 0.16)); ctx.lineTo(X(s * (hw + ov)), Y(v.eave - ov * t - 0.16)); ctx.closePath(); ctx.fill();
  }
  ctx.save();
  ctx.beginPath(); ctx.moveTo(X(-hw - ov), Y(v.eave - ov * t)); ctx.lineTo(X(0), Y(rH)); ctx.lineTo(X(hw + ov), Y(v.eave - ov * t)); ctx.lineTo(X(hw + ov), Y(v.eave - ov * t + th)); ctx.lineTo(X(0), Y(rH + th)); ctx.lineTo(X(-hw - ov), Y(v.eave - ov * t + th)); ctx.closePath();
  ctx.strokeStyle = G(28); ctx.lineWidth = Math.max(0.8, U * 1.2); ctx.stroke(); ctx.clip();
  ctx.strokeStyle = G(90); ctx.lineWidth = Math.max(0.5, U * 0.6);
  for (let x = X(-hw - 1); x < X(hw + 1); x += o.k * 0.14) line(ctx, [x, Y(rH + 1)], [x + o.k * 0.14, Y(v.eave - 1)]);
  ctx.restore();
  if (house.snow) {
    ctx.fillStyle = G(250); ctx.strokeStyle = G(120); ctx.lineWidth = Math.max(0.6, U * 0.7); ctx.setLineDash([U * 4, U * 4]);
    ctx.beginPath(); ctx.moveTo(X(-hw - ov), Y(v.eave - ov * t + th)); ctx.lineTo(X(0), Y(rH + th + 0.5)); ctx.lineTo(X(hw + ov), Y(v.eave - ov * t + th)); ctx.stroke(); ctx.setLineDash([]);
  }
  dims(ctx, o, U, house, { title: opt.title !== false ? `${house.name.toUpperCase()}   SNITT A-A   1:100` : '' });
  return o;
}

function planScene(ctx, W, H, house) {
  const U = W / 1000;
  paper(ctx, W, H, 248);
  const v = house.vols[0];
  const k = Math.min((W * 0.74) / (v.len + 2), (H * 0.62) / (v.w + 2));
  const x0 = W / 2 - (v.len * k) / 2, y0 = H * 0.46 - (v.w * k) / 2;
  const X = (u) => x0 + u * k, Y = (w) => y0 + w * k;
  const wt = house.kind === 'log' ? 0.24 : 0.3;
  ctx.setLineDash([U * 6, U * 4]); ctx.strokeStyle = G(110); ctx.lineWidth = Math.max(0.6, U * 0.8);
  ctx.strokeRect(X(-2.2), Y(-0.2), 2.2 * k, (v.w + 0.4) * k); ctx.setLineDash([]);
  ctx.fillStyle = G(26);
  ctx.fillRect(X(0), Y(0), v.len * k, wt * k); ctx.fillRect(X(0), Y(v.w - wt), v.len * k, wt * k);
  ctx.fillRect(X(0), Y(0), wt * k, v.w * k); ctx.fillRect(X(v.len - wt), Y(0), wt * k, v.w * k);
  const a = v.len * 0.48, b = v.len * 0.7;
  ctx.fillRect(X(a), Y(0), 0.12 * k, v.w * k); ctx.fillRect(X(b), Y(0), 0.12 * k, v.w * k);
  ctx.fillRect(X(a), Y(v.w * 0.5), (b - a) * k, 0.1 * k);
  ctx.fillRect(X(b), Y(v.w * 0.5), (v.len - b) * k, 0.1 * k);
  ctx.fillStyle = G(248);
  const opening = (x, y, w, h) => ctx.fillRect(X(x), Y(y), w * k, h * k);
  for (const w of v.win || []) {
    if (w.gable) continue;
    if (w.f === 'front') { opening(-0.01, w.u[0], wt + 0.02, w.u[1] - w.u[0]); }
    if (w.f === 'right') { opening(w.u[0], v.w - wt - 0.01, w.u[1] - w.u[0], wt + 0.02); }
    if (w.f === 'left') { opening(v.len - w.u[1], -0.01, w.u[1] - w.u[0], wt + 0.02); }
  }
  ctx.strokeStyle = G(30); ctx.lineWidth = Math.max(0.6, U * 0.8);
  for (const w of v.win || []) {
    if (w.gable || w.door) continue;
    if (w.f === 'front') { line(ctx, [X(wt / 2), Y(w.u[0])], [X(wt / 2), Y(w.u[1])]); }
    if (w.f === 'right') { line(ctx, [X(w.u[0]), Y(v.w - wt / 2)], [X(w.u[1]), Y(v.w - wt / 2)]); }
    if (w.f === 'left') { line(ctx, [X(v.len - w.u[1]), Y(wt / 2)], [X(v.len - w.u[0]), Y(wt / 2)]); }
  }
  ctx.fillStyle = G(248); ctx.fillRect(X(a) - 1, Y(v.w * 0.62), 0.12 * k + 2, 0.9 * k); ctx.fillRect(X(b) - 1, Y(v.w * 0.2), 0.12 * k + 2, 0.9 * k);
  ctx.strokeStyle = G(60);
  ctx.beginPath(); ctx.arc(X(a), Y(v.w * 0.62), 0.9 * k, -Math.PI / 2, 0, false); ctx.stroke();
  ctx.beginPath(); ctx.arc(X(b + 0.12), Y(v.w * 0.2 + 0.9), 0.9 * k, -Math.PI / 2, -Math.PI, true); ctx.stroke();
  ctx.strokeStyle = G(120);
  for (let i = 0; i < 8; i++) line(ctx, [X(a + 0.4 + i * 0.25), Y(wt)], [X(a + 0.4 + i * 0.25), Y(wt + 0.9)]);
  ctx.strokeRect(X(a + 0.4), Y(wt), 2 * k, 0.9 * k);
  ctx.strokeStyle = G(90);
  ctx.strokeRect(X(1.2), Y(v.w * 0.35), 1.6 * k, 0.9 * k);
  for (const [dx, dy] of [[1.0, 0.3], [3.0, 0.3], [1.0, 1.4], [3.0, 1.4]]) { ctx.beginPath(); ctx.arc(X(dx + 0.2), Y(v.w * 0.35 + dy - 0.2), 0.16 * k, 0, Math.PI * 2); ctx.stroke(); }
  ctx.strokeRect(X(b + 0.6), Y(v.w * 0.62), 1.6 * k, 1.9 * k);
  ctx.strokeRect(X(a + 0.3), Y(v.w * 0.62 + 0.3), 0.7 * k, 0.5 * k);
  const lbl = (s, x, y) => drawText(ctx, s, X(x), Y(y), U * 11, { tone: 70, align: 'center' });
  lbl('STUE', a * 0.5, v.w * 0.78); lbl('KJØKKEN', a * 0.5 + 0.5, v.w * 0.2); lbl('BAD', (a + b) / 2, v.w * 0.78); lbl('SOV', (b + v.len) / 2, v.w * 0.82); lbl('SOV', (b + v.len) / 2, v.w * 0.3);
  ctx.strokeStyle = G(60); ctx.lineWidth = Math.max(0.6, U * 0.8);
  const dy = Y(v.w) + U * 40;
  line(ctx, [X(0), dy], [X(v.len), dy]);
  for (const x of [0, v.len]) { line(ctx, [X(x), dy - U * 8], [X(x), dy + U * 8]); line(ctx, [X(x) - U * 5, dy + U * 5], [X(x) + U * 5, dy - U * 5]); }
  drawText(ctx, String(Math.round(v.len * 1000)), X(v.len / 2), dy - U * 7, U * 13, { align: 'center', tone: 50 });
  const nx = W * 0.9, ny = H * 0.16;
  ctx.beginPath(); ctx.arc(nx, ny, U * 18, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = G(30); ctx.beginPath(); ctx.moveTo(nx, ny - U * 18); ctx.lineTo(nx + U * 7, ny + U * 8); ctx.lineTo(nx, ny + U * 3); ctx.closePath(); ctx.fill();
  drawText(ctx, 'N', nx, ny - U * 24, U * 12, { align: 'center', tone: 40 });
  drawText(ctx, `${house.name.toUpperCase()}   PLAN   1:100`, X(-2.2), H - U * 40, U * 14, { tone: 30, weight: 500 });
}

function contourScene(ctx, W, H) {
  const U = W / 1000;
  paper(ctx, W, H, 246);
  const n = noise1(301);
  const cx = W * 0.56, cy = H * 0.5;
  ctx.lineCap = 'round';
  for (let k = 0; k < 14; k++) {
    ctx.strokeStyle = GA(80, 0.55 - k * 0.015); ctx.lineWidth = Math.max(0.6, U * (k % 5 === 0 ? 1.6 : 0.9));
    ctx.beginPath();
    for (let i = 0; i <= 120; i++) {
      const a = (i / 120) * Math.PI * 2;
      const r = W * (0.03 + k * 0.034) * (1 + 0.35 * (n(Math.cos(a) * 1.4 + k * 0.1 + 5) - 0.5) + 0.25 * Math.sin(a * 2 + k * 0.15));
      const x = cx + Math.cos(a) * r * 1.35, y = cy + Math.sin(a) * r * 0.8;
      i ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
    }
    ctx.stroke();
  }
  ctx.strokeStyle = G(30); ctx.lineWidth = Math.max(1, U * 2.2);
  ctx.save(); ctx.translate(cx - W * 0.12, cy + H * 0.08); ctx.rotate(-0.3);
  ctx.strokeRect(-W * 0.06, -H * 0.06, W * 0.12, H * 0.2);
  hatch(ctx, -W * 0.06, -H * 0.06, W * 0.06, H * 0.14, U * 7, 120, Math.max(0.5, U * 0.6));
  ctx.restore();
  ctx.strokeStyle = G(50); ctx.lineWidth = Math.max(0.8, U * 1.2);
  ctx.beginPath(); ctx.arc(W * 0.16, H * 0.22, W * 0.04, 0, Math.PI * 2); ctx.stroke();
  for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; line(ctx, [W * 0.16 + Math.cos(a) * W * 0.05, H * 0.22 + Math.sin(a) * W * 0.05], [W * 0.16 + Math.cos(a) * W * 0.065, H * 0.22 + Math.sin(a) * W * 0.065]); }
  ctx.setLineDash([U * 6, U * 6]);
  ctx.beginPath(); ctx.moveTo(W * 0.2, H * 0.28); ctx.quadraticCurveTo(W * 0.35, H * 0.5, cx - W * 0.1, cy); ctx.stroke(); ctx.setLineDash([]);
  ctx.beginPath(); ctx.moveTo(cx - W * 0.05, cy - H * 0.1); ctx.lineTo(W * 0.92, H * 0.12); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(W * 0.92, H * 0.12); ctx.lineTo(W * 0.89, H * 0.12); ctx.moveTo(W * 0.92, H * 0.12); ctx.lineTo(W * 0.915, H * 0.16); ctx.stroke();
  drawText(ctx, 'sol kl 14', W * 0.08, H * 0.36, U * 20, { tone: 60 });
  drawText(ctx, 'utsikt', W * 0.8, H * 0.22, U * 20, { tone: 60 });
  drawText(ctx, 'fjell', cx + W * 0.08, cy + H * 0.02, U * 18, { tone: 80 });
}

function cornerScene(ctx, W, H) {
  const U = W / 1000;
  paper(ctx, W, H, 248);
  const ox = W * 0.5, oy = H * 0.74, s = W * 0.064;
  const iso = (x, y, z) => [ox + (x - z) * s * 0.866, oy - y * s + (x + z) * s * 0.5];
  const R = 0.48;
  for (let c = 0; c < 6; c++) {
    const y = c * 0.8;
    const alongX = c % 2 === 0;
    const len = 6;
    const a = alongX ? iso(-0.9, y, 0) : iso(0, y + 0.4, -0.9);
    const b = alongX ? iso(len, y, 0) : iso(0, y + 0.4, len);
    const ux = b[0] - a[0], uy = b[1] - a[1], L = Math.hypot(ux, uy), nx = -uy / L, ny = ux / L;
    ctx.fillStyle = G(242); ctx.strokeStyle = G(28); ctx.lineWidth = Math.max(1, U * 1.6);
    ctx.beginPath(); ctx.moveTo(a[0] + nx * R * s, a[1] + ny * R * s); ctx.lineTo(b[0] + nx * R * s, b[1] + ny * R * s); ctx.lineTo(b[0] - nx * R * s, b[1] - ny * R * s); ctx.lineTo(a[0] - nx * R * s, a[1] - ny * R * s); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = G(150); ctx.lineWidth = Math.max(0.5, U * 0.6);
    for (let k = 0; k < 4; k++) { const f = -0.5 + k * 0.33; line(ctx, [a[0] + nx * R * s * f + ux * 0.25, a[1] + ny * R * s * f + uy * 0.25], [b[0] + nx * R * s * f - ux * 0.05, b[1] + ny * R * s * f - uy * 0.05]); }
    ctx.fillStyle = G(226); ctx.strokeStyle = G(28); ctx.lineWidth = Math.max(1, U * 1.6);
    ctx.beginPath(); ctx.ellipse(a[0], a[1], R * s * 0.95, R * s, Math.atan2(uy, ux), 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = G(130); ctx.lineWidth = Math.max(0.5, U * 0.6);
    for (let k = 1; k < 4; k++) { ctx.beginPath(); ctx.ellipse(a[0], a[1], R * s * 0.95 * k / 4, R * s * k / 4, Math.atan2(uy, ux), 0, Math.PI * 2); ctx.stroke(); }
    ctx.strokeStyle = G(28); ctx.lineWidth = Math.max(1, U * 1.6);
    const notch = alongX ? iso(0, y + 0.2, 0) : iso(0, y + 0.6, 0);
    ctx.beginPath(); ctx.arc(notch[0], notch[1], R * s * 0.7, Math.PI * 0.15, Math.PI * 0.85); ctx.stroke();
  }
  drawText(ctx, 'LAFT, HJØRNE  1:10', W * 0.06, H * 0.12, U * 22, { tone: 40, weight: 500 });
  drawText(ctx, 'meddrag 6 mm', W * 0.06, H * 0.19, U * 20, { tone: 80 });
}

export const SCENES = {
  night: nightScene,
  dusk: (ctx, W, H, house, opt) => nightScene(ctx, W, H, house, { ...opt, dusk: true }),
  day: dayScene,
  elevation: elevationScene,
  section: sectionScene,
  plan: planScene,
  site: scenePerspective('site'),
  sketch: scenePerspective('sketch'),
  model: scenePerspective('model'),
  lines: scenePerspective('lines'),
  built: scenePerspective('built'),
  contours: contourScene,
  corner: cornerScene,
};

const INK = [17, 16, 16];
const PAPER = [243, 240, 234];

function makeLut(t, neg, tint) {
  const lut = new Uint32Array(256);
  const P = [lerp(PAPER[0], 246, tint), lerp(PAPER[1], 214, tint), lerp(PAPER[2], 204, tint)];
  for (let v = 0; v < 256; v++) {
    const D = 1 - v / 255;
    const local = clamp((t - (1 - D) * 0.4) / 0.6);
    const d = D * (1 - Math.pow(1 - local, 2.2));
    const k = 1 - neg * 0.42 * (1 - D) - neg * 0.06;
    const r = lerp(P[0], INK[0], d) * k, g = lerp(P[1], INK[1], d) * k, b = lerp(P[2], INK[2], d) * k;
    lut[v] = (255 << 24) | ((b & 255) << 16) | ((g & 255) << 8) | (r & 255);
  }
  return lut;
}

const fontsReady = () => (document.fonts ? Promise.race([document.fonts.load('400 20px "Spline Sans Mono"').then(() => document.fonts.ready), new Promise((r) => setTimeout(r, 2500))]) : Promise.resolve());

const nextTask = () => new Promise((go) => (globalThis.scheduler?.yield ? scheduler.yield().then(go) : setTimeout(go, 0)));
let turn = Promise.resolve();
function inTurn(job) {
  const run = turn.then(job);
  turn = run.catch(() => {});
  return run;
}

const dirty = new Set();
let flushing = 0;
function flush() {
  flushing = 0;
  const t0 = performance.now();
  for (const p of dirty) {
    p.paint();
    if (performance.now() - t0 > 7) break;
  }
  if (dirty.size) flushing = requestAnimationFrame(flush);
}
function queuePaint(p) {
  dirty.add(p);
  if (!flushing) flushing = requestAnimationFrame(flush);
}

export class Print {
  constructor(canvas, spec = {}) {
    this.c = canvas;
    this.spec = spec;
    this.dev = spec.dev ?? 0;
    this.neg = 0;
    this.tint = spec.tint ?? 0;
    this.w = 0;
  }
  async render() {
    await fontsReady();
    return inTurn(() => this.build());
  }
  async build() {
    await nextTask();
    const r = this.c.getBoundingClientRect();
    const dpr = Math.min(this.spec.dpr || 2, window.devicePixelRatio || 1);
    let w = Math.round(r.width * dpr), h = Math.round(r.height * dpr);
    if (!w || !h) return false;
    const cap = this.spec.cap || 2.4e6;
    if (w * h > cap) { const k = Math.sqrt(cap / (w * h)); w = Math.round(w * k); h = Math.round(h * k); }
    if (Math.abs(w - this.w) < 8 && this.grey) return true;
    const off = document.createElement('canvas'); off.width = w; off.height = h;
    const ctx = off.getContext('2d', { willReadFrequently: true });
    const house = typeof this.spec.house === 'string' ? byId(this.spec.house) : this.spec.house;
    SCENES[this.spec.scene || 'night'](ctx, w, h, house || HOUSES[0], this.spec.opt || {});
    await nextTask();
    const src = ctx.getImageData(0, 0, w, h).data;
    const grey = new Uint8Array(w * h);
    const rr = rng(77 + w);
    let t0 = performance.now();
    for (let y = 0; y < h; y++) {
      const dy = y / h - 0.5;
      for (let x = 0; x < w; x++) {
        const dx = x / w - 0.5, i = y * w + x;
        const fall = 1 - (dx * dx + dy * dy) * 0.16;
        grey[i] = clamp(src[i * 4] * fall + (rr() - 0.5) * 5, 0, 255) | 0;
      }
      if (performance.now() - t0 > 8) { await nextTask(); t0 = performance.now(); }
    }
    this.c.width = w; this.c.height = h; this.w = w;
    this.ctx = this.c.getContext('2d');
    this.img = this.ctx.createImageData(w, h);
    this.out = new Uint32Array(this.img.data.buffer);
    this.grey = grey;
    this.paint();
    return true;
  }
  set(dev, neg = this.neg, tint = this.tint) { this.dev = dev; this.neg = neg; this.tint = tint; if (this.grey) queuePaint(this); }
  paint() {
    dirty.delete(this);
    const lut = makeLut(this.dev, this.neg, this.tint);
    const g = this.grey, o = this.out;
    for (let i = 0; i < g.length; i++) o[i] = lut[g[i]];
    this.ctx.putImageData(this.img, 0, 0);
  }
}

export { camera, faces, drawHouse, frameCam, spruce, noise1, softBlur, windowPoly, projPoly, pathPoly, G, GA };

export async function still(scene, houseId, w, h, opt = {}) {
  await fontsReady();
  const off = document.createElement('canvas'); off.width = w; off.height = h;
  const ctx = off.getContext('2d', { willReadFrequently: true });
  SCENES[scene](ctx, w, h, byId(houseId), opt);
  const img = ctx.getImageData(0, 0, w, h), d = img.data;
  const lut = makeLut(1, 0, 0), out = new Uint32Array(d.buffer);
  for (let i = 0; i < out.length; i++) out[i] = lut[d[i * 4]];
  ctx.putImageData(img, 0, 0);
  return off;
}
