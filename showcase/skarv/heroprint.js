import { rng, byId, frameCam, drawHouse, G, GA } from './prints.js';

const mk = (W, H) => { if (typeof document === 'undefined') return new OffscreenCanvas(W, H); const c = mk(W, H); return c; };
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };

function noise2(seed) {
  const r = rng(seed), p = new Uint8Array(512), v = new Float32Array(256);
  for (let i = 0; i < 256; i++) { p[i] = i; v[i] = r(); }
  for (let i = 255; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [p[i], p[j]] = [p[j], p[i]]; }
  for (let i = 0; i < 256; i++) p[i + 256] = p[i];
  const n = (x, y) => {
    const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
    const u = xf * xf * (3 - 2 * xf), w = yf * yf * (3 - 2 * yf);
    const X = xi & 255, Y = yi & 255;
    const a = v[p[p[X] + Y]], b = v[p[p[X + 1] + Y]], c = v[p[p[X] + Y + 1]], d = v[p[p[X + 1] + Y + 1]];
    return a + (b - a) * u + (c - a) * w + (a - b - c + d) * u * w;
  };
  return (x, y, oct = 4) => {
    let s = 0, amp = 0.5, f = 1, norm = 0;
    for (let o = 0; o < oct; o++) { s += amp * n(x * f + o * 17.3, y * f + o * 9.1); norm += amp; amp *= 0.5; f *= 2.02; }
    return s / norm;
  };
}

function layer(W, H, fn) {
  const l = mk(W, H);
  fn(l.getContext('2d'));
  return l;
}
function stamp(ctx, l, blur) {
  ctx.save();
  if (blur && 'filter' in ctx) ctx.filter = `blur(${blur.toFixed(1)}px)`;
  ctx.drawImage(l, 0, 0);
  ctx.restore();
}

function backdrop(W, H, hy) {
  const L = new Float32Array(W * H);
  const n = noise2(5), m = noise2(19), s = noise2(31), g = noise2(47);
  const ridged = (x, y) => {
    let sum = 0, amp = 0.5, f = 1, w = 1, norm = 0;
    for (let o = 0; o < 6; o++) {
      let v = 1 - Math.abs(n(x * f + o * 3.1, y * f + o * 7.7, 1) * 2 - 1);
      v = v * v * w; w = clamp(v * 1.6);
      sum += v * amp; norm += amp; amp *= 0.5; f *= 2.1;
    }
    return sum / norm;
  };
  const ridgeA = (u) => {
    const a = 1 - Math.abs(n(u * 2.6, 0.5, 4) * 2 - 1), b = 1 - Math.abs(n(u * 7.1 + 4, 2.5, 3) * 2 - 1);
    return Math.pow(a, 2.4) * 0.78 + Math.pow(b, 2.8) * 0.28 + (n(u * 50, 7.7, 3) - 0.5) * 0.035;
  };
  const ridgeB = (u) => 0.3 + 0.7 * Math.pow(m(u * 3.4 + 1, 1.5, 4), 1.5);
  const farTop = new Float32Array(W), nearTop = new Float32Array(W);
  for (let x = 0; x < W; x++) {
    const u = x / W;
    farTop[x] = hy - H * (0.04 + 0.22 * ridgeA(u * 0.85 + 0.1));
    nearTop[x] = hy - H * (0.004 + 0.055 * ridgeB(u));
  }
  const e = 1.2 / W;
  for (let y = 0; y < H; y++) {
    const yn = y / H;
    for (let x = 0; x < W; x++) {
      const xn = x / W, i = y * W + x;
      let v = 0;
      if (y < hy) {
        const k = y / hy;
        v = lerp(30, 176, Math.pow(k, 1.5));
        const glowd = Math.hypot((xn - 0.2) * 1.1, (k - 1) * 0.8);
        v += 52 * Math.exp(-glowd * glowd * 5) * k;
        const c = s(xn * 2.2, yn * 12, 5);
        const band = smooth(0.04, 0.25, k) * (1 - smooth(0.55, 0.9, k));
        const dens = smooth(0.46, 0.76, c) * band;
        v = lerp(v, lerp(22, 128, k) + (c - 0.6) * 50, dens * 0.8);
        v += (s(xn * 7, yn * 46, 2) - 0.5) * 8 * band;
      }
      if (y >= farTop[x] - 1 && y < hy + 2) {
        const d = (y - farTop[x]) / Math.max(1, hy - farTop[x]);
        const wq = n(xn * 3, yn * 3, 3) - 0.5, X = xn * 7 + wq * 0.9 + (yn * 9) * (n(xn * 2, 1.3, 2) - 0.5), Y = yn * 2.8 + wq * 0.2;
        const h0 = ridged(X, Y), hx = ridged(X + e * 7 * 2, Y), hv = ridged(X, Y + e * 2.8 * 2);
        const gx = (hx - h0) * 90, gy = (hv - h0) * 90;
        const lit = clamp(0.58 - gx * 0.8 + gy * 0.25 - (h0 - 0.5) * 0.3);
        const slope = Math.hypot(gx, gy);
        const rock = smooth(0.5, 0.78, slope * 0.6 + (m(xn * 38, yn * 3, 4) - 0.5) * 1.2 + d * 0.22 + (1 - lit) * 0.25);
        let t = lerp(lerp(118, 242, Math.pow(lit, 0.8)), lerp(52, 118, lit), rock * 0.9);
        t += (g(xn * 260, yn * 200, 2) - 0.5) * 10;
        const haze = 0.12 + 0.6 * smooth(0.15, 1, d);
        v = lerp(t, 196, haze);
        const edgeSoft = clamp((y - farTop[x] + 1) / 1.5);
        v = lerp(L[i] || v, v, edgeSoft);
      }
      if (y >= nearTop[x] && y < hy + H * 0.2) {
        const d = (y - nearTop[x]) / (H * 0.07);
        const trees = m(xn * 220, yn * 90, 3);
        const snowp = 0;
        let t = lerp(40, 82, trees);
        t = lerp(t, 168, snowp);
        v = lerp(t, 196, clamp(0.55 - d * 0.6) * 0.8);
      }
      L[i] = v;
    }
  }
  return { L, nearTop };
}

function ground(L, W, H, y0, hy) {
  const n = noise2(61), f = noise2(73);
  for (let y = Math.max(0, Math.floor(y0)); y < H; y++) {
    const t = (y - y0) / (H - y0);
    const z = 1 / ((y - hy) / H + 0.02);
    for (let x = 0; x < W; x++) {
      const xn = x / W, i = y * W + x;
      const wx = (xn - 0.6) * z, wz = z;
      const h0 = n(wx * 0.9, wz * 0.55, 4), hx = n(wx * 0.9 + 0.02, wz * 0.55, 4);
      const shade = clamp((h0 - hx) * 1100, -26, 22);
      let v = lerp(182, 126, Math.pow(t, 0.9)) + shade + (h0 - 0.5) * 30;
      const drift = f(wx * 1.4 + h0 * 2.2, wz * 0.9, 3);
      v += (Math.sin((wx * 1.8 + drift * 5.5) * 5.2) * 0.5 + 0.5) * -9 * smooth(0.05, 0.6, t);
      v += (f(wx * 3, wz * 6, 3) - 0.5) * 14 * t;
      v += (f(xn * 700, y * 0.7, 1) - 0.5) * 5;
      v = lerp(v, 196, (1 - smooth(0, 0.2, t)) * 0.5);
      L[i] = v;
    }
  }
}

function fir(ctx, x, y, h, tone, r, snow = 0) {
  const w = h * (0.28 + r() * 0.08);
  ctx.fillStyle = G(tone);
  ctx.fillRect(x - h * 0.012, y - h * 0.2, h * 0.024, h * 0.22);
  const tiers = Math.max(6, Math.round(h / 5));
  for (let i = 0; i < tiers; i++) {
    const t = i / tiers, ty = y - h + h * Math.pow(t, 0.95) * 0.92;
    const tw = w * Math.pow(t + 0.06, 0.85) / 2 * (0.8 + r() * 0.4);
    const droop = h * (0.025 + t * 0.03);
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(x, ty - h * 0.012);
      ctx.quadraticCurveTo(x + side * tw * 0.6, ty - droop * 0.2, x + side * tw, ty + droop);
      ctx.quadraticCurveTo(x + side * tw * 0.5, ty + droop * 0.7, x, ty + h * 0.03);
      ctx.closePath(); ctx.fill();
      if (snow && r() > 0.35) {
        ctx.strokeStyle = GA(snow, 0.55 + r() * 0.3); ctx.lineWidth = Math.max(0.8, h * 0.006);
        ctx.beginPath(); ctx.moveTo(x + side * tw * 0.15, ty - h * 0.008); ctx.quadraticCurveTo(x + side * tw * 0.5, ty - droop * 0.15, x + side * tw * 0.8, ty + droop * 0.6); ctx.stroke();
        ctx.fillStyle = G(tone);
      }
    }
  }
  ctx.beginPath(); ctx.moveTo(x, y - h * 1.02); ctx.lineTo(x + h * 0.012, y - h * 0.9); ctx.lineTo(x - h * 0.012, y - h * 0.9); ctx.fill();
}

function treeline(ctx, W, H, top, r, tone, scale) {
  for (let x = -10; x < W + 10; x += W * (0.0016 + r() * 0.003) * scale) {
    const xi = clamp(Math.round(x), 0, W - 1);
    const h = H * (0.012 + r() * 0.02) * scale;
    fir(ctx, x, top[xi] + h * 0.3, h, tone + r() * 10, r, 0);
  }
}

function cabin(ctx, W, H, r) {
  const house = byId('kvamskogen');
  const cam = frameCam(house, W, H, { ang: -34, eye: 1.35, lookY: 2.7, fov: 24, tx: 0.655, ty: 0.745, span: 0.235 });
  const U = W / 1000;
  const { lit, list } = drawHouse(ctx, cam, house, 'night', U, { rnd: r });
  const v = house.vols[0], hw = v.w / 2, t = Math.tan(v.pitch * Math.PI / 180);
  const P = cam.P;
  const poly = (pts, fill) => { ctx.fillStyle = fill; ctx.beginPath(); pts.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]))); ctx.closePath(); ctx.fill(); };
  for (const f of list) if (f.kind === 'roof') {
    const pp = f.pts.map(P);
    const ys = pp.map((p) => p[1]);
    const g = ctx.createLinearGradient(0, Math.min(...ys), 0, Math.max(...ys));
    const lam = f.id === 'roofL' ? 1 : 0.5;
    g.addColorStop(0, G(lerp(150, 232, lam))); g.addColorStop(1, G(lerp(128, 206, lam)));
    poly(pp, g);
    const a = pp[0], b = pp[1];
    ctx.fillStyle = G(lerp(190, 238, lam));
    ctx.beginPath(); ctx.moveTo(a[0], a[1] - U * 1.5);
    for (let i = 0; i <= 30; i++) { const k = i / 30; ctx.lineTo(lerp(a[0], b[0], k), lerp(a[1], b[1], k) + U * (1.2 + Math.abs(Math.sin(k * 23)) * 1.6)); }
    ctx.lineTo(b[0], b[1] - U * 1.5); ctx.closePath(); ctx.fill();
  }
  const cz = v.len * 0.66, cx = -hw * 0.4, cy = v.eave + (hw - Math.abs(cx)) * t - 0.25;
  const q = (dx0, dx1, dz0, dz1, y0, y1) => [[cx + dx0, y0, cz + dz0], [cx + dx1, y0, cz + dz1], [cx + dx1, y1, cz + dz1], [cx + dx0, y1, cz + dz0]].map(P);
  poly(q(-0.3, 0.3, -0.3, -0.3, cy, cy + 1.4), G(46));
  poly(q(0.3, 0.3, -0.3, 0.3, cy, cy + 1.4), G(30));
  poly([[cx - 0.38, cy + 1.4, cz - 0.38], [cx + 0.38, cy + 1.4, cz - 0.38], [cx + 0.38, cy + 1.4, cz + 0.38], [cx - 0.38, cy + 1.4, cz + 0.38]].map(P), G(226));
  const top = P([cx, cy + 1.5, cz]);
  const base = [[-hw - 0.5, -0.05, -0.5], [hw + 0.5, -0.05, -0.5], [hw + 0.5, -0.05, v.len + 0.5]].map(P);
  return { cam, house, lit, top, base, P, U };
}

function windowLight(ctx, c) {
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  for (const { wp, w, f } of c.lit) {
    const xs = wp.map((p) => p[0]), ys = wp.map((p) => p[1]);
    const cx = (Math.min(...xs) + Math.max(...xs)) / 2, cy = (Math.min(...ys) + Math.max(...ys)) / 2, span = Math.max(...xs) - Math.min(...xs);
    const mid = f.at((w.u[0] + w.u[1]) / 2, 0);
    const foot = c.P([mid[0] + f.n[0] * 2.6, -0.05, mid[2] + f.n[2] * 2.6]);
    const rx = span * 1.8 + c.U * 12, ry = rx * 0.26;
    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, rx);
    g.addColorStop(0, GA(255, 0.2 * w.lit)); g.addColorStop(0.6, GA(255, 0.05 * w.lit)); g.addColorStop(1, GA(255, 0));
    ctx.save(); ctx.translate(foot[0], foot[1]); ctx.scale(1, ry / rx); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, rx, 0, Math.PI * 2); ctx.fill(); ctx.restore();
    const h = ctx.createRadialGradient(cx, cy, 0, cx, cy, span * 1.2 + c.U * 8);
    h.addColorStop(0, GA(255, 0.16 * w.lit)); h.addColorStop(1, GA(255, 0));
    ctx.fillStyle = h; ctx.beginPath(); ctx.arc(cx, cy, span * 1.2 + c.U * 8, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}

function smoke(ctx, W, H, c, r) {
  let [x, y] = c.top;
  for (let i = 0; i < 60; i++) {
    const k = i / 60;
    x += W * (0.0016 + k * 0.007); y -= H * (0.0075 - k * 0.0052);
    const rad = W * (0.004 + k * 0.026);
    ctx.fillStyle = GA(214, 0.11 * (1 - k) + 0.015);
    ctx.beginPath(); ctx.arc(x + (r() - 0.5) * rad * 0.8, y + (r() - 0.5) * rad * 0.4, rad, 0, Math.PI * 2); ctx.fill();
  }
}

function snowbank(ctx, c, r) {
  const [a, b, d] = c.base, U = c.U;
  ctx.strokeStyle = G(184); ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.lineWidth = U * 5;
  ctx.beginPath(); ctx.moveTo(a[0] - U * 4, a[1] + U * 2);
  for (const [p, q2] of [[a, b], [b, d]]) for (let k = 1; k <= 14; k++) { const t = k / 14; ctx.lineTo(lerp(p[0], q2[0], t), lerp(p[1], q2[1], t) + U * (1.4 - Math.sin(t * 11) * 0.8 - r() * 0.8)); }
  ctx.stroke();
}

function fence(ctx, W, H) {
  const posts = [];
  for (let i = 0; i < 10; i++) {
    const t = i / 9, x = lerp(W * 0.06, W * 0.5, Math.pow(t, 0.78)), y = lerp(H * 1.0, H * 0.724, Math.pow(t, 0.6));
    const h = lerp(H * 0.15, H * 0.022, Math.pow(t, 0.55)), w = h * 0.085;
    posts.push([x, y, h, w]);
  }
  ctx.strokeStyle = GA(44, 0.75); ctx.lineWidth = Math.max(1, W / 1500);
  for (const rail of [0.8, 0.46]) {
    ctx.beginPath();
    posts.forEach(([x, y, h], i) => { const yy = y - h * rail; if (i) { const [px, py, ph] = posts[i - 1]; ctx.quadraticCurveTo((px + x) / 2, (py - ph * rail + yy) / 2 + h * 0.03, x, yy); } else ctx.moveTo(x, yy); });
    ctx.stroke();
  }
  for (const [x, y, h, w] of posts) {
    const g = ctx.createLinearGradient(x - w / 2, 0, x + w / 2, 0);
    g.addColorStop(0, G(84)); g.addColorStop(0.45, G(46)); g.addColorStop(1, G(26));
    ctx.fillStyle = g; ctx.fillRect(x - w / 2, y - h, w, h);
    ctx.fillStyle = G(230); ctx.beginPath(); ctx.ellipse(x, y - h, w * 0.7, w * 0.3, 0, 0, Math.PI * 2); ctx.fill();
  }
}

function tracks(ctx, W, H, door) {
  for (let i = 0; i < 40; i++) {
    const t = i / 39;
    const x = lerp(W * 0.36, door[0], Math.pow(t, 0.7)) + Math.sin(t * 6.5) * W * 0.014 * (1 - t);
    const y = lerp(H * 1.0, door[1] + H * 0.008, Math.pow(t, 0.5));
    const s = lerp(W * 0.009, W * 0.0018, Math.pow(t, 0.5)), side = i % 2 ? 1 : -1;
    ctx.fillStyle = GA(128, 0.5);
    ctx.beginPath(); ctx.ellipse(x + side * s, y, s, s * 0.34, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = GA(236, 0.45);
    ctx.beginPath(); ctx.ellipse(x + side * s, y + s * 0.22, s * 0.95, s * 0.16, 0, 0, Math.PI); ctx.fill();
  }
}

function finish(ctx, W, H, seed) {
  if ('filter' in ctx) { const t = mk(W, H); const tc = t.getContext('2d'); tc.filter = `blur(${(W / 2400).toFixed(2)}px)`; tc.drawImage(ctx.canvas, 0, 0); ctx.drawImage(t, 0, 0); }
  const img = ctx.getImageData(0, 0, W, H), d = img.data;
  const r = rng(seed);
  const curve = new Uint8ClampedArray(256);
  for (let v = 0; v < 256; v++) { const x = v / 255; const s = x < 0.5 ? 0.5 * Math.pow(2 * x, 1.3) : 1 - 0.5 * Math.pow(2 - 2 * x, 1.3); curve[v] = Math.round(lerp(10, 248, s)); }
  for (let y = 0; y < H; y++) {
    const dy = y / H - 0.5;
    for (let x = 0; x < W; x++) {
      const dx = x / W - 0.5, i = (y * W + x) * 4;
      const v = curve[d[i]] * (1 - (dx * dx * 0.8 + dy * dy * 1.2) * 0.5) + (r() + r() - 1) * 7;
      d[i] = d[i + 1] = d[i + 2] = v;
    }
  }
  ctx.putImageData(img, 0, 0);
}

export function paintHero(W, H) {
  const c = mk(W, H);
  const ctx = c.getContext('2d', { willReadFrequently: true });
  const r = rng(2019);
  const hy = Math.round(H * 0.5);
  const { L, nearTop } = backdrop(W, H, hy);
  const groundY = hy + H * 0.05;
  ground(L, W, H, groundY, hy);
  const img = ctx.createImageData(W, H), d = img.data;
  for (let i = 0; i < L.length; i++) { const v = L[i]; d[i * 4] = d[i * 4 + 1] = d[i * 4 + 2] = v; d[i * 4 + 3] = 255; }
  ctx.putImageData(img, 0, 0);
  const edge = new Float32Array(W);
  const nn = noise2(97);
  for (let x = 0; x < W; x++) edge[x] = groundY - H * (0.004 + 0.022 * nn(x / W * 4, 0.3, 3));
  stamp(ctx, layer(W, H, (l) => treeline(l, W, H, nearTop, r, 54, 0.45)), 0);
  stamp(ctx, layer(W, H, (l) => {
    l.fillStyle = G(40);
    l.beginPath(); l.moveTo(0, groundY + 4); for (let x = 0; x < W; x += 4) l.lineTo(x, edge[x] + H * 0.012); l.lineTo(W, groundY + 4); l.closePath(); l.fill();
    treeline(l, W, H, edge, r, 30, 1.3);
  }), W * 0.0006);
  const mist = ctx.createLinearGradient(0, groundY - H * 0.02, 0, groundY + H * 0.03);
  mist.addColorStop(0, GA(206, 0)); mist.addColorStop(0.6, GA(206, 0.32)); mist.addColorStop(1, GA(206, 0));
  ctx.fillStyle = mist; ctx.fillRect(0, groundY - H * 0.02, W, H * 0.05);
  for (let i = 0; i < 6; i++) { const x = W * (0.78 + r() * 0.2), th = H * (0.1 + r() * 0.1); fir(ctx, x, H * 0.69 + r() * H * 0.025, th, 26 + r() * 8, r, 190); }
  const cab = cabin(ctx, W, H, r);
  snowbank(ctx, cab, r);
  windowLight(ctx, cab);
  stamp(ctx, layer(W, H, (l) => smoke(l, W, H, cab, r)), W * 0.004);
  for (let i = 0; i < 3; i++) { const x = W * (0.84 + i * 0.06 + r() * 0.02), th = H * (0.26 + r() * 0.14); fir(ctx, x, H * 0.8 + r() * H * 0.04, th, 18 + r() * 8, r, 200); }
  const door = cab.P([-0.1, 0, -0.5]);
  tracks(ctx, W, H, door);
  fence(ctx, W, H);
  stamp(ctx, layer(W, H, (l) => {
    const rr = rng(88);
    for (let i = 0; i < 5; i++) {
      l.save(); l.translate(-W * 0.02, H * (0.02 + i * 0.12)); l.rotate(0.5 + i * 0.12);
      fir(l, 0, 0, W * (0.12 + rr() * 0.05), 10, rr, 0);
      l.restore();
    }
  }), W * 0.006);
  finish(ctx, W, H, 7);
  return c;
}
