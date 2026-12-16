import { loop } from '../kit/sauce-motion.js';
import { $, clamp, lerp, still, C, lamp, fitCanvas, flipText, fonts, bike } from './core.js';

export function initFinish() {
const scene = $('[data-finish]'), finCv = $('.finish__pack'), finFig = $('[data-finish-fig]');
const flagSvg = $('.flag'), cloth = $('.flag__cloth'), flagGround = $('.flag__ground'), flagChecks = $('.flag__checks');
const footer = $('#finish');
function flagPath(t, amp) {
  const W = 104, Hh = 54, cols = 8, rows = 4, x0 = 6, y0 = 6;
  const off = (x) => amp * Math.sin(x * 0.09 - t * 9) * (x / W);
  const pt = (x, y) => [x0 + x, y0 + y + off(x)];
  let ground = '', checks = '';
  const top = [], bot = [];
  for (let x = 0; x <= W; x += 8) { top.push(pt(x, 0)); bot.push(pt(x, Hh)); }
  ground = 'M' + top.map((p) => p.map((v) => v.toFixed(1)).join(' ')).join(' L') + ' L' + bot.reverse().map((p) => p.map((v) => v.toFixed(1)).join(' ')).join(' L') + ' Z';
  const cw = W / cols, ch = Hh / rows;
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    if ((r + c) % 2) continue;
    const a = pt(c * cw, r * ch), b = pt((c + 1) * cw, r * ch), d = pt((c + 1) * cw, (r + 1) * ch), e = pt(c * cw, (r + 1) * ch);
    checks += `M${a[0].toFixed(1)} ${a[1].toFixed(1)} L${b[0].toFixed(1)} ${b[1].toFixed(1)} L${d[0].toFixed(1)} ${d[1].toFixed(1)} L${e[0].toFixed(1)} ${e[1].toFixed(1)} Z`;
  }
  flagGround.setAttribute('d', ground);
  flagChecks.setAttribute('d', checks);
}
flagPath(0, 0);

const F = { ctx: null, w: 0, h: 0, t: 0, phase: 'idle', riders: [], pools: [1, 1, 1, 1], last: -1e9, finishX: 0, crowd: [] };
function sizeFinish() {
  const c = fitCanvas(finCv, 1); F.ctx = c.ctx; F.w = c.w; F.h = c.h;
  const fr = flagSvg.getBoundingClientRect(), sr = scene.getBoundingClientRect();
  F.finishX = fr.left - sr.left + 6;
  F.road = [F.h * 0.42, F.h * 0.8];
  F.bs = innerWidth < 600 ? 0.62 : innerWidth < 1100 ? 0.78 : 0.92;
  F.crowd = [];
  for (let x = 6; x < F.w; x += 15 + Math.random() * 8) F.crowd.push({ x, y: F.h - 18 - Math.random() * 12, lift: 0, v: 0, s: 4 + Math.random() * 2 });
}
function resetRiders() {
  const n = innerWidth < 600 ? 9 : 16;
  F.riders = [];
  const lanes = 4, top = F.road[0] + 30 * F.bs, bottom = F.road[1] - 4;
  for (let i = 0; i < n; i++) F.riders.push({ x: -60 - i * (22 + Math.random() * 20) * F.bs - (i > 0 ? 60 : 0), lane: lerp(top, bottom, ((i * 3 + 1) % lanes) / (lanes - 1)), v: 0, top: 1 + Math.random() * 0.06 - i * 0.004, done: false });
}
function drawFinish(dt) {
  const ctx = F.ctx; if (!ctx) return;
  const { w, h } = F;
  ctx.clearRect(0, 0, w, h);
  ctx.globalCompositeOperation = 'lighter';
  [0.14, 0.38, 0.62, 0.86].forEach((fx, i) => {
    const a = F.pools[i]; if (a <= 0.01) return;
    const x = fx * w, y = (F.road[0] + F.road[1]) / 2, R = Math.max(140, w * 0.16);
    const g = ctx.createRadialGradient(x, y, 0, x, y, R);
    g.addColorStop(0, lamp(0.10 * a)); g.addColorStop(1, lamp(0));
    ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(x, y, R, R * 0.55, 0, 0, Math.PI * 2); ctx.fill();
  });
  ctx.globalCompositeOperation = 'source-over';
  ctx.fillStyle = C.ink;
  ctx.fillRect(0, F.road[0], w, 3); ctx.fillRect(0, F.road[1], w, 3);
  const sq = 9;
  for (let y = F.road[0] + 3, r = 0; y < F.road[1]; y += sq, r++) for (let c = 0; c < 2; c++) {
    ctx.fillStyle = (r + c) % 2 ? C.ink : C.bg;
    ctx.fillRect(F.finishX - sq + c * sq, y, sq, Math.min(sq, F.road[1] - y));
  }
  const order = F.riders.map((r, i) => i).sort((a, b) => F.riders[a].lane - F.riders[b].lane);
  for (const i of order) {
    const r = F.riders[i];
    if (r.x < -40 || r.x > w + 60) continue;
    r.crank = (r.crank || i) + dt * (6 + r.v * 0.03);
    const lead = i === 0;
    bike(ctx, r.x - 16 * F.bs, r.lane, F.bs, lead ? C.accent : C.ink2, lead ? C.accent : C.ink, r.crank);
  }
  for (const p of F.crowd) {
    const want = F.phase === 'cheer' ? 0.6 + 0.4 * Math.sin(F.t * 16 + p.x * 0.07) : F.phase === 'sprint' ? clamp(1 - Math.abs(p.x - (F.riders[0]?.x || -999)) / 200) : 0;
    const f = -380 * (p.lift - want) - 26 * p.v; p.v += f * dt; p.lift += p.v * dt;
    const up = p.lift * 9;
    ctx.fillStyle = p.lift > 0.4 ? C.ink : C.ink3;
    ctx.beginPath(); ctx.arc(p.x, p.y - up, p.s * 0.62, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(p.x, p.y - up + p.s * 1.55, p.s * 1.05, p.s * 0.7, 0, Math.PI, 0); ctx.fill();
  }
}
function finishStep(dt) {
  F.t += dt;
  if (F.phase === 'sprint') {
    let leader = F.riders[0];
    F.riders.forEach((r, i) => {
      const vmax = F.w * 0.55 * r.top;
      r.v = Math.min(vmax, r.v + F.w * 0.5 * dt);
      r.x += r.v * dt;
      if (!r.done && r.x >= F.finishX) { r.done = true; if (i === 0) crossed(); }
    });
    flagPath(F.t, F.flagAmp); F.flagAmp = Math.max(0, F.flagAmp - dt * 3.5);
    if (F.riders.every((r) => r.x > F.w + 70)) { F.phase = 'cheer'; F.cheerT = 0; }
    void leader;
  } else if (F.phase === 'cheer') {
    F.cheerT += dt;
    flagPath(F.t, F.flagAmp); F.flagAmp = Math.max(0, F.flagAmp - dt * 3);
    F.pools = F.pools.map((a, i) => (F.cheerT > 0.8 + i * 0.35 ? Math.max(0.18, a - dt * 2.2) : a));
    if (F.cheerT > 3.2) { F.phase = 'done'; }
  }
  drawFinish(dt);
  return F.phase !== 'done' && F.phase !== 'idle';
}
function crossed() {
  flipText(finFig, 'Finish');
  scene.classList.add('is-flagged');
  footer.classList.add('is-lit-name');
  F.flagAmp = 9;
}
let finLoop = null;
function runFinish() {
  if (performance.now() - F.last < 9000) return;
  F.last = performance.now();
  sizeFinish(); resetRiders();
  F.pools = [1, 1, 1, 1]; F.t = 0; F.phase = 'sprint'; F.flagAmp = 0;
  scene.classList.remove('is-flagged');
  finFig.textContent = 'Bell';
  if (!finLoop) finLoop = loop(finishStep, { el: scene });
  else finLoop.wake();
}
fonts.then(() => {
  sizeFinish();
  if (still) {
    finFig.textContent = 'Finish'; scene.classList.add('is-flagged'); footer.classList.add('is-lit-name');
    F.pools = [0.18, 0.18, 0.18, 1]; F.phase = 'still'; resetRiders(); F.riders.forEach((r, i) => { r.x = F.finishX + 50 + (F.riders.length - i) * 30 * F.bs; });
    drawFinish(0);
    return;
  }
  resetRiders();
  drawFinish(0);
  new IntersectionObserver((es) => { if (es[0].isIntersecting) runFinish(); }, { threshold: 0.5 }).observe(scene);
  const nameIO = new IntersectionObserver((es) => { if (es[0].isIntersecting) { nameIO.disconnect(); setTimeout(() => footer.classList.add('is-lit-name'), 700); } }, { threshold: 0.6 });
  nameIO.observe($('.fitname'));
  new ResizeObserver(() => { sizeFinish(); if (F.phase === 'done' || F.phase === 'idle') drawFinish(0); }).observe(scene);
});
}
