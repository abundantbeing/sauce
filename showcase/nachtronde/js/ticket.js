import { ROUNDS, RACES, SPOTS } from '../data.js';
import { $, $$, clamp, lerp, still, SPRING, flipText, fonts } from './core.js';
import { loop } from '../kit/sauce-motion.js';

export function initTicket(wrap) {
  const form = $('[data-ticket-form]');
  const ticket = $('[data-ticket]', wrap), main = $('[data-main]', ticket), stub = $('[data-stub]', ticket);
  const afterEl = $('[data-after]', wrap), tearBtn = $('[data-tear]', ticket), untearBtn = $('[data-untear]', wrap);
  const T = (k) => $(`[data-t="${k}"]`, ticket);
  if (!form || !main || !stub) return;
  let price = 32;
  form.addEventListener('submit', (e) => e.preventDefault());

  const state = () => { const f = new FormData(form); return { mode: f.get('mode'), race: f.get('race'), spot: f.get('spot'), round: f.get('round') }; };
  function rollPrice(to) {
    const el = T('price');
    const from = price; price = to;
    const show = (v) => { el.textContent = to === 0 && v < 0.5 ? 'Free' : `€${Math.round(v)}`; };
    if (still || from === to) { show(to); return; }
    const t0 = performance.now(), d = 520;
    const tick = (now) => { const t = clamp((now - t0) / d), e = 1 - Math.pow(1 - t, 3); show(lerp(from, to, e)); if (t < 1) requestAnimationFrame(tick); else show(to); };
    requestAnimationFrame(tick);
  }
  function render(changed) {
    const s = state();
    $('[data-for="ride"]', form).hidden = s.mode !== 'ride';
    $('[data-for="watch"]', form).hidden = s.mode !== 'watch';
    const all = s.round === 'all';
    const r = all ? null : ROUNDS[+s.round];
    let what, round, course, start, arrive, cost, stubText;
    if (s.mode === 'ride') {
      const race = RACES[s.race];
      what = `Rider entry, ${race.name === "Women's" ? "women's race" : race.name.toLowerCase()}`;
      round = all ? 'All six Fridays, 4 June to 13 August' : `${r.date}, ${r.place}`;
      course = all ? 'Six circuits, 1.2 to 2.4 km' : `${r.street}, ${r.km} km, ${r.lapsBy[s.race]} laps`;
      start = all ? (s.race === 'elite' ? 'At each night’s lighting-up time' : 'Set by each night’s lighting-up time') : r.times[s.race];
      arrive = all ? `Sign on at the tent beside the line. You need ${race.licence}.` : `Sign on from ${r.times.barriers} at the tent beside the line. You need ${race.licence}.`;
      cost = all ? race.entry * 5 : race.entry;
      stubText = `${race.name}, ${all ? 'all six' : r.short}`;
    } else {
      const spot = SPOTS[s.spot];
      what = spot.name;
      round = all ? 'All six Fridays, 4 June to 13 August' : `${r.date}, ${r.place}`;
      course = spot.where;
      start = all ? 'Fixed-gear from early evening' : `First race ${r.times.fixed}, elite ${r.times.elite}`;
      arrive = spot.price === 0 ? 'No ticket needed. This one is a reminder.' : all ? 'Gates open when the barriers go across.' : `Gates open at ${r.times.barriers}.`;
      cost = all ? spot.price * 5 : spot.price;
      stubText = `${s.spot === 'stand' ? 'Grandstand' : s.spot === 'fanzone' ? 'Fan zone' : 'Barriers'}, ${all ? 'all six' : r.short}`;
    }
    const set = (k, v, i) => (changed ? flipText(T(k), v, i) : (T(k).textContent = v));
    set('what', what, 0); set('round', round, 1); set('course', course, 2); set('start', start, 3); set('arrive', arrive, 4); set('stub', stubText, 5);
    rollPrice(cost);
    if (changed && !still) ticket.animate([{ transform: 'translate3d(0,-10px,0)' }, { transform: 'none' }], { duration: 600, easing: SPRING });
    requestAnimationFrame(shape);
  }

  const NOTCH = 14, OVER = 6;
  let jag = [], torn = false, busy = false;
  const stacked = () => getComputedStyle(ticket).gridTemplateColumns.split(' ').length < 2;
  function makeJag(len) {
    let seed = 249;
    const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    jag = [];
    for (let d = 0; d <= len + 4; d += 3 + rnd() * 2.5) jag.push([d, (rnd() - 0.5) * 5]);
  }
  const arc = (cx, cy, a0, a1, n = 6) => Array.from({ length: n + 1 }, (_, i) => { const a = lerp(a0, a1, i / n); return [cx + NOTCH * Math.cos(a), cy + NOTCH * Math.sin(a)]; });
  const poly = (pts) => `polygon(${pts.map(([x, y]) => `${x.toFixed(1)}px ${y.toFixed(1)}px`).join(', ')})`;
  function seam(len, off) {
    if (!torn) return [[NOTCH, off], [len - NOTCH, off]];
    if (!jag.length || jag[jag.length - 1][0] < len) makeJag(len);
    const pts = jag.filter(([d]) => d > NOTCH && d < len - NOTCH).map(([d, j]) => [d, off + j]);
    return [[NOTCH, off], ...pts, [len - NOTCH, off]];
  }
  const P = Math.PI;
  function shape() {
    const mw = main.offsetWidth, mh = main.offsetHeight, sw = stub.offsetWidth, sh = stub.offsetHeight;
    if (!stacked()) {
      const H = Math.max(mh, sh), cut = mw - OVER / 2, so = OVER / 2;
      const s = seam(H, 0);
      main.style.clipPath = poly([[0, 0], ...arc(cut, 0, P, P / 2), ...s.map(([d, j]) => [cut + j, d]), ...arc(cut, H, -P / 2, -P), [0, H]]);
      stub.style.clipPath = poly([[sw, 0], [sw, H], ...arc(so, H, 0, -P / 2), ...s.slice().reverse().map(([d, j]) => [so + j, d]), ...arc(so, 0, P / 2, 0)]);
    } else {
      const W = Math.max(mw, sw), cut = mh - OVER / 2, so = OVER / 2;
      const s = seam(W, 0);
      main.style.clipPath = poly([[0, 0], [W, 0], ...arc(W, cut, -P / 2, -P), ...s.slice().reverse().map(([d, j]) => [d, cut + j]), ...arc(0, cut, 0, -P / 2)]);
      stub.style.clipPath = poly([...arc(0, so, P / 2, 0), ...s.map(([d, j]) => [d, so + j]), ...arc(W, so, P, P / 2), [W, sh], [0, sh]]);
    }
  }

  const S = { x: 0, y: 0, a: 0, vx: 0, vy: 0, va: 0 };
  let tearLoop = null, phase = 'rest', land = { x: 0, y: 0, a: 0 }, hinge = null, base = null, bounced = false, settle = 0;
  const rad = (d) => (d * P) / 180;
  function apply() {
    stub.style.transform = `translate3d(${S.x.toFixed(2)}px, ${S.y.toFixed(2)}px, 0) rotate(${S.a.toFixed(3)}deg)`;
  }
  function measure() {
    stub.style.transform = 'none';
    const tr = ticket.getBoundingClientRect(), sr = stub.getBoundingClientRect();
    const w = sr.width, h = sr.height;
    const c = { x: sr.left - tr.left + w / 2, y: sr.top - tr.top + h / 2 };
    const st = stacked();
    const gap = st ? 40 : 30;
    const la = st ? 0 : 90;
    const lw = st ? w : h, lh = st ? h : w;
    const lx = st ? c.x + 6 : Math.min(tr.width - lw / 2 - 4, Math.max(lw / 2, c.x - (lw - w) / 2 - 8));
    const ly = tr.height + gap + lh / 2;
    base = { c, w, h, st };
    land = { x: lx - c.x, y: ly - c.y, a: la, lh, gap };
    wrap.style.setProperty('--land', `${Math.round(gap + lh)}px`);
    hinge = st ? { x: w / 2, y: -h / 2, to: -8 } : { x: -w / 2, y: h / 2, to: 14 };
    apply();
  }
  function swing(a) {
    const r = rad(a), hx = hinge.x, hy = hinge.y;
    const rx = -hx * Math.cos(r) + hy * Math.sin(r), ry = -hx * Math.sin(r) - hy * Math.cos(r);
    return { x: hx + rx, y: hy + ry };
  }
  function lowest(a) { const r = rad(a); return Math.abs((base.w / 2) * Math.sin(r)) + Math.abs((base.h / 2) * Math.cos(r)); }
  function step(dt) {
    if (phase === 'peel') {
      S.va += (-260 * (S.a - hinge.to) - 18 * S.va) * dt;
      S.a += S.va * dt;
      const o = swing(S.a); S.x = o.x; S.y = o.y;
      settle += dt;
      if (settle > 0.2 && Math.abs(S.a - hinge.to) < Math.abs(hinge.to) * 0.25) {
        phase = 'fall';
        S.vx = (land.x - S.x) * 3.4; S.vy = -60; S.va = S.va * 0.4 + (hinge.to > 0 ? 160 : 60);
      }
    } else if (phase === 'fall' || phase === 'bounce') {
      S.vy += 2600 * dt;
      S.vx += ((land.x - S.x) * 16 - S.vx * 4) * dt;
      S.va += (-60 * (S.a - land.a) - 9 * S.va) * dt;
      S.x += S.vx * dt; S.y += S.vy * dt; S.a += S.va * dt;
      const floor = base.c.y + land.y + land.lh / 2;
      const bottom = base.c.y + S.y + lowest(S.a);
      if (bottom >= floor && S.vy > 0) {
        S.y -= bottom - floor;
        if (!bounced && S.vy > 260) { S.vy = -S.vy * 0.28; S.va *= 0.5; bounced = true; phase = 'bounce'; }
        else { phase = 'settle'; S.vy = 0; }
      }
    } else if (phase === 'settle') {
      S.va += (-200 * (S.a - land.a) - 24 * S.va) * dt; S.a += S.va * dt;
      S.vx += (-200 * (S.x - land.x) - 24 * S.vx) * dt; S.x += S.vx * dt;
      S.y = land.y - (lowest(S.a) - land.lh / 2);
      if (Math.abs(S.a - land.a) < 0.05 && Math.abs(S.va) < 0.5 && Math.abs(S.x - land.x) < 0.3) { Object.assign(S, { x: land.x, y: land.y, a: land.a, vx: 0, vy: 0, va: 0 }); phase = 'down'; }
    } else if (phase === 'back') {
      settle += dt;
      const t = clamp(settle / 0.7), e = 1 - Math.pow(1 - t, 3) + Math.sin(t * P) * 0.06;
      S.x = lerp(back.x, 0, e); S.y = lerp(back.y, 0, e); S.a = lerp(back.a, 0, e);
      if (t >= 1) { Object.assign(S, { x: 0, y: 0, a: 0 }); phase = 'rest'; whole(); }
    }
    apply();
    if (phase === 'down') { busy = false; stub.style.willChange = 'auto'; return false; }
    return phase !== 'rest';
  }
  let back = null;
  function jolt() {
    if (still) return;
    main.animate([{ transform: `translate3d(${stacked() ? 0 : -7}px, ${stacked() ? -5 : 0}px, 0)` }, { transform: 'none' }], { duration: 600, easing: SPRING });
  }
  function tear() {
    if (torn || busy) return;
    torn = true; busy = true; bounced = false; settle = 0;
    ticket.classList.add('is-torn'); wrap.classList.add('is-torn');
    measure(); makeJag(Math.max(main.offsetWidth, main.offsetHeight) + 20); shape();
    afterEl.hidden = false;
    tearBtn.setAttribute('aria-disabled', 'true');
    tearBtn.textContent = 'Stub torn off';
    untearBtn.focus({ preventScroll: true });
    if (still) { Object.assign(S, { x: land.x, y: land.y, a: land.a }); apply(); busy = false; return; }
    stub.style.willChange = 'transform';
    Object.assign(S, { x: 0, y: 0, a: 0, vx: 0, vy: 0, va: 0 });
    phase = 'peel';
    jolt();
    if (!tearLoop) tearLoop = loop(step, { el: wrap }); else tearLoop.wake();
  }
  function whole() {
    torn = false; busy = false;
    ticket.classList.remove('is-torn'); wrap.classList.remove('is-torn');
    stub.style.transform = ''; stub.style.willChange = 'auto';
    Object.assign(S, { x: 0, y: 0, a: 0, vx: 0, vy: 0, va: 0 });
    afterEl.hidden = true;
    tearBtn.removeAttribute('aria-disabled');
    tearBtn.textContent = 'Take this ticket';
    shape();
  }
  function untear(animate = true) {
    if (!torn) return;
    if (!animate || still || phase === 'peel' || phase === 'fall' || phase === 'bounce') { phase = 'rest'; whole(); return; }
    back = { x: S.x, y: S.y, a: S.a }; settle = 0; phase = 'back'; busy = true;
    afterEl.hidden = true; wrap.classList.remove('is-torn');
    stub.style.willChange = 'transform';
    if (!tearLoop) tearLoop = loop(step, { el: wrap }); else tearLoop.wake();
    tearBtn.focus({ preventScroll: true });
  }
  tearBtn.addEventListener('click', () => (torn ? null : tear()));
  untearBtn.addEventListener('click', () => untear(true));
  form.addEventListener('change', () => { untear(false); render(true); });

  const pick = (v) => { const input = form.querySelector(`input[name="round"][value="${v}"]`); if (input) { input.checked = true; untear(false); render(true); } };
  $$('[data-pick-round]').forEach((a) => a.addEventListener('click', () => pick(a.dataset.pickRound)));
  const q = new URLSearchParams(location.search).get('round');
  if (q !== null && /^([0-5]|all)$/.test(q)) form.querySelector(`input[name="round"][value="${q}"]`).checked = true;

  render(false);
  fonts.then(shape);
  let rt = 0;
  new ResizeObserver(() => { clearTimeout(rt); rt = setTimeout(() => {
    shape();
    if (torn && phase === 'down') { measure(); Object.assign(S, { x: land.x, y: land.y, a: land.a }); apply(); }
  }, 80); }).observe(wrap);
}
