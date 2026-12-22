import { clamp, cutPath, dot, lengthWhere, lerp, mapPath, pathLength, placeAlong, reversePath, trace } from './geometry.mjs';

const CLASSIC = { A: 0.9, B: 0.6, C: 0.84, D: 0.84, E: 0.52, F: 0.5, G: 0.88, H: 0.78, J: 0.44, K: 0.7, L: 0.5, M: 0.98, N: 0.82, O: 0.96, P: 0.58, Q: 0.96, R: 0.64, S: 0.56, T: 0.72, U: 0.76, V: 0.86, W: 1.24, X: 0.76, Y: 0.78, Z: 0.74 };
const EVEN = { A: 0.78, B: 0.68, C: 0.7, D: 0.71, E: 0.61, F: 0.59, G: 0.73, H: 0.72, J: 0.56, K: 0.73, L: 0.57, M: 0.9, N: 0.74, O: 0.74, P: 0.66, Q: 0.74, R: 0.7, S: 0.66, T: 0.66, U: 0.7, V: 0.76, W: 1.1, X: 0.74, Y: 0.74, Z: 0.66 };
const SMALL_CLASSIC = { a: 0.5, b: 0.6, c: 0.52, d: 0.6, e: 0.58, f: 0.36, g: 0.56, h: 0.53, k: 0.52, m: 0.84, n: 0.53, o: 0.64, p: 0.6, q: 0.6, r: 0.38, s: 0.44, t: 0.38, u: 0.53, v: 0.55, w: 0.84, x: 0.54, y: 0.55, z: 0.5 };
const SMALL_EVEN = { a: 0.53, b: 0.56, c: 0.5, d: 0.56, e: 0.54, f: 0.38, g: 0.56, h: 0.54, k: 0.53, m: 0.82, n: 0.54, o: 0.56, p: 0.56, q: 0.56, r: 0.38, s: 0.49, t: 0.39, u: 0.54, v: 0.54, w: 0.8, x: 0.54, y: 0.54, z: 0.48 };
const FIGURES = { 0: 0.62, 1: 0.36, 2: 0.58, 3: 0.58, 4: 0.64, 5: 0.58, 6: 0.6, 7: 0.56, 8: 0.6, 9: 0.6, '&': 0.78, '?': 0.5 };
const DENSE = { B: 0.93, E: 0.96, G: 0.97, K: 0.97, M: 0.91, N: 0.96, R: 0.95, S: 0.95, W: 0.88, X: 0.96, a: 0.9, b: 0.95, d: 0.95, e: 0.9, g: 0.9, p: 0.95, q: 0.95, k: 0.94, m: 0.88, s: 0.9, w: 0.85, x: 0.92, z: 0.93, 2: 0.95, 3: 0.92, 4: 0.94, 5: 0.94, 6: 0.93, 8: 0.9, 9: 0.93, '&': 0.9, Æ: 0.92, æ: 0.86, œ: 0.86, Œ: 0.92, ß: 0.92, ð: 0.92 };

export const TABLES = (ch) => (FIGURES[ch] ? [FIGURES[ch], FIGURES[ch]] : /[a-z]/.test(ch) ? [SMALL_CLASSIC[ch], SMALL_EVEN[ch]] : [CLASSIC[ch], EVEN[ch]]);

class Pen {
  constructor(p, x, y) { this.p = p; this.segs = []; this.at = [x, y]; }
  to(x, y) { if (Math.hypot(x - this.at[0], y - this.at[1]) > 0.5) { this.segs.push([this.at, [x, y]]); this.at = [x, y]; } return this; }
  curve(ax, ay, bx, by, x, y) { this.segs.push([this.at, [ax, ay], [bx, by], [x, y]]); this.at = [x, y]; return this; }
  turn(x, y, from, round = this.p.round) {
    const [x0, y0] = this.at, dx = x - x0, dy = y - y0, m = Math.min(Math.abs(dx), Math.abs(dy));
    if (m < 1) return this.to(x, y);
    const rx = clamp(round * lerp(m, Math.abs(dx), round), 0, Math.abs(dx)) * Math.sign(dx), ry = clamp(round * lerp(m, Math.abs(dy), round), 0, Math.abs(dy)) * Math.sign(dy);
    if (Math.abs(rx) < 4) return from === 'h' ? this.to(x, y0).to(x, y) : this.to(x0, y).to(x, y);
    const k = Math.min(0.92, 0.5523 + this.p.full);
    if (from === 'h') {
      this.to(x - rx, y0);
      this.p.chamfer ? this.to(x, y0 + ry) : this.curve(x - rx + rx * k, y0, x, y0 + ry * (1 - k), x, y0 + ry);
    } else {
      this.to(x0, y - ry);
      this.p.chamfer ? this.to(x0 + rx, y) : this.curve(x0, y - ry + ry * k, x0 + rx * (1 - k), y, x0 + rx, y);
    }
    return this.to(x, y);
  }
  ends(role, start, end, more = {}) { return { role, segs: this.segs, start, end, closed: false, ...more }; }
  loop(role, more = {}) { this.to(...this.segs[0][0]); return { role, segs: this.segs, closed: true, ...more }; }
}

const ring = (p, x0, x1, y0, y1, round = p.round) => {
  const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
  return new Pen(p, x1, cy).turn(cx, y1, 'v', round).turn(x0, cy, 'h', round).turn(cx, y0, 'v', round).turn(x1, cy, 'h', round);
};

const openAt = (segs, top, bottom) => {
  const total = pathLength(segs), quarter = total * 0.3;
  const a = top === null ? 0 : lengthWhere(segs, (q) => q[1] >= top) ?? 0;
  const tail = cutPath(segs, total - quarter, total);
  const b = bottom === null ? total : total - quarter + (lengthWhere(tail, (q) => q[1] >= bottom) ?? quarter);
  return cutPath(segs, a, b);
};

const stopAt = (segs, share, test) => {
  const total = pathLength(segs), from = total * share;
  return from + (lengthWhere(cutPath(segs, from, total), test) ?? total - from);
};

const slant = (p, xa, ya, xb, yb, more) => {
  const s = Math.sign(xa - xb);
  let a = p.w / 2, b = a;
  for (let i = 0; i < 4; i++) a = b = p.half(xb + s * b - (xa - s * a), yb - ya);
  return diag(p, xa - s * a, ya, xb + s * b, yb, 'level', 'level', more);
};

const bowl = (pen, x0, xr, y0, y1, stretch = 1.08) => {
  const half = Math.abs(y1 - y0) / 2, xs = Math.max(x0 + (xr - x0) * 0.18, xr - half * stretch);
  return pen.to(xs, y0).turn(xr, (y0 + y1) / 2, 'h').turn(xs, y1, 'v').to(x0, y1);
};

const diag = (p, x0, y0, x1, y1, start = 'level', end = 'level', more = {}) => new Pen(p, x0, y0).to(x1, y1).ends('diag', start, end, more);

const legs = (p, W, yFoot, yTip) => {
  const run = Math.abs(yTip - yFoot);
  let l = p.w / 2, r = p.w / 2;
  for (let i = 0; i < 3; i++) { l = p.half(W / 2 - l, yTip - yFoot, run); r = p.half(-(W / 2 - r), yTip - yFoot, run); }
  return [l, W - r];
};

const vertex = (p, x, drop, a, b) => {
  const sa = p.line ? 0 : p.half(a, drop), sb = p.line ? 0 : p.half(b, drop), m = Math.max(sa, sb);
  return [x - m + sa, x + m - sb];
};

const caps = {
  A(p) {
    const { H, e, h, w } = p, W = p.wide('A');
    if (p.forms.A === 'arch' || p.forms.A === 'flat') {
      const bar = clamp(p.waist * H - 0.02 * H, 0.36 * H, 0.52 * H), tuck = p.forms.A === 'flat' ? W * 0.2 : 0, foot = w / 2;
      const legsPath = p.forms.A === 'flat'
        ? new Pen(p, foot, e).to(foot + tuck, H - h / 2).to(W - foot - tuck, H - h / 2).to(W - foot, e)
        : new Pen(p, foot, e).to(foot, H * 0.52).turn(W / 2, H - h / 2 + p.O, 'v', Math.max(0.5, p.round)).turn(W - foot, H * 0.52, 'h', Math.max(0.5, p.round)).to(W - foot, e);
      const inset = tuck * ((bar - e) / (H - e));
      return [W, [legsPath.ends('arch', 'level', 'level'), new Pen(p, foot + inset, bar).to(W - foot - inset, bar).ends('bar', 'join', 'join')]];
    }
    const [xl, xr] = legs(p, W, e, H - e), tip = H - e, bar = clamp((p.waist - 0.2) * H, 0.2 * H, 0.36 * H);
    const on = (x) => lerp(x, W / 2, (bar - e) / (tip - e));
    const sides = p.line ? [new Pen(p, xl, e).to(W / 2, H - p.tip).to(xr, e).ends('arch', 'level', 'level')] : [diag(p, xl, e, ...[vertex(p, W / 2, tip, W / 2, -W / 2)[0], tip]), diag(p, xr, e, vertex(p, W / 2, tip, W / 2, -W / 2)[1], tip)];
    return [W, [...sides, new Pen(p, on(xl), bar).to(on(xr), bar).ends('bar', 'join', 'join')]];
  },
  B(p) {
    const { H, w, h } = p, W = p.wide('B'), L = w / 2, y = p.waist * H + 0.015 * H, top = W - w / 2 - W * lerp(0.03, 0.1, p.waist > 0.5 ? 1 : 0.2), low = W - w / 2;
    const body = new Pen(p, L, y);
    bowl(body, L, top, y, H - h / 2).to(L, h / 2);
    bowl(body, L, low, h / 2, y);
    if (p.fold) return [W, [stem(p, L, p.e, H - p.e), bowl(new Pen(p, L, H - h / 2), L, top, H - h / 2, y).ends('bowl', 'join', 'join'), bowl(new Pen(p, L, y), L, low, y, h / 2).ends('bowl', 'join', 'join')]];
    return [W, [body.ends('body', 'join', 'join')]];
  },
  C(p) {
    const { H, w, h, O } = p, W = p.wide('C'), gap = p.mouth * H;
    const path = openAt(ring(p, w / 2, W - w / 2, h / 2 - O, H - h / 2 + O).segs, H / 2 + gap, H / 2 - gap);
    return [p.trimRight(path, W), [{ role: 'bowl', segs: path, start: 'mouth', end: 'mouth', closed: false }]];
  },
  D(p) {
    const { H, w, h } = p, W = p.wide('D'), L = w / 2, pen = new Pen(p, L, H / 2).to(L, h / 2);
    if (p.fold) return [W, [stem(p, L, p.e, H - p.e), bowl(new Pen(p, L, H - h / 2), L, W - w / 2, H - h / 2, h / 2).ends('bowl', 'join', 'join')]];
    bowl(pen, L, W - w / 2, h / 2, H - h / 2, 1.12);
    return [W, [pen.loop('body')]];
  },
  E(p) {
    const { H, w, h, e } = p, W = p.wide('E'), L = w / 2, y = p.waist * H + 0.02 * H, reach = W * p.arm;
    if (p.forms.E === 'round') {
      const RW = W * 1.08, path = openAt(ring(p, L, RW * 1.1, h / 2 - p.O, H - h / 2 + p.O).segs, H * 0.8, H * 0.2);
      const cutX = RW - e;
      const a = lengthWhere(path, (q) => q[0] <= cutX) ?? 0, total = pathLength(path);
      const segs = cutPath(path, a, total - a);
      return [RW, [{ role: 'bowl', segs, start: 'mouth', end: 'mouth', closed: false }, new Pen(p, L, y).to(RW * 0.86 - e, y).ends('bar', 'join', 'plumb')]];
    }
    return [W, [new Pen(p, W - e, H - h / 2).to(L, H - h / 2).to(L, h / 2).to(W - e, h / 2).ends('body', 'plumb', 'plumb'), new Pen(p, L, y).to(reach - e, y).ends('bar', 'join', 'plumb')]];
  },
  F(p) {
    const { H, w, h, e } = p, W = p.wide('F'), L = w / 2, y = p.waist * H - 0.03 * H;
    return [W, [new Pen(p, W - e, H - h / 2).to(L, H - h / 2).to(L, e).ends('body', 'plumb', 'level'), new Pen(p, L, y).to(W * p.arm - e, y).ends('bar', 'join', 'plumb')]];
  },
  G(p) {
    const { H, w, h, O } = p, W = p.wide('G'), gap = p.mouth * H, R = W - w / 2, y = clamp(p.waist * H - h * 0.2, 0.4 * H, 0.5 * H), inner = W * lerp(0.5, 0.62, p.open);
    const loop = openAt(ring(p, w / 2, R, h / 2 - O, H - h / 2 + O).segs, H / 2 + gap, null);
    const keep = cutPath(loop, 0, lengthWhere(loop, (q, d) => q[0] >= W / 2 - 0.5 && d[0] > 0.7 && q[1] < H / 2) ?? pathLength(loop));
    const pen = new Pen(p, ...keep.at(-1).at(-1));
    if (p.forms.G === 'spur') {
      pen.turn(R, Math.min(y, H * 0.36), 'h').to(R, y);
      return [W, [{ role: 'bowl', segs: [...keep, ...pen.segs], start: 'mouth', end: 'join', closed: false }, new Pen(p, inner, y).to(R, y).to(R, p.e).ends('spur', 'plumb', 'level')]];
    }
    if (p.forms.G === 'hook') {
      const path = openAt(ring(p, w / 2, R, h / 2 - O, H - h / 2 + O).segs, H / 2 + gap, null);
      const stop = stopAt(path, 0.62, (q, d) => d[1] > 0.5 && q[1] >= y);
      return [W, [{ role: 'bowl', segs: cutPath(path, 0, stop), start: 'mouth', end: 'level', closed: false }, new Pen(p, inner, y).to(W * 1.02 - p.e, y).ends('bar', 'plumb', 'plumb')]];
    }
    pen.turn(R, Math.min(y - h * 0.3, H * 0.34), 'h').to(R, y).to(inner, y);
    return [W, [{ role: 'bowl', segs: [...keep, ...pen.segs], start: 'mouth', end: 'plumb', closed: false }]];
  },
  H(p) {
    const { H, w, e } = p, W = p.wide('H'), y = p.waist * H + 0.01 * H;
    return [W, [stem(p, w / 2, e, H - e), stem(p, W - w / 2, e, H - e), new Pen(p, w / 2, y).to(W - w / 2, y).ends('bar', 'join', 'join')]];
  },
  I(p) {
    const { H, w, h, e } = p;
    if (p.forms.I !== 'slab') return [w, [stem(p, w / 2, e, H - e)]];
    const W = Math.max(w * 2.3, 0.34 * H * p.width);
    return [W, [stem(p, W / 2, h / 2, H - h / 2, 'join', 'join'), new Pen(p, e, H - h / 2).to(W - e, H - h / 2).ends('bar', 'plumb', 'plumb'), new Pen(p, e, h / 2).to(W - e, h / 2).ends('bar', 'plumb', 'plumb')]];
  },
  J(p) {
    const { H, w, h, e, O } = p, W = p.wide('J'), R = W - w / 2, r = Math.min(W - w, H * 0.34), foot = h / 2 - O;
    const cx = Math.max(w / 2 + (R - w / 2) * 0.46, R - r), up = lerp(0.24, 0.16, p.open) * H + foot;
    const pen = new Pen(p, R, H - e).to(R, foot + r).turn(cx, foot, 'v').turn(w / 2, foot + r, 'h');
    const total = pathLength(pen.segs), back = lengthWhere(pen.segs, (q) => q[0] <= cx - 1 && q[1] >= up) ?? total;
    const hook = { role: 'hook', segs: cutPath(pen.segs, 0, back), start: 'level', end: 'mouth', closed: false };
    if (p.forms.J !== 'cap') return [W, [hook]];
    const inset = p.line ? 0 : h / 2;
    hook.segs = cutPath(pen.segs, inset, back); hook.start = 'join';
    return [W, [hook, new Pen(p, R - W * 0.5, H - h / 2).to(R, H - h / 2).ends('bar', 'plumb', p.line ? 'join' : 'corner')]];
  },
  K(p) {
    const { H, w, e } = p, W = p.wide('K'), L = w / 2, y = clamp(p.waist - 0.12, 0.3, 0.42) * H;
    const arm = W * 0.97 - p.half(W * 0.8, H * 0.6), foot = W - p.half(W * 0.55, H * 0.55);
    const strokes = [stem(p, L, e, H - e)];
    if (p.forms.K === 'crotch') {
      const c = clamp(p.waist, 0.44, 0.54) * H, x = w * 0.62;
      strokes.push(diag(p, arm, H - e, x, c, 'level', 'join'), diag(p, x, c, foot, e, 'join', 'level'));
      if (p.line) strokes.splice(1, 2, new Pen(p, arm, H - e).to(L + (p.e - p.tip), c).to(foot, e).ends('arch', 'level', 'level', { touch: true }));
      return [W, strokes];
    }
    strokes.push(diag(p, arm, H - e, L, y, 'level', 'join'));
    const t = p.forms.K === 'high' ? 0.46 : 0.32, bx = lerp(L, arm, t), by = lerp(y, H - e, t);
    if (p.forms.K === 'kick') strokes.push(new Pen(p, bx, by).curve(lerp(bx, foot, 0.5), by, foot, by * 0.62, foot, e).ends('diag', 'join', 'level'));
    else strokes.push(diag(p, bx, by, foot, e, 'join', 'level'));
    return [W, strokes];
  },
  L(p) {
    const { H, w, h, e } = p, W = p.wide('L');
    return [W, [new Pen(p, w / 2, H - e).to(w / 2, h / 2).to(W - e, h / 2).ends('body', 'level', 'plumb')]];
  },
  M(p) {
    const { H, w, h, e } = p, W = p.wide('M'), dip = p.forms.M === 'short' ? lerp(0.24, 0.34, p.open) * H : e;
    if (p.forms.M === 'arch') {
      const c = W / 2, r = Math.max(0.5, p.round), y = H * 0.56;
      return [W, [new Pen(p, w / 2, e).to(w / 2, y).turn((w / 2 + c) / 2, H - h / 2 + p.O, 'v', r).turn(c, y, 'h', r).to(c, e).ends('arch', 'level', 'level'), new Pen(p, c, y).turn((W - w / 2 + c) / 2, H - h / 2 + p.O, 'v', r).turn(W - w / 2, y, 'h', r).to(W - w / 2, e).ends('arch', 'join', 'level')]];
    }
    const lean = p.forms.M === 'splay' ? W * 0.085 : 0, foot = p.forms.M === 'splay' ? p.half(lean, H) : w / 2, top = lean + (lean ? p.half(lean, H) : w / 2);
    if (p.line) return [W, [new Pen(p, foot, e).to(top, H - p.tip).to(W / 2, dip - (e - p.tip)).to(W - top, H - p.tip).to(W - foot, e).ends('arch', 'level', 'level')]];
    const reach = p.half(W / 2, H - dip) - (lean ? 0 : 0), start = lean + reach;
    const [va, vb] = vertex(p, W / 2, H - dip, -W / 2, W / 2), other = lean + p.half(-W / 2, H - dip);
    return [W, [diag(p, foot, e, top, H - e, 'level', 'level', lean ? {} : { role: 'stem' }), diag(p, other, H - e, va, dip), diag(p, W - start, H - e, vb, dip), diag(p, W - foot, e, W - top, H - e, 'level', 'level', lean ? {} : { role: 'stem' })]];
  },
  N(p) {
    const { H, w, e } = p, W = p.wide('N');
    if (p.line) return [W, [new Pen(p, w / 2, e).to(w / 2, H - p.tip).to(W - w / 2, p.tip).to(W - w / 2, H - e).ends('arch', 'level', 'level')]];
    const x = p.half(W - w, -H);
    return [W, [stem(p, w / 2, e, H - e), diag(p, x, H - e, W - x, e), stem(p, W - w / 2, e, H - e)]];
  },
  O(p) {
    const { H, w, h, O } = p, W = p.wide('O');
    return [W, [ring(p, w / 2, W - w / 2, h / 2 - O, H - h / 2 + O).loop('bowl')]];
  },
  P(p) {
    const { H, w, h, e } = p, W = p.wide('P'), L = w / 2, y = p.waist * H - 0.05 * H, pen = new Pen(p, L, e).to(L, H - h / 2);
    bowl(pen, L, W - w / 2, H - h / 2, y);
    if (p.fold) return [W, [stem(p, L, e, H - e), bowl(new Pen(p, L, H - h / 2), L, W - w / 2, H - h / 2, y).ends('bowl', 'join', 'join')]];
    if (p.forms.P === 'open' && !p.line) { const total = pathLength(pen.segs); return [W, [{ role: 'body', segs: cutPath(pen.segs, 0, total - w * 0.5 - W * 0.12), start: 'level', end: 'plumb', closed: false }]]; }
    return [W, [pen.ends('body', 'level', 'join')]];
  },
  Q(p) {
    const { H, h, O } = p, [W, [o]] = caps.O(p), low = h / 2 - O;
    const near = placeAlong(o.segs, [stopAt(o.segs, 0.7, (q) => q[0] >= W * 0.7)])[0]?.p || [W * 0.7, H * 0.1];
    const tail = {
      cross: () => diag(p, W * 0.56, H * 0.3, W * 1.05 - p.half(W * 0.4, H * 0.36), -H * 0.09, 'square', 'level'),
      under: () => new Pen(p, W / 2, low).curve(W * 0.56, -H * 0.12, W * 0.72, -H * 0.16, W * 1.02, -H * 0.13).ends('tail', 'join', 'plumb'),
      kick: () => diag(p, ...near, W * 1.06 - p.half(W * 0.3, H * 0.2), -H * 0.07, 'join', 'level'),
      flat: () => new Pen(p, W / 2, low).to(W * 1.02 - p.e, low).ends('bar', 'join', 'plumb'),
    }[p.forms.Q]();
    return [W, [o, tail]];
  },
  R(p) {
    const { H, w, h, e } = p, W = p.wide('R'), L = w / 2, y = p.waist * H - 0.02 * H, edge = p.forms.R === 'swing' ? W - w / 2 : W * 0.96 - w / 2, pen = new Pen(p, L, e).to(L, H - h / 2);
    bowl(pen, L, edge, H - h / 2, y);
    const foot = W * 1.01 - p.half(W * 0.4, y), from = p.forms.R === 'stem' ? w * 1.0 : lerp(L, edge, 0.48);
    const leg = p.forms.R === 'swing'
      ? new Pen(p, lerp(L, edge, 0.4), y).turn(W - w / 2 - W * 0.01, y * 0.5, 'h', Math.max(0.55, p.round)).to(W - w / 2 - W * 0.01, e).ends('leg', 'join', 'level')
      : diag(p, from, y, foot, e, 'join', 'level', { role: 'leg' });
    if (p.fold) return [W, [stem(p, L, e, H - e), bowl(new Pen(p, L, H - h / 2), L, edge, H - h / 2, y).ends('bowl', 'join', 'join'), leg]];
    return [W, [pen.ends('body', 'level', 'join'), leg]];
  },
  S(p) { return ess(p, p.wide('S'), p.H, p.w); },
  T(p) {
    const { H, w, h, e } = p, W = p.wide('T');
    return [W, [new Pen(p, e, H - h / 2).to(W - e, H - h / 2).ends('bar', 'plumb', 'plumb'), stem(p, W / 2, e, H - h / 2, 'level', 'join')]];
  },
  U(p) {
    const { H, w, h, e, O } = p, W = p.wide('U'), r = Math.min(W * 0.62, H * 0.5);
    return [W, [new Pen(p, w / 2, H - e).to(w / 2, r).turn(W / 2, h / 2 - O, 'v').turn(W - w / 2, r, 'h').to(W - w / 2, H - e).ends('arch', 'level', 'level')]];
  },
  V(p) {
    const { H, e } = p, W = p.wide('V'), [xl, xr] = legs(p, W, H - e, e);
    if (p.line) return [W, [new Pen(p, xl, H - e).to(W / 2, p.tip).to(xr, H - e).ends('arch', 'level', 'level')]];
    const [va, vb] = vertex(p, W / 2, H, -W / 2, W / 2);
    return [W, [diag(p, xl, H - e, va, e), diag(p, xr, H - e, vb, e)]];
  },
  W(p) {
    const { H, w, h, e } = p, W = p.wide('W'), peak = p.forms.M === 'short' ? H * 0.72 : H - e;
    if (p.forms.M === 'arch') {
      const c = W / 2, r = Math.max(0.5, p.round), y = H * 0.44, foot = h / 2 - p.O;
      return [W, [new Pen(p, w / 2, H - e).to(w / 2, y).turn((w / 2 + c) / 2, foot, 'v', r).turn(c, y, 'h', r).to(c, H - e).ends('arch', 'level', 'level'), new Pen(p, c, y).turn((W - w / 2 + c) / 2, foot, 'v', r).turn(W - w / 2, y, 'h', r).to(W - w / 2, H - e).ends('arch', 'join', 'level')]];
    }
    const x = p.half(W * 0.25, H), low = W * 0.27 + x * 0.2;
    if (p.line) return [W, [new Pen(p, x, H - e).to(low, p.tip).to(W / 2, peak + (e - p.tip)).to(W - low, p.tip).to(W - x, H - e).ends('arch', 'level', 'level')]];
    return [W, zigzag(p, [x, low, W / 2, W - low, W - x], [H - e, e, peak, e, H - e])];
  },
  X(p) {
    const { H, e } = p, W = p.wide('X'), a = p.half(W * 0.8, H), n = W * 0.035;
    return [W, [diag(p, n + a, H - e, W - a, e, 'level', 'level', { over: true }), diag(p, W - n - a, H - e, a, e)]];
  },
  Y(p) {
    const { H, w, h, e } = p, W = p.wide('Y'), y = clamp(p.waist - 0.08, 0.34, 0.46) * H, a = p.half(W * 0.5, H - y);
    if (p.forms.Y === 'cup') return [W * 0.94, [new Pen(p, w / 2, H - e).to(w / 2, H * 0.72).turn(W * 0.47, y, 'v').turn(W * 0.94 - w / 2, H * 0.72, 'h').to(W * 0.94 - w / 2, H - e).ends('arch', 'level', 'level'), stem(p, W * 0.47, e, y, 'level', 'join')]];
    if (p.line) return [W, [new Pen(p, a, H - e).to(W / 2, y).to(W - a, H - e).ends('arch', 'level', 'level'), stem(p, W / 2, e, y, 'level', 'join')]];
    return [W, [diag(p, a, H - e, W / 2, y, 'level', 'square'), diag(p, W - a, H - e, W / 2, y, 'level', 'square'), stem(p, W / 2, e, y + w * 0.3, 'level', 'join')]];
  },
  Z(p) { return zed(p, p.wide('Z'), p.H); },
};

const stem = (p, x, y0, y1, start = 'level', end = 'level') => new Pen(p, x, y0).to(x, y1).ends('stem', start, end);

function zed(p, W, H) {
  const { h, e } = p;
  if (p.line) return [W, [new Pen(p, e, H - h / 2).to(W - e, H - h / 2).to(e, h / 2).to(W - e, h / 2).ends('body', 'plumb', 'plumb')]];
  return [W, [new Pen(p, W * 0.03, H - h / 2).to(W, H - h / 2).ends('bar', 'plumb', 'plumb'), slant(p, W, H, 0, 0, { firm: true }), new Pen(p, 0, h / 2).to(W, h / 2).ends('bar', 'plumb', 'plumb')]];
}

function ess(p, W, T, w) {
  const { h, O } = p, y = lerp(0.5, p.waist, 0.4) * T + 0.012 * T, top = T - h / 2 + O, foot = h / 2 - O;
  const L = w / 2, R = W - w / 2, tuck = W * 0.035, cx = W / 2, up = (top + y) / 2 + h * 0.02, low = (foot + y) / 2 - h * 0.02;
  const k = lerp(0.86, 0.6, p.round) + p.full;
  const upper = new Pen(p, R - tuck, up).turn(cx, top, 'v').turn(L + tuck, up, 'h');
  const lower = new Pen(p, R, low).turn(cx, foot, 'v').turn(L, low, 'h');
  const reach = lerp(0.62, 0.3, p.open), sag = (up - low);
  const start = lengthWhere(upper.segs, (q) => q[1] >= up + (top - up) * (1 - reach)) ?? 0;
  const total = pathLength(lower.segs), end = lengthWhere(lower.segs, (q, d) => d[1] > 0.02 && q[0] < cx && q[1] >= low - (low - foot) * (1 - reach)) ?? total;
  const spine = p.round < 0.34
    ? new Pen(p, L + tuck, up).turn(cx, y, 'v').turn(R, low, 'h').segs
    : [[[L + tuck, up], [L + tuck, up - sag * k], [R, low + sag * k], [R, low]]];
  const segs = [...cutPath(upper.segs, start, pathLength(upper.segs)), ...spine, ...cutPath(lower.segs, 0, end)];
  return [W, [{ role: 'spine', segs, start: 'mouth', end: 'mouth', closed: false }]];
}

const shoulder = (p, x0, x1, T, foot, joinY) => {
  const top = T - p.h / 2 + p.O, cx = lerp(x0, x1, 0.54), pen = new Pen(p, x0, joinY), rise = top - joinY;
  if (p.round < 0.3) pen.to(x0, joinY).to(x0, top - rise * 0.3).turn(cx, top, 'v');
  else pen.curve(x0 + (cx - x0) * lerp(0.02, 0.3, p.branch), joinY + rise * 0.66, x0 + (cx - x0) * 0.46, top, cx, top);
  return pen.turn(x1, Math.max(foot, top - (x1 - cx) * 1.5), 'h').to(x1, foot);
};

const thin = (p, start, end) => ({ taper: [start ? p.pinch : 1, end ? p.pinch : 1] });

const small = {
  a(p) {
    const { X, w, h, e, O } = p, W = p.wide('a'), R = W - w / 2;
    if (p.forms.a === 'single') {
      const [OW, [o]] = roundWith(p, W * 1.06, 'right');
      return [OW, [stem(p, OW - w / 2, e, X - e), o]];
    }
    const top = X - h / 2 + O, cx = W * 0.47, y = X * lerp(0.56, 0.62, p.waist), L = w / 2;
    const arc = new Pen(p, w * 0.42 + W * 0.02, X * 0.72).turn(cx, top, 'v').turn(R, X * 0.6, 'h').to(R, e);
    const reach = lengthWhere(arc.segs, (q) => q[1] >= lerp(0.74, 0.82, p.open) * X) ?? 0;
    const belly = new Pen(p, R, y - h * 0.1);
    const lx = W * 0.44;
    belly.to(lx, y - h * 0.1).turn(L, (y + h / 2 - O) / 2 - h * 0.05, 'h').turn(lx, h / 2 - O, 'v');
    if (p.round < 0.3) belly.to(R, h / 2 - O);
    else belly.curve(lerp(lx, R, 0.42), h / 2 - O, R - w * 0.1, X * 0.12, R, X * 0.36);
    return [W, [{ role: 'arch', segs: cutPath(arc.segs, reach, pathLength(arc.segs)), start: 'mouth', end: 'level', closed: false }, belly.ends('bowl', 'join', 'join', thin(p, false, true))]];
  },
  b(p) { const [W, [o]] = roundWith(p, p.wide('b'), 'left'); return [W, [stem(p, p.w / 2, p.e, p.asc - p.e), o]]; },
  c(p) {
    const { X, w, h, O } = p, W = p.wide('c'), gap = p.mouth * X * 0.94;
    const path = openAt(ring(p, w / 2, W - w / 2, h / 2 - O, X - h / 2 + O).segs, X / 2 + gap, X / 2 - gap);
    return [p.trimRight(path, W), [{ role: 'bowl', segs: path, start: 'mouth', end: 'mouth', closed: false }]];
  },
  d(p) { const [W, [o]] = roundWith(p, p.wide('d'), 'right'); return [W, [stem(p, W - p.w / 2, p.e, p.asc - p.e), o]]; },
  e(p) {
    const { X, w, h, O } = p, W = p.wide('e'), R = W - w / 2, L = w / 2, y = clamp(p.waist, 0.48, 0.56) * X, tilt = p.forms.e === 'tilt' ? X * 0.09 : 0, cx = W / 2, top = X - h / 2 + O, foot = h / 2 - O;
    const pen = new Pen(p, L + (tilt ? W * 0.02 : 0), y - tilt).to(R, y + tilt * 0.6);
    pen.turn(cx, top, 'v').turn(L, X / 2, 'h').turn(cx, foot, 'v').turn(R, X * 0.42, 'h');
    const total = pathLength(pen.segs), tail = cutPath(pen.segs, total * 0.72, total), reach = lerp(0.24, 0.16, p.open) * X;
    const stop = total * 0.72 + (lengthWhere(tail, (q, d) => q[0] > cx && d[1] > 0.05 && q[1] >= reach) ?? total * 0.28);
    return [W, [{ role: 'eye', segs: cutPath(pen.segs, 0, stop), start: 'join', end: 'mouth', closed: false }]];
  },
  f(p) {
    const { X, w, h, e, O } = p, W = p.wide('f'), x = W * 0.42, top = p.asc - h / 2 + O * 0.6, bar = X - h / 2;
    return [W, [new Pen(p, x, e).to(x, top - (W - x) * 0.9).turn(W * 0.92 - (p.line ? w / 2 : 0), top, 'v').to(W - e, top).ends('hook', 'level', 'plumb'), new Pen(p, e, bar).to(W * 0.94 - e, bar).ends('bar', 'plumb', 'plumb', { through: true })]];
  },
  g(p) {
    const { X, w, h, e, O } = p, low = -p.desc + h / 2 - O * 0.4;
    if (p.forms.g === 'double') {
      const W = p.wide('g') * 1.02, floor = X * 0.36, bw = W * 0.86, cx = bw / 2;
      const upper = ring(p, w / 2, bw - w / 2, floor, X - h / 2 + O).loop('bowl');
      const link = new Pen(p, bw * 0.26, floor + X * 0.03).curve(bw * 0.02, floor - X * 0.1, bw * 0.06, X * 0.02, bw * 0.38, X * 0.02).to(W * 0.62, X * 0.02);
      link.turn(W - w / 2, (X * 0.02 + low) / 2, 'h', Math.max(p.round, 0.7)).turn(W * 0.5, low, 'v', Math.max(p.round, 0.7)).turn(w / 2, (X * 0.02 + low) / 2, 'h', Math.max(p.round, 0.7));
      link.curve(w / 2, X * -0.03, bw * 0.2, X * 0.02, bw * 0.38, X * 0.02);
      return [W, [upper, link.ends('tail', 'join', 'join'), new Pen(p, bw * 0.78, X * 0.86).to(W + w * 0.1 - e, X - h / 2 + O).ends('ear', 'join', 'plumb')]];
    }
    const [W, [o]] = roundWith(p, p.wide('g'), 'right'), R = W - w / 2, cx = W * 0.5;
    const pen = new Pen(p, R, X - e).to(R, low + (R - cx) * 0.9).turn(cx, low, 'v');
    if (p.forms.g === 'flat') pen.to(W * 0.1 + e, low);
    else {
      pen.turn(w / 2, low + (cx - w / 2) * 0.9, 'h');
      const total = pathLength(pen.segs), stop = lengthWhere(pen.segs, (q) => q[0] < cx - 2 && q[1] >= low + X * 0.1) ?? total;
      pen.segs = cutPath(pen.segs, 0, stop);
    }
    return [W, [pen.ends('hook', 'level', p.forms.g === 'flat' ? 'plumb' : 'mouth'), o]];
  },
  h(p) { const { X, w, e } = p, W = p.wide('h'); return [W, [stem(p, w / 2, e, p.asc - e), shoulder(p, w / 2, W - w / 2, X, e, X * p.spring).ends('arch', 'join', 'level', thin(p, true, false))]]; },
  i(p) { return [p.w, [stem(p, p.w / 2, p.e, p.X - p.e), point(p, p.w / 2, p.dotY)]]; },
  j(p) {
    const { X, w, h, e } = p, W = w * 1.1 + X * 0.2, R = W - w / 2, low = -p.desc + h / 2, r = (R - w * 0.3) * 0.96;
    return [W, [new Pen(p, R, X - e).to(R, low + r).turn(W * 0.2, low, 'v').to(e, low).ends('hook', 'level', 'plumb'), point(p, R, p.dotY)]];
  },
  k(p) {
    const { X, w, e } = p, W = p.wide('k'), y = X * 0.36, arm = W * 0.95 - p.half(W * 0.7, X * 0.62), foot = W - p.half(W * 0.5, X * 0.56), t = p.forms.K === 'high' ? 0.42 : 0.3;
    return [W, [stem(p, w / 2, e, p.asc - e), diag(p, arm, X - e, w / 2, y, 'level', 'join'), diag(p, lerp(w / 2, arm, t), lerp(y, X - e, t), foot, e, 'join', 'level')]];
  },
  l(p) {
    const { w, h, e } = p;
    if (p.forms.l !== 'tail') return [w, [stem(p, w / 2, e, p.asc - e)]];
    const W = w + p.X * 0.2 * p.width;
    return [W, [new Pen(p, w / 2, p.asc - e).to(w / 2, h / 2 + (W - w) * 1.2).turn(W * 0.86, h / 2, 'v').to(W - e, h / 2).ends('hook', 'level', 'plumb')]];
  },
  m(p) {
    const { X, w, e } = p, W = p.wide('m'), c = W / 2, t = thin(p, true, false);
    return [W, [stem(p, w / 2, e, X - e), shoulder(p, w / 2, c, X, e, X * p.spring).ends('arch', 'join', 'level', t), shoulder(p, c, W - w / 2, X, e, X * p.spring).ends('arch', 'join', 'level', t)]];
  },
  n(p) { const { X, w, e } = p, W = p.wide('n'); return [W, [stem(p, w / 2, e, X - e), shoulder(p, w / 2, W - w / 2, X, e, X * p.spring).ends('arch', 'join', 'level', thin(p, true, false))]]; },
  o(p) { const { X, w, h, O } = p, W = p.wide('o'); return [W, [ring(p, w / 2, W - w / 2, h / 2 - O, X - h / 2 + O).loop('bowl')]]; },
  p(p) { const [W, [o]] = roundWith(p, p.wide('p'), 'left'); return [W, [stem(p, p.w / 2, -p.desc + p.e, p.X - p.e), o]]; },
  q(p) { const [W, [o]] = roundWith(p, p.wide('q'), 'right'); return [W, [stem(p, W - p.w / 2, -p.desc + p.e, p.X - p.e), o]]; },
  r(p) {
    const { X, w, h, e } = p, W = p.wide('r'), top = X - h / 2 + p.O * 0.6, y = X * p.spring, end = W - e;
    const pen = new Pen(p, w / 2, y);
    if (p.round < 0.3) pen.to(w / 2, top - (top - y) * 0.3).turn(W * 0.7, top, 'v').to(end, top);
    else pen.curve(w / 2 + (W - w) * lerp(0.04, 0.2, p.branch), y + (top - y) * 0.7, W * 0.56, top, W * 0.84, top).to(end, top);
    return [W, [stem(p, w / 2, e, X - e), pen.ends('arch', 'join', 'plumb', thin(p, true, false))]];
  },
  s(p) { return ess(p, p.wide('s'), p.X, p.w); },
  t(p) {
    const { X, w, h, e } = p, W = p.wide('t'), x = W * 0.4, bar = X - h / 2, top = X + (p.asc - X) * lerp(0.62, 0.85, p.open), foot = h / 2 - p.O * 0.5;
    const down = p.forms.t === 'plain' ? new Pen(p, x, top - e).to(x, e).ends('stem', 'level', 'level') : new Pen(p, x, top - e).to(x, foot + (W - x) * 0.8).turn(W * 0.9, foot, 'v').to(W - e, foot).ends('hook', 'level', 'plumb');
    return [W, [down, new Pen(p, e, bar).to(W * 0.95 - e, bar).ends('bar', 'plumb', 'plumb', { through: true })]];
  },
  u(p) {
    const { X, w, e } = p, [W, strokes] = small.n(p), turn = ([x, y]) => [W - x, X - y];
    return [W, strokes.map((s) => ({ ...s, segs: mapPath(s.segs, turn) }))];
  },
  v(p) { return vee(p, p.wide('v'), p.X); },
  w(p) {
    const { X, e } = p, W = p.wide('w'), x = p.half(W * 0.25, X), low = W * 0.27 + x * 0.2, peak = p.forms.M === 'short' ? X * 0.78 : X - e;
    if (p.line) return [W, [new Pen(p, x, X - e).to(low, p.tip).to(W / 2, peak + (e - p.tip)).to(W - low, p.tip).to(W - x, X - e).ends('arch', 'level', 'level')]];
    return [W, zigzag(p, [x, low, W / 2, W - low, W - x], [X - e, e, peak, e, X - e])];
  },
  x(p) { const { X, e } = p, W = p.wide('x'), a = p.half(W * 0.8, X), n = W * 0.03; return [W, [diag(p, n + a, X - e, W - a, e, 'level', 'level', { over: true }), diag(p, W - n - a, X - e, a, e)]]; },
  y(p) {
    const { X, w, h, e } = p, low = -p.desc + h / 2 - p.O * 0.4;
    if (p.forms.y === 'cup') {
      const [W, [, arch]] = small.u(p), R = W - w / 2, cx = W * 0.5;
      return [W, [new Pen(p, R, X - e).to(R, low + (R - cx) * 0.9).turn(cx, low, 'v').to(W * 0.14 + e, low).ends('hook', 'level', 'plumb'), arch]];
    }
    const W = p.wide('y'), [xl, xr] = legs(p, W, X - e, e), drop = -p.desc + e, [va, vb] = vertex(p, W / 2, X, -W / 2, W / 2), tail = vb - ((xr - vb) / (X - 2 * e)) * (e - drop);
    return [W, [diag(p, xl, X - e, va, e, 'level', p.line ? 'join' : 'level'), diag(p, xr, X - e, tail, drop)]];
  },
  z(p) { return zed(p, p.wide('z'), p.X); },
};

function zigzag(p, xs, ys) {
  const ends = xs.map((x) => [x, x]);
  for (let i = 1; i < xs.length - 1; i++) ends[i] = vertex(p, xs[i], ys[i - 1] - ys[i], xs[i - 1] - xs[i], (xs[i + 1] - xs[i]) * Math.sign((ys[i + 1] - ys[i]) * (ys[i - 1] - ys[i])));
  return xs.slice(1).map((x, i) => diag(p, ends[i][1], ys[i], ends[i + 1][0], ys[i + 1]));
}

function vee(p, W, T) {
  const [xl, xr] = legs(p, W, T - p.e, p.e);
  if (p.line) return [W, [new Pen(p, xl, T - p.e).to(W / 2, p.tip).to(xr, T - p.e).ends('arch', 'level', 'level')]];
  const [va, vb] = vertex(p, W / 2, T, -W / 2, W / 2);
  return [W, [diag(p, xl, T - p.e, va, p.e), diag(p, xr, T - p.e, vb, p.e)]];
}

function roundWith(p, W, side) {
  const { X, w, h, O } = p, S = w / 2, F = W - w / 2, cx = lerp(S, F, 0.52), top = X - h / 2 + O, foot = h / 2 - O, y = X * p.spring, pen = new Pen(p, S, y);
  if (p.round < 0.3) pen.to(S, top - (top - y) * 0.35).turn(cx, top, 'v').turn(F, X / 2, 'h').turn(cx, foot, 'v').turn(S, X - y - (top - y) * 0, 'h');
  else {
    const g = lerp(0.02, 0.28, p.branch), rise = top - y;
    pen.curve(S + (cx - S) * g, y + rise * 0.66, S + (cx - S) * 0.46, top, cx, top).turn(F, X / 2, 'h').turn(cx, foot, 'v').curve(S + (cx - S) * 0.46, foot, S + (cx - S) * g, X - y - rise * 0.66, S, X - y);
  }
  if (side === 'right') pen.segs = mapPath(pen.segs, ([x, yy]) => [W - x, yy]);
  return [W, [pen.ends('bowl', 'join', 'join', thin(p, true, true))]];
}

const point = (p, x, y, r = p.dot) => ({ role: 'dot', at: [x, y], r, segs: [], closed: true });

const figures = {
  0(p) { const { H, w, h, O } = p, W = p.wide('0'); return [W, [ring(p, w / 2, W - w / 2, h / 2 - O, H - h / 2 + O).loop('bowl')]]; },
  1(p) {
    const { H, w, h, e } = p, W = Math.max(p.wide('1'), w * 1.7), x = W - w / 2;
    const flag = p.line ? new Pen(p, w / 2, H * 0.76).to(x, H - e).to(x, e).ends('body', 'square', 'level') : null;
    return [W, flag ? [flag] : [stem(p, x, e, H - e), diag(p, p.half(W, H * 0.3) * 0.7, H * 0.74, x - w * 0.1, H - p.slice(W, H * 0.3) * 0.36, 'plumb', 'join')]];
  },
  2(p) {
    const { H, w, h, e, O } = p, W = p.wide('2'), R = W - w / 2 - W * 0.02, cx = W * 0.5, top = H - h / 2 + O, mid = H * 0.7;
    const pen = new Pen(p, w / 2, mid).turn(cx, top, 'v').turn(R, mid, 'h');
    const start = lengthWhere(pen.segs, (q) => q[1] >= H * lerp(0.72, 0.8, p.open)) ?? 0;
    pen.segs = cutPath(pen.segs, start, pathLength(pen.segs));
    if (p.line) pen.curve(R, H * 0.46, w * 0.6, H * 0.3, w / 2, h / 2).to(W - e, h / 2);
    else { pen.curve(R, H * 0.44, W * 0.34, H * 0.3, w * 0.62, h * 0.5); return [W, [pen.ends('body', 'mouth', 'join'), new Pen(p, 0, h / 2).to(W, h / 2).ends('bar', 'plumb', 'plumb')]]; }
    return [W, [pen.ends('body', 'mouth', 'plumb')]];
  },
  3(p) {
    const { H, w, h, O, e } = p, W = p.wide('3'), y = p.waist * H + 0.02 * H, R = W - w / 2, cx = W * 0.46, foot = h / 2 - O, top = H - h / 2 + O, inner = W * 0.34;
    const low = new Pen(p, inner, y).to(cx, y).turn(R, (y + foot) / 2, 'h').turn(cx, foot, 'v').turn(w / 2, (y + foot) / 2, 'h');
    const stop = stopAt(low.segs, 0.6, (q, d) => q[0] < cx - 1 && d[1] > 0.02 && q[1] >= H * lerp(0.24, 0.17, p.open));
    const lower = { role: 'bowl', segs: cutPath(low.segs, 0, stop), start: 'plumb', end: 'mouth', closed: false };
    const up = new Pen(p, w / 2 + W * 0.03, (y + top) / 2).turn(cx, top, 'v').turn(R - W * 0.05, (y + top) / 2, 'h').turn(cx, y, 'v').to(inner, y);
    const start = lengthWhere(up.segs, (q) => q[1] >= H * lerp(0.78, 0.84, p.open)) ?? 0;
    return [W, [lower, { role: 'bowl', segs: cutPath(up.segs, start, pathLength(up.segs)), start: 'mouth', end: 'plumb', closed: false }]];
  },
  4(p) {
    const { H, w, h, e } = p, W = p.wide('4'), x = W * 0.76 - w * 0.1, y = H * 0.24 + h * 0.2;
    if (p.line) return [W, [new Pen(p, x, e).to(x, H - e).to(e, y).to(W - e, y).ends('body', 'level', 'plumb')]];
    return [W, [stem(p, x, 0, H), slant(p, x + w / 2, H, 0, y - h / 2), new Pen(p, 0, y).to(W, y).ends('bar', 'plumb', 'plumb', { through: true })]];
  },
  5(p) {
    const { H, w, h, e, O } = p, W = p.wide('5'), R = W - w / 2, cx = W * 0.46, foot = h / 2 - O, x = w / 2 + W * 0.03, brow = H * 0.6, y = brow - Math.min(h * 0.2, (cx - x) * 0.16);
    const pen = new Pen(p, W * 0.93 - e, H - h / 2).to(x, H - h / 2).to(x, y);
    const neck = pen.ends('body', 'plumb', 'join');
    const low = new Pen(p, x, y).curve(lerp(x, cx, 0.3), brow, lerp(x, cx, 0.62), brow, cx, brow).turn(R, (y + foot) / 2, 'h').turn(cx, foot, 'v').turn(w / 2, (y + foot) / 2, 'h');
    const stop = stopAt(low.segs, 0.6, (q, d) => q[0] < cx - 1 && d[1] > 0.02 && q[1] >= H * lerp(0.23, 0.16, p.open));
    const lower = cutPath(low.segs, 0, stop);
    if (p.line) return [W, [{ ...neck, segs: [...neck.segs, ...lower], end: 'mouth' }]];
    return [W, [neck, { role: 'bowl', segs: lower, start: 'plumb', end: 'mouth', closed: false }]];
  },
  6(p) {
    const { H, w, h, O } = p, W = p.wide('6'), R = W - w / 2, L = w / 2, foot = h / 2 - O, y = H * 0.6, cx = W / 2, top = H - h / 2 + O;
    const back = new Pen(p, R, H * 0.72).turn(W * 0.56, top, 'v').turn(L, H * 0.42, 'h').turn(cx, foot, 'v').turn(R, (y + foot) / 2, 'h').turn(cx, y, 'v').turn(L, H * 0.36, 'h');
    const start = lengthWhere(back.segs, (q) => q[1] >= H * lerp(0.78, 0.84, p.open)) ?? 0;
    return [W, [{ role: 'bowl', segs: cutPath(back.segs, start, pathLength(back.segs)), start: 'mouth', end: 'join', closed: false }]];
  },
  7(p) {
    const { H, w, h, e } = p, W = p.wide('7');
    if (p.line) return [W, [new Pen(p, e, H - h / 2).to(W - e, H - h / 2).to(W * 0.32, e).ends('body', 'plumb', 'level')]];
    return [W, [new Pen(p, 0, H - h / 2).to(W, H - h / 2).ends('bar', 'plumb', 'plumb'), slant(p, W, H, W * 0.16, 0, { firm: true })]];
  },
  8(p) {
    const { H, w, h, O } = p, W = p.wide('8'), y = lerp(0.5, p.waist, 0.4) * H + 0.02 * H, n = W * 0.05;
    return [W, [ring(p, w / 2 + n, W - w / 2 - n, y, H - h / 2 + O).loop('bowl'), ring(p, w / 2, W - w / 2, h / 2 - O, y).loop('bowl')]];
  },
  9(p) { const [W, [six]] = figures[6](p); return [W, [{ ...six, segs: mapPath(six.segs, ([x, y]) => [W - x, p.H - y]) }]]; },
};

const marks = {
  '&'(p) {
    const { H, w, h, e, O } = p, W = p.wide('&'), top = H - h / 2 + O, foot = h / 2 - O;
    if (p.forms.and === 'et') {
      const EW = W * 0.94, L = w / 2, cx = EW * 0.44, y = H * 0.5, R = EW * 0.8;
      const up = new Pen(p, R, H * 0.8).turn(cx, top - H * 0.04, 'v').turn(L + EW * 0.04, H * 0.73, 'h').turn(cx, y, 'v').to(EW - e, y);
      const start = lengthWhere(up.segs, (q) => q[1] >= H * 0.82) ?? 0;
      const low = new Pen(p, cx, y).turn(L, H * 0.27, 'h').turn(EW * 0.42, foot, 'v').turn(EW * 0.76, H * 0.3, 'h').to(EW * 0.76, H * 0.7 - e);
      return [EW, [{ role: 'bowl', segs: cutPath(up.segs, start, pathLength(up.segs)), start: 'mouth', end: 'plumb', closed: false }, low.ends('bowl', 'join', 'level')]];
    }
    const foot2 = p.half(W * 0.7, H * 0.7), L = w / 2, uL = W * 0.2, uR = W * 0.62, ucx = (uL + uR) / 2;
    const pen = new Pen(p, W - foot2, e).to(uL + W * 0.06, H * 0.66).curve(uL - W * 0.08, H * 0.8, uL - W * 0.0, top, ucx, top).curve(uR + W * 0.02, top, uR + W * 0.06, H * 0.76, uR - W * 0.1, H * 0.64)
      .curve(W * 0.3, H * 0.5, L, H * 0.46, L, H * 0.27).turn(W * 0.38, foot, 'v', 1).curve(W * 0.68, foot, W * 0.84, H * 0.2, W * 0.9, H * 0.46);
    return [W, [pen.ends('body', 'level', 'square')]];
  },
  '.'(p) { return [p.dot * 2, [point(p, p.dot, p.dot)]]; },
  ','(p) { const r = p.dot; return [r * 2, [diag(p, r * 1.15, r * 1.9, r * 0.55, -r * 1.3, 'square', 'square')]]; },
  "'"(p) { const r = p.dot; return [r * 1.6, [diag(p, r * 0.95, p.H - p.e, r * 0.7, p.H * 0.74, 'level', 'level')]]; },
  '-'(p) { const W = p.H * 0.3 * p.width + p.w * 0.4, y = p.hasSmall ? p.X * 0.5 : p.H * 0.5; return [W, [new Pen(p, p.e, y).to(W - p.e, y).ends('bar', 'plumb', 'plumb')]]; },
  ':'(p) { return [p.dot * 2, [point(p, p.dot, p.dot), point(p, p.dot, p.X - p.dot)]]; },
  '!'(p) { return [Math.max(p.w, p.dot * 2), [stem(p, Math.max(p.w / 2, p.dot), p.H * 0.32 + p.e, p.H - p.e), point(p, Math.max(p.w / 2, p.dot), p.dot)]]; },
  '?'(p) {
    const { H, w, h, O } = p, W = p.wide('?'), cx = W * 0.5, R = W - w / 2, top = H - h / 2 + O;
    const pen = new Pen(p, w / 2, H * 0.74).turn(cx, top, 'v').turn(R, H * 0.74, 'h').curve(R, H * 0.52, cx, H * 0.56, cx, H * 0.32 + p.e);
    const start = lengthWhere(pen.segs, (q) => q[1] >= H * 0.78) ?? 0;
    return [W, [{ role: 'hook', segs: cutPath(pen.segs, start, pathLength(pen.segs)), start: 'mouth', end: 'level', closed: false }, point(p, cx, p.dot)]];
  },
  '/'(p) { const W = p.H * 0.42; return [W, [diag(p, p.half(W, p.H), -p.H * 0.06, W - p.half(W, p.H), p.H * 1.04)]]; },
  '+'(p) { const W = p.H * 0.5, y = p.H * 0.46; return [W, [new Pen(p, p.e, y).to(W - p.e, y).ends('bar', 'plumb', 'plumb', { through: true }), stem(p, W / 2, y - W / 2 + p.e, y + W / 2 - p.e)]]; },
};

const shiftBy = (strokes, dx, dy = 0) => strokes.map((s) => ({ ...s, segs: mapPath(s.segs, ([x, y]) => [x + dx, y + dy]), ...(s.at ? { at: [s.at[0] + dx, s.at[1] + dy] } : {}) }));

const fused = {
  Æ(p) {
    const { H, w, h, e } = p, W = p.wide('A') * 0.62 + p.wide('E') * 1.02, x = W - p.wide('E') * 0.98, y = clamp(p.waist, 0.42, 0.5) * H, foot = p.half(x, H);
    const low = clamp((p.waist - 0.2) * H, 0.2 * H, 0.32 * H), on = lerp(foot, x + w / 2, (low - e) / (H - 2 * e));
    return [W, [new Pen(p, foot, e).to(x + w * 0.5, H - (p.line ? h / 2 : 0)).ends('diag', 'level', p.line ? 'join' : 'level'), p.line ? stem(p, x + w / 2, h / 2, H - h / 2, 'join', 'join') : stem(p, x + w / 2, 0, H), new Pen(p, x + w / 2, H - h / 2).to(W - e, H - h / 2).ends('bar', 'join', 'plumb'), new Pen(p, x + w / 2, y).to(W * 0.95 - e, y).ends('bar', 'join', 'plumb'), new Pen(p, x + w / 2, h / 2).to(W - e, h / 2).ends('bar', 'join', 'plumb'), new Pen(p, on, low).to(x + w / 2, low).ends('bar', 'join', 'join')]];
  },
  Œ(p) {
    const { H, w, h, e, O } = p, OW = p.wide('O') * 0.86, W = OW + p.wide('E') * 0.62, x = OW - w / 2, y = p.waist * H;
    const half = new Pen(p, x, H - h / 2).to(OW * 0.52, H - h / 2).turn(w / 2, H / 2, 'h').turn(OW * 0.52, h / 2, 'v').to(x, h / 2).ends('bowl', 'join', 'join');
    return [W, [half, p.line ? stem(p, x, h / 2, H - h / 2, 'join', 'join') : stem(p, x, 0, H), new Pen(p, x, H - h / 2).to(W - e, H - h / 2).ends('bar', 'join', 'plumb'), new Pen(p, x, y).to(W * 0.96 - e, y).ends('bar', 'join', 'plumb'), new Pen(p, x, h / 2).to(W - e, h / 2).ends('bar', 'join', 'plumb')]];
  },
  æ(p) {
    const q = { ...p, forms: { ...p.forms, a: 'double', e: 'flat' } }, [aw, a] = small.a(q), [ew, eye] = small.e(q);
    return [aw + ew - p.w, [cutTail(a[0], p), a[1], ...shiftBy(eye, aw - p.w)]];
  },
  œ(p) { const [ow, o] = small.o(p), [ew, eye] = small.e({ ...p, forms: { ...p.forms, e: 'flat' } }); return [ow + ew - p.w, [...o, ...shiftBy(eye, ow - p.w)]]; },
  ß(p) {
    const { X, w, h, e, O } = p, W = p.wide('b') * 1.02, L = w / 2, top = p.asc - h / 2 + O, R = W - w / 2, y = X * 0.6;
    const body = new Pen(p, L, e).to(L, top - W * 0.4).turn(W * 0.46, top, 'v').turn(R - W * 0.09, (top + y) / 2 + h * 0.1, 'h').turn(W * 0.5, y, 'v').to(W * 0.42, y);
    const low = new Pen(p, W * 0.5, y).turn(R, (y + h / 2) / 2, 'h').turn(W * 0.52, h / 2 - O, 'v').to(W * 0.36, h / 2 - O * 0.6);
    return [W, [body.ends('hook', 'level', 'plumb'), low.ends('bowl', 'join', 'plumb')]];
  },
  Þ(p) {
    const { H, w, h, e } = p, W = p.wide('P'), pen = new Pen(p, w / 2, H * 0.78);
    bowl(pen, w / 2, W - w / 2, H * 0.78, H * 0.26);
    return [W, [stem(p, w / 2, e, H - e), pen.ends('bowl', 'join', 'join')]];
  },
  þ(p) { const [W, [o]] = roundWith(p, p.wide('p'), 'left'); return [W, [stem(p, p.w / 2, -p.desc + p.e, p.asc - p.e), o]]; },
  Ð(p) { const [W, d] = caps.D(p), y = p.H * 0.52, out = p.w * 0.6; return [W + out, [...shiftBy(d, out), new Pen(p, p.e, y).to(W * 0.52 + out, y).ends('bar', 'plumb', 'plumb', { through: true })]]; },
  ð(p) {
    const { X, w, h, e, O } = p, W = p.wide('o'), top = p.asc;
    const back = new Pen(p, W * 0.3, top - h * 0.5).curve(W * 0.74, top - X * 0.14, W - w / 2, X * 0.9, W - w / 2, X * 0.46);
    return [W, [ring(p, w / 2, W - w / 2, h / 2 - O, X * 0.94 - h / 2).loop('bowl'), back.ends('hook', 'square', 'join'), diag(p, W * 0.3, X * 1.1, W * 0.86, X * 1.32, 'square', 'square', { role: 'bar', fine: 0.72 })]];
  },
};

const cutTail = (stroke, p) => ({ ...stroke, segs: cutPath(stroke.segs, 0, pathLength(stroke.segs) - (p.X * 0.3 - p.e)), end: 'join' });

const accents = {
  ring(p, x, y) { const r = p.dot * 1.12 + p.w * 0.1, c = y + r; return [{ role: 'accent', segs: ring({ ...p, round: 1, full: 0 }, x - r, x + r, c - r, c + r).segs, closed: true, fine: 0.5 }]; },
  dots(p, x, y, W) { const g = clamp(W * 0.21, p.dot * 1.35, p.dot * 1.9); return [point(p, x - g, y + p.dot * 0.9, p.dot * 0.86), point(p, x + g, y + p.dot * 0.9, p.dot * 0.86)]; },
  dot(p, x, y) { return [point(p, x, y + p.dot * 0.9, p.dot * 0.9)]; },
  acute(p, x, y) { const s = p.tick; return [diag(p, x - s * 0.42, y + s * 0.12, x + s * 0.5, y + s * 0.95, 'square', 'square', { role: 'accent', fine: 0.72 })]; },
  grave(p, x, y) { const s = p.tick; return [diag(p, x + s * 0.42, y + s * 0.12, x - s * 0.5, y + s * 0.95, 'square', 'square', { role: 'accent', fine: 0.72 })]; },
  hat(p, x, y) { const s = p.tick; return [new Pen(p, x - s * 0.82, y + s * 0.1).to(x, y + s * 0.86).to(x + s * 0.82, y + s * 0.1).ends('accent', 'square', 'square', { fine: 0.62 })]; },
  caron(p, x, y) { const s = p.tick; return [new Pen(p, x - s * 0.82, y + s * 0.86).to(x, y + s * 0.12).to(x + s * 0.82, y + s * 0.86).ends('accent', 'square', 'square', { fine: 0.62 })]; },
  breve(p, x, y) { const s = p.tick; return [new Pen(p, x - s * 0.8, y + s * 0.9).turn(x, y + s * 0.16, 'v', 1).turn(x + s * 0.8, y + s * 0.9, 'h', 1).ends('accent', 'level', 'level', { fine: 0.6 })]; },
  tilde(p, x, y) { const s = p.tick; return [new Pen(p, x - s * 0.95, y + s * 0.2).curve(x - s * 0.5, y + s * 1.0, x - s * 0.24, y + s * 0.72, x, y + s * 0.5).curve(x + s * 0.24, y + s * 0.28, x + s * 0.5, y + s * 0.02, x + s * 0.95, y + s * 0.8).ends('accent', 'square', 'square', { fine: 0.66 })]; },
  bar(p, x, y) { const s = p.tick; return [new Pen(p, x - s * 0.8, y + s * 0.4).to(x + s * 0.8, y + s * 0.4).ends('accent', 'plumb', 'plumb', { fine: 0.8 })]; },
  cedilla(p, x) { const s = p.tick; return [new Pen(p, x, p.h * 0.4).to(x, -s * 0.3).curve(x + s * 0.75, -s * 0.24, x + s * 0.62, -s * 1.06, x - s * 0.42, -s * 0.94).ends('accent', 'join', 'square', { fine: 0.56 })]; },
  ogonek(p, x, y, W) { const s = p.tick, x0 = W - p.w * 0.6; return [new Pen(p, x0, p.h * 0.3).curve(x0 - s * 0.7, -s * 0.5, x0 - s * 0.3, -s * 0.9, x0 + s * 0.3, -s * 0.78).ends('accent', 'join', 'square', { fine: 0.56 })]; },
};

const COMBINING = { '\u0300': 'grave', '\u0301': 'acute', '\u0302': 'hat', '\u0303': 'tilde', '\u0304': 'bar', '\u0306': 'breve', '\u0307': 'dot', '\u0308': 'dots', '\u030a': 'ring', '\u030b': 'dots', '\u030c': 'caron', '\u0327': 'cedilla', '\u0328': 'ogonek' };
const ALIAS = { '’': "'", '‘': "'", 'ʼ': "'", '`': "'", '\u2013': '-', '\u2014': '-', '·': '.', ẞ: 'ß' };

const slashed = (p, [W, strokes], T) => {
  const s = p.half(W, T);
  return [W, [...strokes, diag(p, W * 0.06 + s * 0.2, -T * 0.03, W * 0.94 - s * 0.2, T * 1.03, 'level', 'level', { role: 'slash', firm: true, fine: 0.5, over: true })]];
};

export const LETTERS = { upper: Object.keys(caps), lower: [...'abcdefghijklmnopqrstuvwxyz'], figures: Object.keys(figures) };

export function knows(ch) {
  const c = ALIAS[ch] || ch;
  if (caps[c] || small[c] || figures[c] || marks[c] || fused[c] || 'ØøŁłıſ'.includes(c)) return true;
  const parts = [...c.normalize('NFD')];
  return parts.length > 1 && Boolean(caps[parts[0]] || small[parts[0]]) && parts.slice(1).every((m) => COMBINING[m]);
}

export function glyph(ch, hand) {
  const c = ALIAS[ch] || ch, parts = [...c.normalize('NFD')], base = parts[0];
  const p = hand.scaled((DENSE[c] ?? DENSE[base] ?? 1) * (/\p{Ll}/u.test(c) ? 0.95 : 1));
  if (c === 'Ø') return named(c, slashed(p, caps.O(p), p.H), p);
  if (c === 'ø') return named(c, slashed(p, small.o(p), p.X), p);
  if (c === 'Ł' || c === 'ł') {
    const [W, s] = c === 'Ł' ? caps.L(p) : small.l({ ...p, forms: { ...p.forms, l: 'plain' } }), y = p.H * 0.52, x = p.w * 0.5, off = c === 'Ł' ? p.w * 0.25 : p.w * 0.5;
    return named(c, [W + off * (c === 'Ł' ? 1 : 2), [...shiftBy(s, off), diag(p, x + off - p.w * 0.95, y - p.w * 0.45, x + off + p.w * 0.95, y + p.w * 0.45, 'square', 'square', { role: 'slash', firm: true, fine: 0.62, over: true })]], p);
  }
  if (c === 'ı') { const [W, s] = small.i(p); return named(c, [W, s.filter((k) => k.role !== 'dot')], p); }
  if (fused[c]) return named(c, fused[c](p), p);
  const table = caps[base] || small[base] || figures[base] || marks[base];
  if (!table) throw new Error(`no drawing for "${ch}"`);
  let [W, strokes] = table(p);
  if (parts.length > 1) {
    const isCap = Boolean(caps[base]);
    if (base === 'i' || base === 'j') strokes = strokes.filter((s) => s.role !== 'dot');
    const roof = (isCap ? p.H : 'bdfhklt'.includes(base) ? p.asc : p.X) + p.lift;
    for (const m of parts.slice(1)) strokes = [...strokes, ...accents[COMBINING[m]](p, base === 'j' ? W - p.w / 2 : W / 2, roof, W)];
  }
  return named(c, [W, strokes], p);
}

const tidyEnd = (s, end, p) => {
  if (s[end] !== 'mouth' || p.line || p.round > 0.85) return s;
  const total = pathLength(s.segs), dots = trace(s.segs, 8), list = end === 'start' ? dots : [...dots].reverse(), run = (o) => (end === 'start' ? o.s : total - o.s);
  const deep = list.find((o) => run(o) > p.w * 0.9), first = list[0];
  if (!deep || total < p.w * 3 || dot(first.d, deep.d) > 0.72) return s;
  const calm = list.find((o) => run(o) > 4 && Math.abs(o.d[1]) < 0.035);
  if (!calm || run(calm) > p.w * 1.2) return s;
  const { p: [x, y], d } = calm, away = (first.p[0] - x) * Math.sign(d[0]) * (end === 'start' ? -1 : 1), arm = away > 6 ? [[[x, y], [first.p[0], y]]] : [];
  return { ...s, segs: end === 'start' ? [...reversePath(arm), ...cutPath(s.segs, run(calm), total)] : [...cutPath(s.segs, 0, total - run(calm)), ...arm] };
};

const openEnd = (raw, end, p) => {
  const s = tidyEnd(raw, end, p), cut = p.forms.mouth;
  if (s[end] !== 'mouth' || cut === 'mouth') return s;
  const seg = end === 'start' ? s.segs[0] : [...s.segs.at(-1)].reverse(), next = seg.find((q) => Math.hypot(q[0] - seg[0][0], q[1] - seg[0][1]) > 2) || seg.at(-1), dx = Math.abs(next[0] - seg[0][0]), dy = Math.abs(next[1] - seg[0][1]);
  return (cut === 'level' ? dy > dx * 0.62 : dx > dy * 1.4) ? { ...s, [end]: cut } : s;
};

const named = (ch, [W, all], p) => ({ ch, W, strokes: all.map((s) => openEnd(openEnd(s, 'start', p), 'end', p)), w: p.w, h: p.h, density: p.density });
