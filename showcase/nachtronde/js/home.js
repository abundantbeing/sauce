import { scrub, loop } from '../kit/sauce-motion.js';
import { initExpand } from '../kit/expand.js';
import { ROUNDS, clock, mins } from '../data.js';
import { $, $$, clamp, lerp, still, C, lamp, fitCanvas, flipText, fonts, plate, bike } from './core.js';

const hero = $('.hero');
const beamsCv = $('.hero__beams'), trackCv = $('.hero__track');
const nameEl = $('#name'), nameBase = $('.name__base'), nameLit = $('.name__lit');
const lapEl = $('[data-lap]'), raceEl = $('[data-race]'), lastEl = $('[data-last]');
const lightsBtn = $('[data-lights]');
const R1 = ROUNDS[0];
const LAPS = R1.laps;
const SPEEDUP = 18;
const REAL_LAP = (R1.km / 44) * 3600;
const SIM_LAP = REAL_LAP / SPEEDUP;

const fmtRace = (s) => {
  const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), sec = s % 60;
  return h ? `${h}:${String(m).padStart(2, '0')}:${String(Math.floor(sec)).padStart(2, '0')}` : `${m}:${sec.toFixed(1).padStart(4, '0')}`;
};
const fmtLap = (s) => `${Math.floor(s / 60)}:${(s % 60).toFixed(1).padStart(4, '0')}`;

function fitName() {
  nameEl.style.removeProperty('--name-fs');
  const words = $$('.name__w', nameBase);
  const stacked = getComputedStyle(words[0]).display === 'block';
  const probe = document.createElement('span');
  probe.style.cssText = 'position:absolute;visibility:hidden;white-space:nowrap;font-size:100px;';
  nameBase.append(probe);
  const widths = stacked ? words.map((w) => { probe.textContent = w.textContent; return probe.getBoundingClientRect().width; }) : [(probe.textContent = words.map((w) => w.textContent).join(''), probe.getBoundingClientRect().width)];
  probe.remove();
  const cs = getComputedStyle(nameEl.parentElement), ns = getComputedStyle(nameEl);
  const box = nameEl.parentElement.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight) - parseFloat(ns.paddingLeft) - parseFloat(ns.paddingRight);
  const vh = innerHeight;
  const short = matchMedia('(orientation: landscape) and (max-height: 520px)').matches;
  const cap = stacked ? vh * 0.25 : short ? vh * 0.4 : vh * 0.34;
  const fs = Math.min(cap, (100 * box) / Math.max(...widths) * 0.985);
  nameEl.style.setProperty('--name-fs', fs.toFixed(2) + 'px');
}

const track = { pts: [], len: 0, finish: 0, step: 2, box: null };
function buildTrack() {
  const hr = hero.getBoundingClientRect();
  const range = document.createRange();
  range.selectNodeContents(nameBase);
  const rects = [...range.getClientRects()].filter((r) => r.width > 2);
  const nr = rects.reduce((a, r) => ({ l: Math.min(a.l, r.left), r: Math.max(a.r, r.right) }), { l: 1e9, r: -1e9 });
  const blk = nameBase.getBoundingClientRect();
  nr.t = blk.top; nr.b = blk.bottom;
  const fs = parseFloat(getComputedStyle(nameEl).fontSize);
  const ring = parseFloat(getComputedStyle(nameEl).paddingLeft) || 0;
  const padX = ring ? Math.max(14, ring - 4) : Math.min(44, Math.max(10, fs * 0.16)), padY = fs * 0.1;
  const edge = innerWidth >= 760 ? 60 : 14;
  const x0 = Math.max(edge, nr.l - hr.left - padX), x1 = Math.min(hr.width - 6, nr.r - hr.left + padX);
  const y0 = nr.t - hr.top - padY * 0.6, y1 = nr.b - hr.top + padY;
  const rad = Math.min(fs * 0.34, (y1 - y0) / 2.4, 90);
  track.box = { x0, x1, y0, y1, fs };
  const segList = [];
  const push = (f, l) => segList.push([f, l]);
  const L = (ax, ay, bx, by) => push((t) => [lerp(ax, bx, t), lerp(ay, by, t)], Math.hypot(bx - ax, by - ay));
  const A = (cx, cy, a0, a1) => push((t) => { const a = lerp(a0, a1, t); return [cx + rad * Math.cos(a), cy + rad * Math.sin(a)]; }, Math.abs(a1 - a0) * rad);
  const P = Math.PI;
  const chW = Math.min(90, (x1 - x0) * 0.08), chD = -Math.min(fs * 0.1, 22), chX = lerp(x0, x1, 0.62);
  L(x1 - rad, y1, x0 + rad, y1);
  A(x0 + rad, y1 - rad, P / 2, P);
  L(x0, y1 - rad, x0, y0 + rad);
  A(x0 + rad, y0 + rad, P, 1.5 * P);
  L(x0 + rad, y0, chX - chW, y0);
  L(chX - chW, y0, chX - chW * 0.4, y0 - chD);
  L(chX - chW * 0.4, y0 - chD, chX + chW * 0.4, y0 - chD);
  L(chX + chW * 0.4, y0 - chD, chX + chW, y0);
  L(chX + chW, y0, x1 - rad, y0);
  A(x1 - rad, y0 + rad, 1.5 * P, 2 * P);
  L(x1, y0 + rad, x1, y1 - rad);
  A(x1 - rad, y1 - rad, 0, P / 2);
  const total = segList.reduce((s, [, l]) => s + l, 0);
  const n = Math.max(40, Math.round(total / track.step));
  const step = total / n;
  const pts = [];
  let si = 0, acc = 0;
  for (let i = 0; i < n; i++) {
    const d = i * step;
    while (si < segList.length - 1 && d > acc + segList[si][1]) { acc += segList[si][1]; si++; }
    const [f, l] = segList[si];
    pts.push(f(clamp((d - acc) / (l || 1))));
  }
  track.pts = pts; track.len = total; track.step = step;
  track.finish = (x1 - x0 - 2 * rad) * 0.28;
}
const at = (s) => {
  const n = track.pts.length;
  let f = (((s % track.len) + track.len) % track.len) / track.step;
  const i = Math.floor(f) % n, j = (i + 1) % n;
  f -= Math.floor(f);
  const a = track.pts[i], b = track.pts[j];
  return [lerp(a[0], b[0], f), lerp(a[1], b[1], f), b[0] - a[0], b[1] - a[1]];
};

const towers = [
  { sx: -0.08, sy: -0.22, w: 0.23, ph: 0.0, ax: 0.30, ay: 0.20, base: 0.18 },
  { sx: 0.36, sy: -0.30, w: 0.17, ph: 1.9, ax: 0.26, ay: 0.24, base: 0.42 },
  { sx: 0.68, sy: -0.30, w: 0.20, ph: 3.6, ax: 0.26, ay: 0.22, base: 0.62 },
  { sx: 1.08, sy: -0.22, w: 0.15, ph: 5.1, ax: 0.30, ay: 0.20, base: 0.84 },
].map((t, i) => ({ ...t, on: 0, flick: 0, x: 0, y: 0, onAt: 0.12 + i * 0.13, offAt: 0 }));

const pack = [];
function makePack() {
  pack.length = 0;
  const n = innerWidth < 600 ? 9 : innerWidth < 1100 ? 11 : 14;
  const nums = [1];
  while (nums.length < n) { const k = 2 + Math.floor(Math.random() * 79); if (!nums.includes(k)) nums.push(k); }
  let gap = 0;
  for (let i = 0; i < n; i++) {
    if (i) gap += (innerWidth < 600 ? 24 : 30) + Math.random() * 12;
    pack.push({ gap, g0: gap, n: nums[i], lat: (Math.random() - 0.5) * 6, w: 0.3 + Math.random() * 0.4, ph: Math.random() * 6.28, amp: 2.5 });
  }
}

const H = { t: 0, start: performance.now(), S: 0, lap: 1, race: 0, lapT: 0, lastLap: REAL_LAP, lights: true, pointer: null, seq: still ? 99 : 0, drawn: still ? 1 : 0, roll: still ? 1 : 0, speedJit: 1 };
let beamsCtx = null, trackCtx = null, HW = 0, HH = 0;

function sizeHero() {
  fitName();
  const b = fitCanvas(beamsCv, 0.5); beamsCtx = b.ctx;
  const t = fitCanvas(trackCv, 1); trackCtx = t.ctx;
  HW = t.w; HH = t.h;
  buildTrack();
  if (!pack.length) makePack();
  if (!H.S) H.S = track.finish + 0.5;
}

function towerPos(tw, t) {
  const bx = track.box;
  const cx = lerp(bx.x0, bx.x1, tw.base), cy = (bx.y0 + bx.y1) / 2;
  const spanX = (bx.x1 - bx.x0) * tw.ax, spanY = (bx.y1 - bx.y0) * tw.ay;
  let x = cx + spanX * Math.sin(t * tw.w + tw.ph), y = cy + spanY * Math.sin(t * tw.w * 1.7 + tw.ph * 0.6);
  return [x, y];
}

function drawBeams(t) {
  const ctx = beamsCtx; if (!ctx) return;
  ctx.clearRect(0, 0, HW, HH);
  ctx.globalCompositeOperation = 'lighter';
  const spotR = Math.max(120, (track.box.y1 - track.box.y0) * 0.75);
  const wetTop = Math.min(HH - 40, track.box.y1 + 26);
  for (const tw of towers) {
    if (tw.on <= 0.01) continue;
    const sx = tw.sx * HW, sy = tw.sy * HH;
    const [x, y] = [tw.x, tw.y];
    const ang = Math.atan2(y - sy, x - sx), dist = Math.hypot(x - sx, y - sy);
    const spread = Math.atan2(spotR * 0.8, dist);
    const a = tw.on * (1 - tw.flick);
    const g = ctx.createLinearGradient(sx, sy, x, y);
    g.addColorStop(0, lamp(0));
    g.addColorStop(0.4, lamp(0.014 * a));
    g.addColorStop(1, lamp(0.045 * a));
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.lineTo(sx + Math.cos(ang - spread) * dist * 1.04, sy + Math.sin(ang - spread) * dist * 1.04);
    ctx.lineTo(sx + Math.cos(ang + spread) * dist * 1.04, sy + Math.sin(ang + spread) * dist * 1.04);
    ctx.closePath();
    ctx.fill();
    const rg = ctx.createRadialGradient(x, y, 0, x, y, spotR);
    rg.addColorStop(0, lamp(0.12 * a));
    rg.addColorStop(0.55, lamp(0.045 * a));
    rg.addColorStop(1, lamp(0));
    ctx.fillStyle = rg;
    ctx.beginPath(); ctx.ellipse(x, y, spotR, spotR * 0.8, 0, 0, Math.PI * 2); ctx.fill();
    const rx = lerp(x, sx + (x - sx) * 1.1, 0.3);
    for (let yy = wetTop, k = 0; yy < HH; yy += 6, k++) {
      const f = (yy - wetTop) / Math.max(1, HH - wetTop);
      const wob = Math.sin(t * 2.2 + k * 0.9 + tw.ph) * (4 + 10 * f);
      const half = (10 + 26 * f) * (0.6 + 0.4 * Math.sin(k * 1.7 + t * 1.3 + tw.ph));
      ctx.fillStyle = lamp(0.10 * a * (1 - f) * (1 - f));
      ctx.fillRect(rx + wob - half, yy, half * 2, 2.5);
    }
  }
  ctx.globalCompositeOperation = 'source-over';
}

function maskName() {
  const nr = nameEl.getBoundingClientRect(), hr = hero.getBoundingClientRect();
  const R = Math.max(110, (track.box.y1 - track.box.y0) * 0.62);
  const layers = towers.filter((tw) => tw.on * (1 - tw.flick) > 0.05).map((tw) => {
    const x = tw.x - (nr.left - hr.left), y = tw.y - (nr.top - hr.top);
    const a = clamp(tw.on * (1 - tw.flick));
    return `radial-gradient(${Math.round(R * 1.15)}px ${Math.round(R * 0.9)}px at ${x.toFixed(0)}px ${y.toFixed(0)}px, rgba(0,0,0,${a.toFixed(2)}) 0%, rgba(0,0,0,${(a * 0.55).toFixed(2)}) 45%, transparent 100%)`;
  });
  const m = layers.length ? layers.join(',') : 'linear-gradient(transparent, transparent)';
  nameLit.style.webkitMaskImage = m;
  nameLit.style.maskImage = m;
}

function drawTrack(dt) {
  const ctx = trackCtx; if (!ctx) return;
  ctx.clearRect(0, 0, HW, HH);
  const n = track.pts.length;
  const lightsLevel = towers.reduce((s, tw) => s + tw.on * (1 - tw.flick), 0) / 4;
  const upto = Math.floor(n * clamp(H.drawn));
  ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  ctx.strokeStyle = C.soft; ctx.lineWidth = innerWidth < 600 ? 7 : 10;
  ctx.globalAlpha = 0.55 + 0.45 * lightsLevel;
  const fi = Math.round(track.finish / track.step);
  ctx.beginPath();
  for (let k = 0; k <= upto; k++) { const p = track.pts[(fi + n - k) % n]; k ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]); }
  if (upto >= n - 1) ctx.closePath();
  ctx.stroke();
  ctx.globalAlpha = 1;
  if (H.drawn > 0.02) {
    const [fx, fy] = at(track.finish);
    const half = innerWidth < 600 ? 7 : 10;
    ctx.fillStyle = C.accent;
    ctx.fillRect(fx - 2, fy - half - 3, 4, half * 2 + 6);
  }
  if (H.roll <= 0) return;
  const rollIn = clamp(H.roll);
  const ease = 1 - Math.pow(1 - rollIn, 3);
  const small = innerWidth < 600;
  const pw = small ? 16 : 21, ph = small ? 11 : 14;
  for (let i = pack.length - 1; i >= 0; i--) {
    const r = pack[i];
    const s = H.S - r.gap * ease - (1 - ease) * i * 4;
    const [x, y, dx, dy] = at(s);
    const m = Math.hypot(dx, dy) || 1, nx = -dy / m, ny = dx / m;
    const lead = i === 0;
    ctx.globalAlpha = lead ? 1 : 0.72 + 0.28 * lightsLevel;
    plate(ctx, x + nx * r.lat, y + ny * r.lat, pw, ph, r.n, lead ? C.accent : C.ink, lead ? C.onAccent : C.bg);
  }
  ctx.globalAlpha = 1;
}

function heroStep(dt) {
  H.t += dt;
  const t = H.t;
  towers.forEach((tw, i) => {
    if (H.lights) {
      const since = t - tw.onAt;
      if (since > 0) tw.on = lerp(tw.on, 1, 0.3);
      tw.flick = since > 0 && since < 0.3 ? (Math.sin(since * 90) > 0.2 ? 0.75 : 0) : 0;
    } else {
      if (t > tw.offAt) tw.on = lerp(tw.on, 0, 0.3);
      tw.flick = 0;
    }
    if (!H.pointer || i !== H.pointerTower) {
      const [x, y] = towerPos(tw, t);
      tw.x = tw.x ? lerp(tw.x, x, 0.12) : x; tw.y = tw.y ? lerp(tw.y, y, 0.12) : y;
    } else {
      tw.x = lerp(tw.x, H.pointer[0], 0.14); tw.y = lerp(tw.y, H.pointer[1], 0.14);
    }
  });
  if (H.lights && towers[0].on > 0.2) nameLit.classList.add('is-on');
  H.drawn = clamp((t - 0.35) / 0.55);
  if (t > 0.85) {
    if (!H.rolled) { H.rolled = true; flipText(lapEl, '1', 0); flipText(raceEl, fmtRace(0), 1); flipText(lastEl, fmtLap(H.lastLap), 2); }
    H.roll = clamp((t - 0.85) / 1.2);
    const v = (track.len / SIM_LAP) * H.speedJit * (0.35 + 0.65 * clamp((t - 0.85) / 0.5));
    const before = H.S;
    H.S += v * dt;
    H.lapT += dt;
    H.race += dt * SPEEDUP;
    for (const r of pack) r.gap = r.g0 + r.amp * Math.sin(t * r.w + r.ph);
    const crossed = Math.floor((before - track.finish) / track.len) !== Math.floor((H.S - track.finish) / track.len) && before > 0;
    if (crossed) {
      H.lastLap = H.lapT * SPEEDUP;
      H.lapT = 0;
      H.speedJit = 0.97 + Math.random() * 0.06;
      H.lap += 1;
      if (H.lap > LAPS) { H.lap = 1; H.race = 0; }
      flipText(lapEl, String(H.lap), 0);
      flipText(lastEl, fmtLap(H.lastLap), 2);
    }
    H.raceTick = (H.raceTick || 0) + dt;
    if (H.raceTick > 0.1) { H.raceTick = 0; raceEl.textContent = fmtRace(H.race); }
  }
  H.frame = (H.frame || 0) + 1;
  if (innerWidth >= 760 || H.frame % 2) { drawBeams(t); maskName(); }
  drawTrack(dt);
  return true;
}

function heroStill() {
  H.t = 4; H.S = track.len * 0.3 + track.finish; H.drawn = 1; H.roll = 1; H.rolled = true;
  towers.forEach((tw, i) => { tw.on = H.lights ? 1 : 0; tw.flick = 0; const [x, y] = towerPos(tw, 1.3 + i * 0.7); tw.x = x; tw.y = y; });
  for (const r of pack) r.gap = r.g0;
  nameLit.classList.toggle('is-on', H.lights);
  lapEl.textContent = '12'; raceEl.textContent = fmtRace(11 * REAL_LAP + 41.6); lastEl.textContent = fmtLap(REAL_LAP);
  drawBeams(H.t); maskName(); drawTrack(0);
}

let heroLoop = null;
fonts.then(() => {
  sizeHero();
  if (still) { heroStill(); }
  else {
    lapEl.textContent = '0'; raceEl.textContent = '0:00.0'; lastEl.textContent = '0:00.0';
    heroLoop = loop(heroStep, { el: hero });
  }
  let rt = 0;
  new ResizeObserver(() => { clearTimeout(rt); rt = setTimeout(() => { sizeHero(); if (still) heroStill(); }, 120); }).observe(hero);
});

hero.addEventListener('pointermove', (e) => {
  if (e.pointerType !== 'mouse' || !track.box) return;
  const hr = hero.getBoundingClientRect();
  const p = [e.clientX - hr.left, e.clientY - hr.top];
  if (!H.pointer) {
    let best = 0, bd = 1e9;
    towers.forEach((tw, i) => { const d = Math.hypot(tw.x - p[0], tw.y - p[1]); if (d < bd) { bd = d; best = i; } });
    H.pointerTower = best;
  }
  H.pointer = p;
  if (still) { towers[H.pointerTower].x = p[0]; towers[H.pointerTower].y = p[1]; drawBeams(H.t); maskName(); }
});
hero.addEventListener('pointerleave', () => { H.pointer = null; });

lightsBtn.addEventListener('click', () => {
  H.lights = !H.lights;
  lightsBtn.setAttribute('aria-pressed', String(H.lights));
  $('.switch__text', lightsBtn).textContent = H.lights ? 'Lights on' : 'Lights off';
  towers.forEach((tw, i) => { if (H.lights) tw.onAt = H.t + 0.05 + i * 0.13; else tw.offAt = H.t + i * 0.14; });
  if (!H.lights) nameLit.classList.remove('is-on');
  if (still) heroStill();
});

const night = $('.night'), hours = $$('.hour'), clockEl = $('[data-clock]');
const LIGHTS_AT = mins('21:50'), START = mins('18:30'), END = mins('24:00');
let nightRaf = 0;
function nightTick() {
  nightRaf = 0;
  const line = innerHeight * 0.55;
  const tops = hours.map((h) => h.getBoundingClientRect().top);
  const times = hours.map((h) => mins(h.dataset.at));
  let m = START, now = -1;
  if (tops[0] > line) m = START;
  else {
    for (let i = 0; i < hours.length; i++) {
      if (tops[i] <= line) {
        now = i;
        const nextTop = i + 1 < hours.length ? tops[i + 1] : tops[i] + hours[i].offsetHeight;
        const nextT = i + 1 < hours.length ? times[i + 1] : END;
        const f = clamp((line - tops[i]) / Math.max(1, nextTop - tops[i]));
        m = times[i] + (i + 1 < hours.length ? f * (nextT - times[i]) : 0);
      }
    }
  }
  m = Math.round(m / 5) * 5;
  clockEl.textContent = clock(Math.min(m, END - 1 + 1) % (24 * 60));
  hours.forEach((h, i) => { h.classList.toggle('is-past', i <= now); h.classList.toggle('is-now', i === now); });
  night.classList.toggle('is-lit', m >= LIGHTS_AT);
  night.style.setProperty('--dusk', (1 - clamp((m - START) / (mins('22:05') - START))).toFixed(3));
}
if (still) {
  hours.forEach((h) => h.classList.add('is-past'));
  night.classList.add('is-lit');
  clockEl.textContent = '22:05';
} else {
  const kick = () => { if (!nightRaf) nightRaf = requestAnimationFrame(nightTick); };
  addEventListener('scroll', kick, { passive: true });
  addEventListener('resize', kick);
  nightTick();
}

const fixList = $('[data-fixtures]');
const fixSection = $('#fixtures');
const runners = new Map();
function startRunner(item) {
  const svg = $('svg', item), road = $('.circuit__road', item), dot = $('.circuit__marker', item);
  if (!road || !dot) return;
  const num = $('text', dot);
  const r = ROUNDS[+item.dataset.round];
  const len = road.getTotalLength();
  let s0 = 0, best = 1e9;
  for (let s = 0; s < len; s += 2) { const p = road.getPointAtLength(s); const d = Math.hypot(p.x - r.finish[0], p.y - r.finish[1]); if (d < best) { best = d; s0 = s; } }
  const lapSec = 3.4 * (r.km / 1.8);
  runners.set(item, { road, dot, num, len, s: s0, s0, v: len / lapSec, wait: 1.3, svg, lap: 1, laps: r.laps });
  num.textContent = '1';
}
initExpand(fixList, {
  onToggle: (item, open) => {
    if (open) { startRunner(item); fixLoop && fixLoop.wake(); }
    else runners.delete(item);
  },
});
fixList.setAttribute('data-expand-ready', '');
const openItem = $('.fix__item[data-open]', fixList);
if (openItem) startRunner(openItem);
const fixLoop = still ? null : loop((dt) => {
  if (!runners.size) return false;
  for (const r of runners.values()) {
    if (r.wait > 0) { r.wait -= dt; continue; }
    const before = (r.s - r.s0 + r.len) % r.len;
    r.s = (r.s + r.v * dt) % r.len;
    if ((r.s - r.s0 + r.len) % r.len < before) { r.lap = r.lap >= r.laps ? 1 : r.lap + 1; r.num.textContent = String(r.lap); }
    const p = r.road.getPointAtLength(r.s);
    r.dot.setAttribute('transform', `translate(${p.x.toFixed(1)} ${p.y.toFixed(1)})`);
  }
  return true;
}, { el: fixSection });

const fan = $('.fanzone'), togoEl = $('[data-togo]'), crowdCv = $('.crowd');
const crowd = { people: [], w: 0, h: 0, ctx: null, wave: -1, pack: -400, pointer: null, cheer: 0 };
function buildCrowd() {
  const c = fitCanvas(crowdCv, 1);
  crowd.ctx = c.ctx; crowd.w = c.w; crowd.h = c.h;
  const people = [];
  const roadH = c.h * 0.26, barrier = roadH + 10;
  crowd.roadH = roadH; crowd.barrier = barrier;
  const rows = innerWidth < 600 ? 5 : 6;
  for (let row = 0; row < rows; row++) {
    const y0 = barrier + 26 + row * ((c.h - barrier - 30) / rows);
    const size = 4 + row * 1.1;
    const gap = size * 3.4;
    for (let x = (row % 2) * gap * 0.5 + 6; x < c.w; x += gap * (0.75 + Math.random() * 0.6)) {
      people.push({ x, y: y0 + (Math.random() - 0.5) * size, size, lift: 0, v: 0, flag: Math.random() < 0.04, arms: Math.random() < 0.35, shade: Math.random() });
    }
  }
  crowd.people = people;
}
function crowdStep(dt) {
  const ctx = crowd.ctx; if (!ctx) return true;
  const { w, h } = crowd;
  crowd.pack += dt * w * 0.32;
  if (crowd.pack > w + 500) crowd.pack = -500 - Math.random() * 400;
  crowd.cheer = Math.max(0, crowd.cheer - dt);
  if (crowd.wave >= 0) { crowd.wave += dt * w * 0.9; if (crowd.wave > w + 200) crowd.wave = -1; }
  ctx.clearRect(0, 0, w, h);
  ctx.fillStyle = C.bg2; ctx.fillRect(0, 0, w, crowd.roadH);
  ctx.strokeStyle = C.soft; ctx.lineWidth = 2; ctx.setLineDash([14, 12]);
  ctx.beginPath(); ctx.moveTo(0, crowd.roadH * 0.5); ctx.lineTo(w, crowd.roadH * 0.5); ctx.stroke(); ctx.setLineDash([]);
  const bs = clamp(crowd.roadH / 60, 0.55, 0.95);
  crowd.crank = (crowd.crank || 0) + dt * 14;
  for (let i = 11; i >= 0; i--) {
    const lane = i % 3;
    const x = crowd.pack - i * 34 * bs - lane * 9;
    if (x < -30 || x > w + 30) continue;
    bike(ctx, x, crowd.roadH * (0.42 + lane * 0.2), bs, i === 0 ? C.accent : C.ink2, i === 0 ? C.accent : C.ink, crowd.crank + i * 1.3);
  }
  ctx.fillStyle = C.ink; ctx.fillRect(0, crowd.barrier - 3, w, 3);
  for (let x = 12; x < w; x += 46) ctx.fillRect(x, crowd.barrier - 3, 3, 14);
  for (const p of crowd.people) {
    let want = 0;
    const dPack = Math.abs(p.x - (crowd.pack - 120));
    if (dPack < 160) want = Math.max(want, 1 - dPack / 160);
    if (crowd.pointer) { const d = Math.hypot(p.x - crowd.pointer[0], p.y - crowd.pointer[1]); if (d < 130) want = Math.max(want, 1 - d / 130); }
    if (crowd.wave >= 0) { const d = Math.abs(p.x - crowd.wave); if (d < 90) want = Math.max(want, 1 - d / 90); }
    if (crowd.cheer > 0) want = Math.max(want, 0.7 + 0.3 * Math.sin(crowd.cheer * 20 + p.x * 0.05));
    const f = -380 * (p.lift - want) - 26 * p.v;
    p.v += f * dt; p.lift += p.v * dt;
    const up = p.lift * p.size * 2.2;
    const lit = clamp(p.lift);
    ctx.fillStyle = lit > 0.45 ? C.ink : p.shade > 0.55 ? C.ink3 : C.soft;
    ctx.beginPath(); ctx.arc(p.x, p.y - up, p.size * 0.62, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(p.x, p.y - up + p.size * 1.55, p.size * 1.05, p.size * 0.7, 0, Math.PI, 0); ctx.fill();
    if (p.arms && lit > 0.5) { ctx.strokeStyle = ctx.fillStyle; ctx.lineWidth = Math.max(1.5, p.size * 0.3); ctx.beginPath(); ctx.moveTo(p.x - p.size * 0.8, p.y - up + p.size); ctx.lineTo(p.x - p.size * 1.3, p.y - up - p.size * lit * 1.4); ctx.moveTo(p.x + p.size * 0.8, p.y - up + p.size); ctx.lineTo(p.x + p.size * 1.3, p.y - up - p.size * lit * 1.4); ctx.stroke(); }
    if (p.flag && lit > 0.3) { ctx.fillStyle = C.accent; ctx.fillRect(p.x + p.size * 1.3, p.y - up - p.size * 2.6, p.size * 1.6, p.size * 1.1); }
  }
  return true;
}
crowdCv.addEventListener('pointermove', (e) => { const r = crowdCv.getBoundingClientRect(); crowd.pointer = [e.clientX - r.left, e.clientY - r.top]; });
crowdCv.addEventListener('pointerleave', () => { crowd.pointer = null; });
crowdCv.addEventListener('pointerdown', (e) => { const r = crowdCv.getBoundingClientRect(); crowd.wave = Math.max(0, e.clientX - r.left - 300); });
let lastTogo = '10';
function fanTick() {
  const r = fan.getBoundingClientRect();
  const p = clamp((innerHeight * 0.8 - r.top) / Math.max(1, r.height * 0.85));
  const n = Math.round(10 - p * 10);
  const v = n <= 0 ? 'Bell' : String(n);
  if (v !== lastTogo) {
    lastTogo = v;
    flipText(togoEl, v);
    if (v === 'Bell') crowd.cheer = 1.6; else if (crowd.wave < 0) crowd.wave = 0;
  }
}
fonts.then(() => {
  buildCrowd();
  if (still) { togoEl.textContent = '3'; crowd.pack = crowd.w * 0.55; crowdStep(0); }
  else {
    loop(crowdStep, { el: crowdCv });
    let fr = 0;
    addEventListener('scroll', () => { if (!fr) fr = requestAnimationFrame(() => { fr = 0; fanTick(); }); }, { passive: true });
    fanTick();
  }
  new ResizeObserver(() => { buildCrowd(); if (still) crowdStep(0); }).observe(crowdCv);
});

