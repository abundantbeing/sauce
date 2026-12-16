import { initNav, fitText, autoContrast } from './kit/nav.js';
import { initRail } from './kit/rail.js';
import { reduced } from './kit/sauce-motion.js';
import { Print, byId, still as renderStill } from './prints.js';
import { develop } from './kit/develop.js';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const easeOut = (k) => 1 - Math.pow(1 - k, 3);
const easeIO = (k) => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2);
const still = reduced();
const fine = matchMedia('(pointer: fine)').matches;

const live = new Set();
let ticking = 0;
function tick(now) {
  ticking = 0;
  for (const t of live) {
    const k = Math.min(1, (now - t.t0) / t.ms);
    t.fn(t.ease(k));
    if (k >= 1) { live.delete(t); t.res(); }
  }
  if (live.size) ticking = requestAnimationFrame(tick);
}
function tween(ms, fn, ease = easeOut) {
  return new Promise((res) => {
    if (still) { fn(1); res(); return; }
    live.add({ t0: performance.now(), ms, fn, ease, res });
    if (!ticking) ticking = requestAnimationFrame(tick);
  });
}

const prints = new Set();
function makePrint(canvas, spec) {
  const p = new Print(canvas, spec);
  prints.add(p);
  return p;
}
let resizeT = 0;
addEventListener('resize', () => {
  clearTimeout(resizeT);
  resizeT = setTimeout(() => prints.forEach((p) => { if (p.grey) p.render(); }), 220);
});

function near(el, fn, margin = '600px 0px') {
  const io = new IntersectionObserver((es) => {
    if (es.some((e) => e.isIntersecting)) { io.disconnect(); fn(); }
  }, { rootMargin: margin });
  io.observe(el);
}

const day = window.__skarvDay;
const dayEl = $('[data-day-text]');
if (day && dayEl) dayEl.textContent = `${day.text} of daylight, so we are ${day.drawing ? 'at the drawing table' : 'out on site'}.`;

const bar = $('[data-nav]');
const minis = [];
initNav({
  root: bar,
  onOpen: () => {
    if (!minis.length) {
      $$('[data-mini]').forEach((c) => minis.push(makePrint(c, { scene: 'night', house: c.dataset.mini, dpr: 2, cap: 2e5 })));
    }
    minis.forEach(async (p, i) => {
      await p.render();
      p.set(0);
      await wait(160 + i * 40);
      tween(520, (k) => p.set(k));
    });
  },
});
$$('.panel-strip a, .panel-nav li').forEach((el, i) => el.style.setProperty('--i', i));
$('.panel-foot')?.style.setProperty('--i', 10);
const contrast = autoContrast(bar);
initRail({
  skin: 'darkroom',
  phone: 'line',
  marker: '<svg viewBox="0 0 22 30" aria-hidden="true"><rect x="1" y="1" width="20" height="28" rx="1.5" fill="currentColor"/><rect x="6" y="6" width="10" height="18" rx=".5" style="fill:var(--bg)"/><g style="fill:var(--bg)"><rect x="2.6" y="4" width="1.8" height="2.4"/><rect x="2.6" y="10" width="1.8" height="2.4"/><rect x="2.6" y="16" width="1.8" height="2.4"/><rect x="2.6" y="22" width="1.8" height="2.4"/><rect x="17.6" y="4" width="1.8" height="2.4"/><rect x="17.6" y="10" width="1.8" height="2.4"/><rect x="17.6" y="16" width="1.8" height="2.4"/><rect x="17.6" y="22" width="1.8" height="2.4"/></g></svg>',
});
fitText($('.foot-name [data-fit]'), { min: 40, max: 420 });

let settleHero;
const heroSettled = new Promise((r) => { settleHero = r; });
setTimeout(() => settleHero(), 8000);
addEventListener('scroll', function away() { if (scrollY > innerHeight * 0.4) { settleHero(); removeEventListener('scroll', away); } }, { passive: true });
const hero = $('.hero');
const sheetIn = $('.sheet-in', hero);
const tray = $('.tray', hero);
const surface = $('.bath-surface', hero);
const heroMail = $('.mail-hero');
const again = $('[data-expose]');
const DEV_MS = 3200;
let api = null, fallback = 0, stirs = [];
const stage = (s) => { hero.dataset.stage = s; };

function bakedPrint() {
  return new Promise((res) => {
    const i = new Image();
    i.onload = () => res(i);
    i.onerror = () => res(null);
    i.src = $('.sheet-img', hero).currentSrc || 'brand/hero-print.jpg';
  });
}

function paintPrint() {
  const w = sheetIn.offsetWidth || 640;
  const W = Math.round(Math.min(2400, Math.max(720, w * Math.min(2, devicePixelRatio || 1))));
  const H = Math.round(W / 1.5);
  return new Promise((resolve) => {
    let settled = false;
    const finish = (img) => { if (!settled) { settled = true; clearTimeout(late); resolve(img); } };
    const late = setTimeout(() => bakedPrint().then(finish), 2600);
    const fromBlob = (blob) => { const i = new Image(); i.onload = () => finish(i); i.onerror = () => bakedPrint().then(finish); i.src = URL.createObjectURL(blob); };
    const onMain = () => import('./heroprint.js').then(({ paintHero }) => paintHero(W, H).toBlob((b) => (b ? fromBlob(b) : bakedPrint().then(finish)), 'image/jpeg', 0.92)).catch(() => bakedPrint().then(finish));
    if (typeof Worker === 'undefined' || typeof OffscreenCanvas === 'undefined') { setTimeout(onMain, 40); return; }
    try {
      const wk = new Worker(new URL('./heroworker.js', import.meta.url), { type: 'module' });
      wk.onmessage = ({ data }) => { wk.terminate(); if (data.blob) fromBlob(data.blob); else onMain(); };
      wk.onerror = () => { wk.terminate(); onMain(); };
      wk.postMessage({ w: W, h: H });
    } catch (e) { onMain(); }
  });
}

function quadOf() {
  return [0, 1, 2, 3].map((i) => { const r = $(`.q${i}`, sheetIn).getBoundingClientRect(); return [r.left, r.top]; });
}
function toSheet(x, y) {
  const [[x0, y0], [x1, y1], [x2, y2], [x3, y3]] = quadOf();
  const dx1 = x1 - x2, dx2 = x3 - x2, dy1 = y1 - y2, dy2 = y3 - y2, sx = x0 - x1 + x2 - x3, sy = y0 - y1 + y2 - y3;
  const den = dx1 * dy2 - dx2 * dy1 || 1e-6;
  const g = (sx * dy2 - dx2 * sy) / den, h = (dx1 * sy - sx * dy1) / den;
  const a = x1 - x0 + g * x1, b = x3 - x0 + h * x3, c = x0, d = y1 - y0 + g * y1, e = y3 - y0 + h * y3, f = y0;
  const A = e - f * h, B = c * h - b, C = b * f - c * e, D = f * g - d, E = a - c * g, F = c * d - a * f, G = d * h - e * g, Hh = b * g - a * h, I = a * e - b * d;
  const w = G * x + Hh * y + I;
  return [(A * x + B * y + C) / w, (D * x + E * y + F) / w];
}

function stir(u, v, amount) {
  if (!api) return;
  api.agitate(clamp(u), clamp(v), amount);
  surface.classList.remove('is-stirred');
  void surface.offsetWidth;
  surface.classList.add('is-stirred');
}
function rock() {
  tray.classList.remove('is-rocking');
  void tray.offsetWidth;
  tray.classList.add('is-rocking');
}

function lightsOn() {
  settleHero();
  clearTimeout(fallback);
  stirs.forEach(clearTimeout);
  if (api) api.lights(true);
  stage('lit');
  hero.dataset.named = '';
  hero.dataset.lit = '';
  sheetIn.classList.add('is-marked');
  setTimeout(() => {
    hero.dataset.landed = '';
    heroMail.classList.add('is-marked');
    again.disabled = false;
  }, still ? 0 : 520);
}

function developRun() {
  api.play();
  stirs = [
    setTimeout(() => { rock(); stir(0.22, 0.7, 0.9); }, 500),
    setTimeout(() => { rock(); stir(0.74, 0.32, 0.8); }, 1400),
    setTimeout(() => { stir(0.48, 0.56, 0.6); }, 2300),
  ];
  clearTimeout(fallback);
  fallback = setTimeout(() => { if (api && !api.state.done) { api.set(1); lightsOn(); } }, DEV_MS + 9000);
}

async function firstLight() {
  if (still) { stage('lit'); hero.dataset.named = ''; lightsOn(); return; }
  stage('dark');
  const t0 = performance.now();
  const print = paintPrint();
  await wait(320);
  stage('safe');
  setTimeout(() => { hero.dataset.named = ''; }, 650);
  const img = await print;
  if (!img) { lightsOn(); return; }
  api = develop(sheetIn, { image: img, duration: DEV_MS, lightsOn: true, safelight: 0.85, autoplay: false, onDone: lightsOn });
  if ('lit' in hero.dataset) { api.set(1); api.lights(true); return; }
  await wait(Math.max(0, 600 - (performance.now() - t0)));
  developRun();
}
firstLight();
addEventListener('keydown', function skip(e) {
  if (e.key !== 'Tab') return;
  removeEventListener('keydown', skip);
  if ('lit' in hero.dataset) return;
  if (api) api.set(1);
  lightsOn();
});

again.addEventListener('click', async () => {
  if (!api || again.disabled) return;
  again.disabled = true;
  delete hero.dataset.lit;
  sheetIn.classList.remove('is-marked');
  stage('dark');
  sheetIn.classList.add('is-fresh');
  await wait(260);
  api.lights(false);
  api.set(0);
  stage('safe');
  sheetIn.classList.remove('is-fresh');
  await wait(700);
  developRun();
});

if (!still) {
  const view = $('.bath-view', hero);
  let lastStir = 0, lx = 0, ly = 0;
  const handAt = (e, amount) => {
    const [u, v] = toSheet(e.clientX, e.clientY);
    if (u < -0.04 || u > 1.04 || v < -0.04 || v > 1.04) return;
    stir(u, v, amount);
  };
  view.addEventListener('pointerdown', (e) => { e.stopPropagation(); handAt(e, 1); }, true);
  if (fine) view.addEventListener('pointermove', (e) => {
    const now = performance.now();
    const dist = Math.hypot(e.clientX - lx, e.clientY - ly);
    if (now - lastStir < 110 || dist < 14) return;
    const speed = dist / Math.max(16, now - lastStir) * 1000;
    lastStir = now; lx = e.clientX; ly = e.clientY;
    handAt(e, Math.min(0.55, 0.12 + speed / 4000));
  });
}

const sheet = $('[data-sheet-root]');
const frames = $$('.frame', sheet);
const wprint = $('.wprint');
const wpCanvas = $('canvas', wprint);
const wp = makePrint(wpCanvas, { scene: 'night', house: 'alvik', dpr: 2, cap: 1.6e6 });
const LABEL = { night: 'night view', elevation: 'façade', section: 'section', plan: 'plan' };
const framePrints = new Map();
const narrow = matchMedia('(max-width: 1023px)');
const workBody = $('.work-body');

function cap(s) { return s.charAt(0).toUpperCase() + s.slice(1); }

function fill(h, scene) {
  $('.wprint-name', wprint).textContent = h.name;
  $('[data-f="place"]', wprint).textContent = `${h.place}, ${h.year}`;
  $('[data-f="area"]', wprint).textContent = `${h.area} m²`;
  $('[data-f="volume"]', wprint).textContent = `${h.volume} m³`;
  $('[data-f="pitch"]', wprint).textContent = `${h.pitch}°`;
  $('[data-f="timber"]', wprint).textContent = cap(h.timber);
  $('[data-f="text"]', wprint).textContent = h.text;
  wpCanvas.setAttribute('aria-label', `${h.name}, ${LABEL[scene]}`);
}

function place(frame) {
  if (narrow.matches) frame.closest('.sheet-strip').after(wprint);
  else if (wprint.parentElement !== workBody) workBody.append(wprint);
}

let picking = 0;
async function pick(frame, fromUser) {
  const id = ++picking;
  frames.forEach((f) => f.setAttribute('aria-pressed', String(f === frame)));
  const h = byId(frame.dataset.house), scene = frame.dataset.scene;
  if (fromUser) place(frame);
  if (wp.grey) await tween(220, (k) => wp.set(1 - k));
  if (id !== picking) return;
  wp.spec.scene = scene; wp.spec.house = h.id; wp.w = 0;
  fill(h, scene);
  await wp.render();
  wp.set(0);
  if (id !== picking) return;
  await tween(1100, (k) => wp.set(k), easeIO);
}
frames.forEach((f) => f.addEventListener('click', () => pick(f, true)));
narrow.addEventListener('change', () => place(frames.find((f) => f.getAttribute('aria-pressed') === 'true') || frames[0]));

near(sheet, async () => {
  await heroSettled;
  wp.render().then(() => wp.set(still ? 1 : 0));
  frames.forEach((f) => framePrints.set(f, makePrint($('canvas', f), { scene: f.dataset.scene, house: f.dataset.house, dpr: 2, cap: 1.4e5 })));
  for (const p of framePrints.values()) { await p.render(); p.set(still ? 1 : 0); }
  const io = new IntersectionObserver((es) => {
    if (!es[0].isIntersecting) return;
    io.disconnect();
    [...framePrints.values()].forEach((p, i) => setTimeout(() => tween(620, (k) => p.set(k)), i * 40));
    setTimeout(() => tween(1200, (k) => wp.set(k), easeIO), 500);
  }, { threshold: 0.2 });
  io.observe(sheet);
}, '900px 0px');

$$('[data-pick]').forEach((a) => a.addEventListener('click', () => {
  const f = frames.find((x) => x.dataset.house === a.dataset.pick && x.dataset.scene === 'night');
  if (f) setTimeout(() => pick(f, true), 60);
}));

if (fine) {
  const loupe = $('.loupe', sheet), lc = $('canvas', loupe), lctx = lc.getContext('2d');
  const Z = 2.5, big = new Map();
  let cur = null, px = 0, py = 0, x = 0, y = 0, vx = 0, vy = 0, z = 1, on = false, raf = 0, last = 0, hideT = 0, S = 0, dpr = 1;
  const source = (f) => {
    const w = Math.round(f.getBoundingClientRect().width * Z * Math.min(2, devicePixelRatio || 1));
    let s = big.get(f);
    if (!s || Math.abs(s.w - w) > w * 0.08) {
      s = { w, c: null };
      big.set(f, s);
      s.p = renderStill(f.dataset.scene, f.dataset.house, w, Math.round(w / 1.5)).then((c) => { s.c = c; wake(); });
    }
    return s;
  };
  const size = () => {
    dpr = Math.min(2, devicePixelRatio || 1);
    S = Math.round(loupe.offsetWidth * dpr);
    if (lc.width !== S) { lc.width = S; lc.height = S; }
  };
  const draw = () => {
    lctx.fillStyle = '#0E0807';
    lctx.fillRect(0, 0, S, S);
    if (!cur) return;
    const r = cur.getBoundingClientRect(), s = big.get(cur);
    const k = z * dpr, cx = x - r.left, cy = y - r.top;
    lctx.fillStyle = '#F1E9DC';
    lctx.fillRect(S / 2 - cx * k, S / 2 - cy * k, r.width * k, r.height * k);
    if (s && s.c) lctx.drawImage(s.c, S / 2 - cx * k, S / 2 - cy * k, r.width * k, r.height * k);
  };
  const place = () => {
    const sr = sheet.getBoundingClientRect(), half = loupe.offsetWidth / 2;
    const lxp = clamp(x, sr.left + half * 0.4, sr.right - half * 0.4) - sr.left - half;
    const lyp = clamp(y, sr.top + half * 0.4, sr.bottom - half * 0.4) - sr.top - half;
    loupe.style.setProperty('--lx', `${lxp.toFixed(1)}px`);
    loupe.style.setProperty('--ly', `${lyp.toFixed(1)}px`);
  };
  const step = (now) => {
    raf = 0;
    const dt = Math.min(0.04, (now - (last || now)) / 1000 || 0.016);
    last = now;
    const K = 340, D = 2 * Math.sqrt(K) * 0.82;
    vx += ((px - x) * K - vx * D) * dt; x += vx * dt;
    vy += ((py - y) * K - vy * D) * dt; y += vy * dt;
    z += ((on ? Z : 1) - z) * Math.min(1, dt * 16);
    place();
    draw();
    const moving = Math.abs(px - x) + Math.abs(py - y) > 0.3 || Math.abs(vx) + Math.abs(vy) > 2 || Math.abs((on ? Z : 1) - z) > 0.01;
    if (moving) raf = requestAnimationFrame(step); else last = 0;
  };
  function wake() { if (!raf) raf = requestAnimationFrame(step); }
  sheet.addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse' && e.pointerType !== 'pen') return;
    const f = e.target.closest && e.target.closest('.frame');
    px = e.clientX; py = e.clientY;
    if (f) {
      clearTimeout(hideT);
      if (!on) { size(); x = px; y = py; vx = vy = 0; z = 1; }
      if (f !== cur) { cur = f; source(f); }
      on = true;
      sheet.classList.add('is-looking');
    } else if (on) {
      clearTimeout(hideT);
      hideT = setTimeout(() => { on = false; sheet.classList.remove('is-looking'); wake(); }, 140);
    }
    wake();
  });
  sheet.addEventListener('pointerleave', () => { clearTimeout(hideT); on = false; sheet.classList.remove('is-looking'); wake(); });
  const warm = () => {
    const todo = frames.filter((f) => !big.has(f));
    if (!todo.length) return;
    source(todo[0]).p.then(() => (window.requestIdleCallback || setTimeout)(warm, { timeout: 600 }));
  };
  sheet.addEventListener('pointerenter', () => { size(); warm(); }, { once: true });
}

const cutTrack = $('.cut-track'), cutPrint = $('.cut-print'), cutLine = $('.cut-line');
const callouts = $$('.callouts li');
const AT = [0.37, 0.43, 0.5, 0.56, 0.63];
const elev = makePrint($('.cut-elev'), { scene: 'elevation', house: 'kvamskogen', dpr: 2, cap: 2e6 });
const sect = makePrint($('.cut-sect'), { scene: 'section', house: 'kvamskogen', dpr: 2, cap: 2e6 });
let offset = 0, scrollCut = 0.5;
function setCut(v) {
  const c = clamp(v, 0.03, 0.97);
  cutPrint.style.setProperty('--cut', c.toFixed(4));
  cutLine.setAttribute('aria-valuenow', String(Math.round(c * 100)));
  cutLine.setAttribute('aria-valuetext', c < 0.34 ? 'Mostly façade' : c > 0.66 ? 'Mostly section' : 'Half section, half façade');
  let now = -1;
  callouts.forEach((li, i) => { const on = c >= AT[i]; li.classList.toggle('on', on); if (on) now = i; });
  callouts.forEach((li, i) => li.classList.toggle('now', i === Math.max(0, now)));
}
function cutFromScroll() {
  if (still) return;
  const r = cutTrack.getBoundingClientRect();
  const p = clamp(-r.top / Math.max(1, r.height - innerHeight));
  scrollCut = 0.18 + p * 0.68;
  setCut(scrollCut + offset);
}
near(cutTrack, async () => {
  await Promise.all([elev.render(), sect.render()]);
  elev.set(still ? 1 : 0); sect.set(still ? 1 : 0);
  const io = new IntersectionObserver((es) => {
    if (!es[0].isIntersecting) return;
    io.disconnect();
    tween(1400, (k) => { elev.set(k); sect.set(k); }, easeIO);
  }, { threshold: 0.3 });
  io.observe(cutPrint);
});
setCut(still ? 0.5 : 0.18);
let cutRaf = 0;
addEventListener('scroll', () => { if (!cutRaf) cutRaf = requestAnimationFrame(() => { cutRaf = 0; cutFromScroll(); }); }, { passive: true });
cutFromScroll();
{
  let drag = false;
  const at = (e) => {
    const r = $('.cut-elev').getBoundingClientRect();
    offset = clamp((e.clientX - r.left) / r.width) - (still ? 0.5 : scrollCut);
    setCut((still ? 0.5 : scrollCut) + offset);
  };
  cutLine.addEventListener('pointerdown', (e) => { drag = true; cutLine.setPointerCapture(e.pointerId); at(e); });
  cutLine.addEventListener('pointermove', (e) => { if (drag) at(e); });
  const end = () => { drag = false; };
  cutLine.addEventListener('pointerup', end);
  cutLine.addEventListener('pointercancel', end);
  cutLine.addEventListener('keydown', (e) => {
    const base = still ? 0.5 : scrollCut;
    const d = { ArrowLeft: -0.04, ArrowDown: -0.04, ArrowRight: 0.04, ArrowUp: 0.04, PageDown: -0.2, PageUp: 0.2 }[e.key];
    if (e.key === 'Home') offset = 0.03 - base;
    else if (e.key === 'End') offset = 0.97 - base;
    else if (d) offset = clamp(base + offset + d, 0.03, 0.97) - base;
    else return;
    e.preventDefault();
    setCut(base + offset);
  });
}

const mTrack = $('.m-track');
const STRIP_VIEW = { ang: -36, eye: 1.4, lookY: 2.6, fov: 34, tx: 0.54, ty: 0.84, span: 0.66 };
const bands = $$('.band').map((b) => makePrint($('canvas', b), { scene: b.dataset.mode, house: 'utne', dpr: 1.5, cap: 1.5e6, opt: { view: STRIP_VIEW } }));
const steps = $$('.steps li');
let bandsReady = false;
function strip() {
  if (!bandsReady) return;
  let p = 1;
  if (!still) { const r = mTrack.getBoundingClientRect(); p = clamp((-r.top + innerHeight * 0.35) / Math.max(1, r.height - innerHeight * 0.65)); }
  const x = 0.5 + p * 5;
  bands.forEach((b, i) => { const d = still ? 1 : Math.max(0.14, clamp((x - i) * 1.1)); if (Math.abs(d - b.dev) > 0.004) b.set(d); });
  const cur = still ? 4 : clamp(Math.floor(x), 0, 4);
  steps.forEach((li, i) => { li.classList.toggle('on', still || i <= cur); li.classList.toggle('now', i === cur); });
}
near(mTrack, async () => {
  for (const b of bands) { await b.render(); b.set(0.14); }
  bandsReady = true;
  strip();
});
steps[0]?.classList.add('on', 'now');
let stripRaf = 0;
addEventListener('scroll', () => { if (!stripRaf) stripRaf = requestAnimationFrame(() => { stripRaf = 0; strip(); }); }, { passive: true });

$$('.studio [data-print]').forEach((c, i) => {
  const p = makePrint(c, { scene: c.dataset.print, house: c.dataset.house || 'studio', dpr: 2, cap: 1.4e6 });
  near(c, async () => {
    await p.render();
    p.set(still ? 1 : 0);
    const io = new IntersectionObserver((es) => {
      if (!es[0].isIntersecting) return;
      io.disconnect();
      setTimeout(() => tween(i === 0 ? 2200 : 1500, (k) => p.set(k), easeIO), i === 0 ? 0 : (i - 1) * 160);
    }, { threshold: 0.35 });
    io.observe(c);
  }, '800px 0px');
});

const door = $('.door');
const finalPaper = $('.final-paper');
const finalMail = $('.mail-xl');
const fp = makePrint($('canvas', finalPaper), { scene: 'day', house: 'oystese', dpr: 2, cap: 2e6, tint: 0.5 });
if (!still) { door.classList.remove('lit'); door.classList.add('is-dark'); door.dataset.ground = 'dark'; }
near(door, async () => {
  await fp.render();
  if (still) { fp.set(1, 0, 0); finalPaper.classList.add('is-marked'); finalMail.classList.add('is-marked'); return; }
  fp.set(0, 0, 0.5);
  const io = new IntersectionObserver(async (es) => {
    if (!es[0].isIntersecting) return;
    io.disconnect();
    door.classList.add('lit');
    door.classList.remove('is-dark');
    door.dataset.ground = 'light';
    contrast && contrast.update();
    await tween(2600, (k) => fp.set(k, 0, 0.5 * (1 - Math.min(1, k * 1.6))), easeIO);
    finalPaper.classList.add('is-marked');
    await wait(380);
    finalMail.classList.add('is-marked');
  }, { threshold: 0.22 });
  io.observe(door);
}, '900px 0px');
