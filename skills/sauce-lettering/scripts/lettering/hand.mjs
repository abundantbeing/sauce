import { clamp, dice, lerp, trace } from './geometry.mjs';
import { TABLES } from './alphabet.mjs';

const H = 1000;

const FORMS = {
  A: ['point', 'point', 'point', 'flat', 'arch'],
  E: ['square', 'square', 'square', 'round'],
  G: ['bar', 'spur', 'hook'],
  I: ['plain', 'plain', 'plain', 'slab'],
  J: ['plain', 'plain', 'cap'],
  K: ['branch', 'crotch', 'high', 'kick'],
  M: ['deep', 'short', 'splay', 'arch'],
  P: ['shut', 'shut', 'open'],
  Q: ['cross', 'under', 'kick', 'flat'],
  R: ['leg', 'stem', 'swing'],
  Y: ['fork', 'fork', 'cup'],
  a: ['double', 'single'],
  e: ['flat', 'flat', 'tilt'],
  g: ['single', 'flat', 'double'],
  l: ['plain', 'plain', 'tail'],
  t: ['hook', 'hook', 'plain'],
  y: ['fork', 'cup'],
  mouth: ['mouth', 'level', 'plumb'],
  and: ['loop', 'et'],
};

export function deal(seed, spec, fixed = {}) {
  const d = dice(`${String(seed).toLowerCase().trim()}|hand`);
  const from = (key, range) => { const t = d.spread(0, 1); return fixed[key] ?? lerp(range[0], range[1], t); };
  const r = { width: [0.78, 1.3], round: [0.18, 1], open: [0, 1], waist: [0.41, 0.61], even: [0, 1], branch: [0, 1], x: [0.62, 0.81], contrast: [0, 0.12], stress: [0, 0], full: [0, 0.11], slant: [0, 0], arm: [0.74, 0.96], ...spec.hand };
  const t = {
    weight: from('weight', spec.weight), width: from('width', r.width), round: from('round', r.round), open: from('open', r.open), waist: from('waist', r.waist),
    even: from('even', r.even), branch: from('branch', r.branch), x: from('x', r.x), contrast: from('contrast', r.contrast), stress: from('stress', r.stress), full: from('full', r.full), arm: from('arm', r.arm),
  };
  t.slant = fixed.slant ?? (d.chance(0.3) ? lerp(r.slant[0], r.slant[1], 0.4 + 0.6 * d()) : 0);
  const forms = {};
  for (const [key, list] of Object.entries(FORMS)) {
    const allowed = spec.forms?.[key] || list;
    forms[key] = fixed.forms?.[key] ?? d.pick(allowed);
  }
  if (!fixed.forms?.A && t.round < 0.34 && forms.A === 'arch') forms.A = 'flat';
  if (!fixed.forms?.A && t.round > 0.6 && forms.A === 'flat') forms.A = 'arch';
  if (!fixed.forms?.R && t.weight > 0.19 && forms.R === 'swing') forms.R = 'leg';
  if (!fixed.forms?.g && (t.round < 0.5 || spec.line) && forms.g === 'double') forms.g = 'single';
  return { ...t, forms };
}

export function hand(traits, spec, hasSmall = true) {
  const w = traits.weight * H, line = Boolean(spec.line);
  const rel = (dx, dy, straight) => {
    if (line) return 1;
    const l = Math.hypot(dx, dy) || 1, s = (dy / l) ** 2;
    const rising = straight && dx * dy > 0 && Math.abs(dx) > 0.12 * l ? 1 - traits.contrast * traits.stress * 0.9 : 1;
    return (1 - traits.contrast * (1 - s)) * (1 - 0.08 * (1 - s)) * Math.max(rising, 1 - traits.contrast);
  };
  const base = {
    ...traits, H, w, line, chamfer: Boolean(spec.chamfer), fold: Boolean(spec.fold), hasSmall,
    X: traits.x * H, asc: H * lerp(1.12, 0.98, clamp((traits.arm - 0.74) / 0.22, 0, 1)), desc: traits.x * H * 0.4,
    e: line ? w / 2 : 0, tip: line && !spec.fold ? w / 2 : 0, O: spec.flat ? 0 : (line ? 0.008 : 0.014) * H,
    mouth: traits.round < 0.34 ? lerp(0.29, 0.36, traits.open) : lerp(0.16, 0.33, traits.open), spring: lerp(0.5, 0.68, traits.branch), pinch: line ? 1 : clamp(1 - (traits.weight - 0.07) * 2.6, 0.5, 1),
    dot: Math.max(w * 0.56, 38), tick: 0.17 * H + w * 0.22, lift: 0.05 * H + w * 0.1,
    pen: (dx, dy, straight) => w * rel(dx, dy, straight),
  };
  base.dotY = base.X + Math.max(w * 0.42, 60) + base.dot;
  return withMetrics(base, 1);
}

function withMetrics(base, k) {
  const m = base.line ? 1 : k, p = { ...base, w: base.w * m, density: m };
  p.pen = (dx, dy, straight) => base.pen(dx, dy, straight) * m;
  p.h = p.pen(1, 0);
  p.slice = (dx, dy) => p.pen(dx, dy, true) * Math.hypot(dx, dy) / Math.max(Math.abs(dx), 1);
  p.half = (dx, dy) => (p.line ? p.w / 2 : (p.pen(dx, dy, true) * Math.hypot(dx, dy)) / Math.max(Math.abs(dy), 1) / 2);
  p.wide = (ch) => {
    const [a, b] = TABLES(ch), W = lerp(a, b, p.even) * H * p.width * (/[a-z]/.test(ch) ? lerp(0.94, 1.06, (p.x - 0.62) / 0.2) : 1);
    const bars = /[mMwW]/.test(ch) ? 3 : 2;
    return Math.max(W + (base.w - 130) * 0.5, p.w * bars + (bars - 1) * Math.max(p.w * 0.42, 90));
  };
  p.trimRight = (path, W) => Math.min(W, Math.max(...trace(path).map((o) => o.p[0] + (Math.abs(o.d[1]) * p.w) / 2 + (p.line ? p.w * 0.2 : 0))));
  p.scaled = (n) => withMetrics(base, n);
  return p;
}
