import { loop, countTo, offscreen } from '../kit/sauce-motion.js';
import { initExpand } from '../kit/expand.js';
import { ROUNDS, ROUTE_1, clock, mins } from '../data.js';
import { $, $$, clamp, lerp, still, fonts } from './core.js';

const onView = (el, fn, o = {}) => {
  if (still || !('IntersectionObserver' in window)) { fn(); return; }
  const io = new IntersectionObserver((es) => { if (es[0].isIntersecting) { io.disconnect(); fn(); } }, { threshold: o.threshold ?? 0.35, rootMargin: o.margin || '0px' });
  io.observe(el);
};
let scrollers = [];
let sRaf = 0;
const onScroll = (fn) => {
  scrollers.push(fn);
  if (scrollers.length === 1) {
    const kick = () => { if (!sRaf) sRaf = requestAnimationFrame(() => { sRaf = 0; scrollers.forEach((f) => f()); }); };
    addEventListener('scroll', kick, { passive: true }); addEventListener('resize', kick);
  }
  fn();
};
function along(path, [x, y], step = 1) {
  const len = path.getTotalLength();
  let best = 0, bd = 1e9;
  for (let s = 0; s <= len; s += step) { const p = path.getPointAtLength(s); const d = (p.x - x) ** 2 + (p.y - y) ** 2; if (d < bd) { bd = d; best = s; } }
  return best;
}
const place = (g, p) => g.setAttribute('transform', `translate(${p.x.toFixed(1)} ${p.y.toFixed(1)})`);

function nextRound() {
  const el = $('[data-next-round]'); if (!el) return;
  const now = Date.now();
  const i = ROUNDS.findIndex((r) => new Date(r.iso).getTime() + 90 * 60000 > now);
  if (i < 0) { $('[data-next-in]').textContent = 'Series over'; return; }
  const r = ROUNDS[i], days = Math.ceil((new Date(r.iso).getTime() - now) / 86400000);
  el.textContent = String(i + 1);
  $('[data-next-place]').textContent = r.place;
  $('[data-next-in]').textContent = days > 1 ? `${days} days` : days === 1 ? 'Tomorrow' : 'Tonight';
}
function startSheet() {
  $$('.rnd').forEach((li) => onView(li, () => li.classList.add('is-drawn'), { threshold: 0.4 }));
}

function scale() {
  const svg = $('.scale__svg'); if (!svg) return;
  const roads = $$('.scale__road', svg), mkBox = $('.scale__markers', svg), form = $('[data-scale-form]');
  const ruler = $('.scale__ruler', svg);
  const counts = $$('[data-scale-laps]');
  const items = roads.map((road, i) => {
    const r = ROUNDS[i], len = road.getTotalLength(), b = road.getBBox();
    return { road, r, len, b, mk: null, s: 0, laps: 0, s0: along(road, r.finish, 2) };
  });
  const u = Math.min(...items.map((it) => Math.min(300 / (it.b.width * it.r.km / it.len), 190 / (it.b.height * it.r.km / it.len))));
  items.forEach((it, i) => {
    const k = (u * it.r.km) / it.len;
    const cx = it.b.x + it.b.width / 2, cy = it.b.y + it.b.height / 2;
    it.k = k; it.cx = cx; it.cy = cy;
    it.road.setAttribute('transform', `translate(200 120) scale(${k.toFixed(4)}) translate(${-cx.toFixed(1)} ${-cy.toFixed(1)})`);
    const g = document.createElementNS('http://www.w3.org/2000/svg', 'g');
    g.setAttribute('class', 'scale__mk');
    g.innerHTML = `<rect x="-10" y="-8" width="20" height="16" rx="1.5"/><text y="4.5" text-anchor="middle">${i + 1}</text>`;
    mkBox.append(g); it.mk = g; it.s = it.s0;
  });
  const half = u * 0.5;
  $$('path', ruler)[0].setAttribute('d', `M20 244 H${(20 + half).toFixed(1)}`);
  $$('path', ruler)[1].setAttribute('d', `M20 238 V250 M${(20 + half).toFixed(1)} 238 V250`);
  $('text', ruler).setAttribute('x', (20 + half / 2).toFixed(1));
  const pos = (it) => {
    const p = it.road.getPointAtLength(it.s);
    return { x: 200 + (p.x - it.cx) * it.k, y: 120 + (p.y - it.cy) * it.k };
  };
  const pick = () => {
    const v = +new FormData(form).get('scale');
    items.forEach((it, i) => { it.road.classList.toggle('is-on', i === v); it.mk.classList.toggle('is-on', i === v); });
    const on = items[v]; on.road.parentNode.append(on.road); mkBox.append(on.mk);
  };
  form.addEventListener('change', pick);
  form.addEventListener('submit', (e) => e.preventDefault());
  pick();
  items.forEach((it) => place(it.mk, pos(it)));
  if (still) return;
  const KM_S = 44 / 3600 * 60;
  loop((dt) => {
    for (const [i, it] of items.entries()) {
      const before = (it.s - it.s0 + it.len) % it.len;
      it.s = (it.s + (KM_S * dt * it.len) / it.r.km) % it.len;
      if ((it.s - it.s0 + it.len) % it.len < before) { it.laps++; counts[i].textContent = `${it.laps} lap${it.laps === 1 ? '' : 's'}`; }
      place(it.mk, pos(it));
    }
    return true;
  }, { el: svg });
}

function bibs() {
  $$('[data-bib]').forEach((bib) => {
    const sp = { a: 0, v: 0 };
    let run = null, lastX = null;
    const step = (dt) => {
      sp.v += (-140 * sp.a - 5 * sp.v) * dt; sp.a += sp.v * dt;
      bib.style.setProperty('--sw', `${sp.a.toFixed(2)}deg`);
      return Math.abs(sp.a) > 0.02 || Math.abs(sp.v) > 0.02;
    };
    const push = (dv) => { sp.v = clamp(sp.v + dv, -160, 160); if (!run) run = loop(step, { el: bib }); else run.wake(); };
    if (still) return;
    bib.addEventListener('pointermove', (e) => {
      if (e.pointerType !== 'mouse') return;
      if (lastX !== null) push((e.clientX - lastX) * 1.6);
      lastX = e.clientX;
    });
    bib.addEventListener('pointerleave', () => { lastX = null; });
    bib.addEventListener('pointerdown', () => push(70));
    bib.addEventListener('focus', () => push(45));
    onView(bib, () => setTimeout(() => push(30 + Math.random() * 30), Math.random() * 400));
  });
}

function routeHero() {
  const fig = $('[data-route-hero]'); if (!fig) return;
  const road = $('.route__road', fig), mk = $('.route__marker', fig), num = $('text', mk), lapEl = $('[data-route-lap]');
  const len = road.getTotalLength();
  const R = { draw: 0, s: 0, lap: 1, wait: 0 };
  const show = () => { road.style.setProperty('--draw', (1 - R.draw).toFixed(4)); place(mk, road.getPointAtLength(R.s)); };
  if (still) { R.draw = 1; R.s = len * 0.42; R.lap = 12; num.textContent = '12'; lapEl.textContent = '12'; show(); return; }
  num.textContent = '1';
  const LAP_S = 6.2;
  fonts.then(() => loop((dt) => {
    if (R.wait > 0) { R.wait -= dt; return true; }
    R.s += (len / LAP_S) * dt;
    if (R.draw < 1) R.draw = Math.min(1, R.s / len);
    if (R.s >= len) {
      R.s -= len; R.lap = R.lap >= 30 ? 1 : R.lap + 1;
      num.textContent = String(R.lap); lapEl.textContent = String(R.lap);
    }
    show();
    return true;
  }, { el: fig }));
  show();
}

function lap() {
  const box = $('[data-corners]'); if (!box) return;
  const map = $('[data-lap-map]'), road = $('.route__road', map), mk = $('.route__marker', map), num = $('text', mk);
  const distEl = $('[data-lap-dist]'), dots = $$('[data-corner-dot]', map), rows = $$('.corner', box);
  const len = road.getTotalLength();
  const M_PER = 1800 / len;
  const at = ROUTE_1.corners.map((c) => along(road, c.pt, 1));
  at[0] = 0;
  rows.forEach((row, i) => { $('[data-corner-at]', row).innerHTML = `${Math.round((at[i] * M_PER) / 10) * 10}&nbsp;m`; });
  num.textContent = '1';
  const set = (s, now) => {
    place(mk, road.getPointAtLength(clamp(s, 0, len - 0.01)));
    road.style.setProperty('--draw', (1 - s / len).toFixed(4));
    distEl.textContent = String(Math.round((s * M_PER) / 10) * 10);
    rows.forEach((r, i) => { r.classList.toggle('is-past', i <= now); r.classList.toggle('is-now', i === now); });
    dots.forEach((d, i) => { d.classList.toggle('is-past', i <= now); d.classList.toggle('is-now', i === now); });
  };
  if (still) { set(len * 0.999, rows.length - 1); rows.forEach((r) => r.classList.add('is-past')); return; }
  onScroll(() => {
    const line = innerHeight * 0.55;
    const tops = rows.map((r) => r.getBoundingClientRect().top);
    let now = -1, s = 0;
    for (let i = 0; i < rows.length; i++) {
      if (tops[i] > line) break;
      now = i;
      const nextTop = i + 1 < rows.length ? tops[i + 1] : tops[i] + rows[i].offsetHeight;
      const nextAt = i + 1 < rows.length ? at[i + 1] : len;
      const f = clamp((line - tops[i]) / Math.max(1, nextTop - tops[i]));
      s = at[i] + f * (nextAt - at[i]);
    }
    set(now < 0 ? 0 : s, now);
  });
}

function evening() {
  const ev = $('[data-evening]'); if (!ev) return;
  const now = $('[data-evening-now]'), clk = $('[data-evening-clock]'), what = $('[data-evening-what]');
  const bars = $$('.evening__race', ev);
  const span = 330, t0 = mins('18:30');
  const read = (m) => {
    now.style.setProperty('--now', (m / span).toFixed(4));
    clk.textContent = clock(t0 + Math.round(m / 5) * 5);
    let w = m < 30 ? 'Barriers across, sign-on open' : 'Between races';
    bars.forEach((b) => {
      const a = +b.style.getPropertyValue('--a'), z = +b.style.getPropertyValue('--b');
      const on = m >= a && m <= z; b.classList.toggle('is-now', on);
      if (on) w = `${b.dataset.race} racing`;
    });
    if (m > 289) w = 'Podium, then the barriers come down';
    what.textContent = w;
  };
  if (still) { read(215); return; }
  onScroll(() => {
    const r = ev.getBoundingClientRect();
    const p = clamp((innerHeight * 0.9 - r.top) / (innerHeight * 0.75));
    read(p * span);
  });
}

function watch() {
  const form = $('[data-watch-form]'); if (!form) return;
  const svg = $('.route--watch'), road = $('.route__road', svg), spot = $('[data-spot-path]', svg), note = $('[data-watch-note]');
  const len = road.getTotalLength();
  const draw = () => {
    const k = new FormData(form).get('spot'), sp = ROUTE_1.spots[k];
    let a = along(road, sp.from, 1), b = along(road, sp.to, 1);
    if (b <= a) b += len;
    const pts = [];
    for (let s = a; s <= b; s += 3) { const p = road.getPointAtLength(s % len); pts.push(`${p.x.toFixed(1)} ${p.y.toFixed(1)}`); }
    const e = road.getPointAtLength(b % len); pts.push(`${e.x.toFixed(1)} ${e.y.toFixed(1)}`);
    spot.setAttribute('d', 'M' + pts.join(' L'));
    note.textContent = sp.note;
    if (!still) spot.animate([{ strokeDashoffset: 1 }, { strokeDashoffset: 0 }], { duration: Math.min(1400, 300 + (b - a) * 1.2), easing: 'cubic-bezier(.16,1,.3,1)' });
  };
  form.addEventListener('change', draw);
  form.addEventListener('submit', (e) => e.preventDefault());
  draw();
}

function riderNight() {
  const sec = $('[data-rnight]'); if (!sec) return;
  const track = $('[data-rn-track]', sec), steps = $$('.rstep', track), clk = $('[data-rn-clock]', sec);
  const lane = $('.rnight__lane', sec);
  const wide = matchMedia('(min-width: 760px)');
  const size = () => {
    if (!wide.matches) { sec.removeAttribute('data-pinned'); sec.style.removeProperty('--rn-h'); return; }
    sec.setAttribute('data-pinned', '');
    const travel = Math.max(0, track.scrollWidth - innerWidth + 40);
    sec.style.setProperty('--rn-h', `${Math.round(innerHeight + travel * 1.1)}px`);
    sec._travel = travel;
  };
  const tick = () => {
    let p;
    if (sec.hasAttribute('data-pinned')) {
      const r = sec.getBoundingClientRect();
      p = clamp(-r.top / Math.max(1, r.height - innerHeight));
      track.style.setProperty('--rn-x', `${(-p * sec._travel).toFixed(1)}px`);
      lane.style.setProperty('--rn', p.toFixed(4));
    }
    const line = sec.hasAttribute('data-pinned') ? innerWidth * 0.55 : innerHeight * 0.6;
    let now = -1;
    steps.forEach((s, i) => { const b = s.getBoundingClientRect(); if ((sec.hasAttribute('data-pinned') ? b.left : b.top) <= line) now = i; });
    steps.forEach((s, i) => { s.classList.toggle('is-past', i <= now); s.classList.toggle('is-now', i === now); });
    clk.textContent = steps[Math.max(0, now)].dataset.at;
  };
  if (still) { steps.forEach((s) => s.classList.add('is-past')); size(); tick(); return; }
  size();
  wide.addEventListener('change', () => { size(); tick(); });
  addEventListener('resize', size);
  onScroll(tick);
}

const PART_NOTES = {
  cog: 'One fixed cog on the rear hub, no freewheel: the pedals turn whenever the wheel does, and the legs are the brake.',
  brakes: 'No brakes at all, front or back, and no brake levers left on the bars. Riders slow by resisting the pedals.',
  ring: 'A single chainring. Gears up to 50 by 15 are allowed; the commissaire counts the teeth if a gear looks big.',
  bars: 'Drop bars with both plugs in, or the bike goes back to the car. Bar ends must be closed.',
  pedals: 'Clipless pedals or straps, and enough clearance to pedal through a corner at speed without the pedal touching the road.',
};
function bikeCheck() {
  const form = $('[data-part-form]'); if (!form) return;
  const note = $('[data-part-note]'), parts = $$('.tb__part');
  const show = () => {
    const k = new FormData(form).get('part');
    parts.forEach((p) => p.classList.toggle('is-on', p.dataset.part === k));
    note.textContent = PART_NOTES[k];
  };
  form.addEventListener('change', show);
  form.addEventListener('submit', (e) => e.preventDefault());
  show();
}

function figures() {
  $$('[data-count]').forEach((td) => countTo(td, +td.dataset.count, { duration: 1100, format: (v) => `€${Math.round(v).toLocaleString('en-GB')}` }));
}

function lapBoard() {
  const box = $('[data-lapboard]'); if (!box) return;
  const n = $('[data-lapboard-n]', box), btn = $('[data-lapboard-flip]', box), note = $('[data-lapboard-note]', box);
  let left = 5;
  const NOTES = {
    4: 'Four to go. The free lap is closed: a rider who stops now is out.',
    3: 'Three to go. The bunch strings out along the quay.',
    2: 'Two to go. Lapped riders are pulled at the line now, not later.',
    1: 'One card left. Next time over the line, the bell.',
    0: 'The bell: the last lap. Nobody is pulled after this.',
    5: 'The marshal flips one card each time the leaders cross the line.',
  };
  btn.addEventListener('click', () => {
    left = left === 0 ? 5 : left - 1;
    n.textContent = left === 0 ? 'Bell' : String(left);
    box.classList.toggle('is-bell', left === 0);
    note.textContent = NOTES[left];
    btn.textContent = left === 0 ? 'Start again' : 'Flip the card';
    if (!still) { n.classList.remove('is-flip'); void n.offsetWidth; n.classList.add('is-flip'); }
  });
}

export function initPages() {
  offscreen(document, { selector: '[data-moment], [data-route-hero]' });
  nextRound(); startSheet(); scale(); bibs();
  routeHero(); lap(); evening(); watch();
  riderNight(); bikeCheck(); figures(); lapBoard();
  const faq = $('[data-faq]');
  if (faq) { initExpand(faq); faq.setAttribute('data-expand-ready', ''); }
}
