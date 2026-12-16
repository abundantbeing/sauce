import { initNav, autoContrast, fitText } from './nav.js';
import { initRail, initStrip } from './rail.js';
import { reveal, attract, loop, reduced } from './motion.js';
import { ORIGINS, HOURS, DAYS, FLIGHTS, beanTemp, rateOfRise, stageAt, beanColour, euro, lisbonNow, hhmm } from './data.js';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const clamp01 = v => Math.max(0, Math.min(1, v));
const smooth = v => { const t = clamp01(v); return t * t * (3 - 2 * t); };
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const wide = () => matchMedia('(min-width: 1080px) and (min-aspect-ratio: 5/4)').matches;
const short = o => o.country === 'Timor-Leste' ? 'Timor' : o.country;

const page = document.documentElement;
const header = $('[data-nav]');
const heroEl = $('.hero');
const shelfEl = $('.shelf');
const roastEl = $('.roast');
const slot = $('.tin-slot');
const mast = $('.mast');
const subject = $('[data-hero-subject]');

const BEAN = '<svg viewBox="-12 -12 24 24" aria-hidden="true"><ellipse rx="10.5" ry="7.6" fill="currentColor"/><path d="M-8 1.4C-3.8 -3 3.8 3.9 8 -1.3" fill="none" stroke="var(--bg)" stroke-width="1.9" stroke-linecap="round"/></svg>';

const nav = initNav({ root: header, hide: false });
autoContrast(header);
const rail = initRail({ skin: 'seamless', marker: BEAN, roll: true });
$$('[data-scroll="strip"]').forEach(el => { const list = el.querySelector('.shelf-list'); if (list && matchMedia('(max-width: 899px)').matches) initStrip(list); });
fitText($('[data-fit-foot]'), { max: 420 });

function dateOf(iso) { const [y, m, d] = iso.split('-').map(Number); return new Date(Date.UTC(y, m - 1, d)); }
function weekday(iso) { return DAYS[dateOf(iso).getUTCDay()]; }
function longDate(iso) { const d = dateOf(iso); return `${DAYS[d.getUTCDay()]} ${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]}`; }
function daysSince(iso) { return Math.round((dateOf(lisbonNow().date) - dateOf(iso)) / 86400000); }
function minSec(t) { const s = Math.round(t * 60); return `${Math.floor(s / 60)} min ${String(s % 60).padStart(2, '0')} s`; }
function clock(t) { const s = Math.round(t * 60); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; }
const cap = s => s[0].toUpperCase() + s.slice(1);
const shortFarm = o => o.farm.replace(/ (cooperative|factory)$/, '').replace(/^(Finca|Sítio) /, '');
function roastedLine(o) {
  const n = daysSince(o.roasted);
  const ago = n <= 0 ? 'today' : n === 1 ? 'yesterday' : `${n} days ago`;
  return `Roasted ${longDate(o.roasted)}, ${ago}`;
}

function fillText(scope, o) {
  const set = (k, v) => $$(`[data-o="${k}"]`, scope).forEach(el => { el.textContent = v; });
  set('country', o.country);
  set('region', o.region);
  set('farm', o.farm);
  set('altitude', `${o.altitude.toLocaleString('en-GB')} m`);
  set('process', o.process);
  set('notes', cap(o.notes.join(', ')));
  set('roasted', roastedLine(o));
}

function fillRoast(o) {
  const set = (k, v) => $$(`[data-o="${k}"]`, roastEl).forEach(el => { el.textContent = v; });
  const c = o.curve;
  set('roastDay', weekday(o.roasted));
  set('roastStory', `The ${shortFarm(o)} lot went into Andorinha’s 5 kg drum at ${c.charge} °C on ${longDate(o.roasted)}. First crack came at ${minSec(c.fc[0])}, and the beans left the drum at ${minSec(c.drop[0])}, at ${c.drop[1]} °C.`);
  set('curveCap', `Bean temperature through the ${o.country} roast, from the charge at ${c.charge} °C to the drop at ${c.drop[1]} °C after ${minSec(c.drop[0])}.`);
}

const PAPER = [['bg', '--bg'], ['bg2', '--bg-2'], ['bg3', '--bg-3'], ['floor', '--floor'], ['ink', '--ink'], ['ink2', '--ink-2'], ['ink3', '--ink-3'], ['soft', '--soft'], ['accent', '--accent'], ['accentInk', '--accent-ink'], ['onAccent', '--on-accent']];
const COPY = ['--bg', '--bg-2', '--bg-3', '--floor', '--ink', '--ink-2', '--ink-3', '--rule', '--rule-soft', '--soft', '--accent', '--accent-ink', '--on-accent', '--focus', '--tin'];

function paperOn(section, o) {
  const s = section.style, p = o.paper;
  for (const [k, v] of PAPER) s.setProperty(v, p[k]);
  s.setProperty('--rule', p.ink);
  s.setProperty('--rule-soft', p.soft);
  s.setProperty('--focus', p.ink);
  s.setProperty('--tin', o.tin);
  if (headerGround && section.contains(headerGround)) followGround(true);
  retintRail();
}

function rollPaper(section, o, done) {
  const wipe = $(':scope > .paper-wipe', section);
  if (section._wipeEnd) section._wipeEnd();
  if (reduced() || !wipe) { done(); return; }
  wipe.style.setProperty('--wipe', o.paper.bg);
  wipe.classList.remove('go');
  void wipe.offsetWidth;
  wipe.classList.add('go');
  let over = false;
  const finish = () => { if (over) return; over = true; section._wipeEnd = null; done(); wipe.classList.remove('go'); };
  section._wipeEnd = finish;
  wipe.addEventListener('transitionend', finish, { once: true });
  setTimeout(finish, 900);
}

let headerGround = null;
function paletteAt(y) {
  const x = Math.round(innerWidth / 2);
  for (const n of document.elementsFromPoint(x, Math.max(0, Math.min(innerHeight - 1, y)))) {
    if (header.contains(n) || n.closest('[data-nav-sheet], .rail, .tin-fly')) continue;
    return n.closest('[data-palette]') || page;
  }
  return page;
}
function followGround(force) {
  const r = header.getBoundingClientRect();
  const a = paletteAt(r.top + 2), b = paletteAt(r.bottom - 2);
  const g = a === b ? a : (headerGround || a);
  if (g === headerGround && !force) return;
  headerGround = g;
  const cs = getComputedStyle(g);
  for (const t of COPY) { const v = cs.getPropertyValue(t).trim(); if (v) header.style.setProperty(t, v); }
  updateHand();
}

const RAIL_TOKENS = ['--bg', '--bg-2', '--bg-3', '--ink', '--ink-2', '--ink-3', '--rule', '--rule-soft', '--accent', '--accent-ink', '--on-accent'];
function retintRail() {
  if (!rail) return;
  const rr = rail.el.getBoundingClientRect();
  const at = document.elementsFromPoint(Math.max(0, rr.left - 2), innerHeight / 2).find(n => !rail.el.contains(n) && !header.contains(n));
  const from = at && at.closest('section, footer, header, main, [data-ground]');
  if (!from) return;
  const cs = getComputedStyle(from), rs = rail.el.style;
  if (rs.getPropertyValue('--bg') === cs.getPropertyValue('--bg').trim() && rs.getPropertyValue('--accent') === cs.getPropertyValue('--accent').trim()) return;
  for (const t of RAIL_TOKENS) { const v = cs.getPropertyValue(t).trim(); if (v) rs.setProperty(t, v); }
}

const picks = { hero: 0, tins: 0, roast: 0 };
let lastPick = 'hero';
let hand = 0;
function updateHand() {
  const where = headerGround === heroEl ? 'hero' : headerGround === shelfEl ? 'tins' : lastPick;
  const i = picks[where];
  if (i === hand && document.body.dataset.handReady) return;
  hand = i;
  document.body.dataset.handReady = '1';
  const o = ORIGINS[i];
  $$('[data-tag="short"]').forEach(el => { el.textContent = short(o); });
  $$('[data-tag="price"]').forEach(el => { el.textContent = euro(o.price); });
  $$('[data-buy]').forEach(b => {
    b.setAttribute('aria-label', `Add a tin of ${o.country}, 250 g, ${euro(o.price)}, to the bag`);
    b.style.setProperty('--tag-tin', o.tin);
  });
  $$('[data-add="hand"] [data-tag-line]').forEach(el => {
    el.textContent = el.closest('.panel') ? `Add a tin of ${o.country}, ${euro(o.price)}` : `Add a tin of ${o.country} to the bag`;
  });
}

function setRadios(group, i) {
  $$('[data-pick]', group).forEach(b => {
    const on = +b.dataset.pick === i;
    b.setAttribute('aria-checked', String(on));
    b.tabIndex = on ? 0 : -1;
  });
}
function radioKeys(group, choose) {
  group.addEventListener('keydown', e => {
    const k = e.key;
    if (!['ArrowRight', 'ArrowLeft', 'ArrowDown', 'ArrowUp', 'Home', 'End'].includes(k)) return;
    e.preventDefault();
    const n = ORIGINS.length, cur = +($('[aria-checked="true"]', group) || { dataset: { pick: 0 } }).dataset.pick;
    const next = k === 'Home' ? 0 : k === 'End' ? n - 1 : (cur + (k === 'ArrowRight' || k === 'ArrowDown' ? 1 : -1) + n) % n;
    choose(next);
    $(`[data-pick="${next}"]`, group).focus();
  });
}

let stage = null;
let lastTurn = performance.now() + 2600, chosen = false;
const heroPicker = $('.hero-picker');
function pickHero(i, opts = {}) {
  if (i === picks.hero && !opts.force) return;
  const prev = picks.hero, n = ORIGINS.length;
  const dir = opts.auto ? 1 : ((i - prev + n) % n <= n / 2 ? 1 : -1);
  if (!opts.auto) { lastTurn = performance.now(); chosen = true; }
  picks.hero = i;
  if (!opts.auto) lastPick = 'hero';
  const o = ORIGINS[i];
  fillText(heroEl, o);
  setRadios(heroPicker, i);
  updateHand();
  swing(opts.auto ? 26 : 60);
  rollPaper(heroEl, o, () => { paperOn(heroEl, o); stage && stage.setPalette({ shadow: o.paper.ink, bounce: o.paper.bg }); });
  stage && stage.swap(() => stage.model.setOrigin(o), dir);
  if (!stage) $('.stage-poster').hidden = i !== 0;
}
$$('[data-pick]', heroPicker).forEach(b => b.addEventListener('click', () => pickHero(+b.dataset.pick)));
radioKeys(heroPicker, pickHero);

function pickShelf(i, opts = {}) {
  if (i === picks.tins && !opts.force) return;
  picks.tins = i;
  lastPick = 'tins';
  const o = ORIGINS[i];
  fillText(shelfEl, o);
  $$('.tin-card', shelfEl).forEach(b => b.setAttribute('aria-pressed', String(+b.dataset.pick === i)));
  $('[data-add="tins"] [data-tag-line]').textContent = `Add ${o.country} to the bag, ${euro(o.price)}`;
  updateHand();
  rollPaper(shelfEl, o, () => paperOn(shelfEl, o));
}
$$('.tin-card', shelfEl).forEach(b => b.addEventListener('click', () => pickShelf(+b.dataset.pick)));

const roastPicker = $('.roast-pick');
function pickRoast(i) {
  if (i === picks.roast) return;
  picks.roast = i;
  lastPick = 'roast';
  setRadios(roastPicker, i);
  updateHand();
  fillRoast(ORIGINS[i]);
  curveSvg.classList.remove('is-new');
  void curveSvg.getBoundingClientRect();
  curveSvg.classList.add('is-new');
  drawCurve();
}
$$('[data-pick]', roastPicker).forEach(b => b.addEventListener('click', () => pickRoast(+b.dataset.pick)));
radioKeys(roastPicker, pickRoast);

const tagHang = $('#tag-hang');
const pend = $('.tag-pend', tagHang);
const tag = { a: 0, v: 0, d: 10, dv: 0, target: 10 };
const tagLoop = loop(dt => {
  tag.v += (-46 * tag.a - 3.6 * tag.v) * dt; tag.a += tag.v * dt;
  tag.dv += (-260 * (tag.d - tag.target) - 30 * tag.dv) * dt; tag.d += tag.dv * dt;
  const lim = Math.asin(Math.min(1, 6 / (tag.d + 66))) * 180 / Math.PI;
  pend.style.setProperty('--sway', Math.max(-lim, Math.min(lim, tag.a)).toFixed(2) + 'deg');
  pend.style.setProperty('--drop', tag.d.toFixed(1) + 'px');
  return Math.abs(tag.a) > 0.02 || Math.abs(tag.v) > 0.02 || Math.abs(tag.d - tag.target) > 0.2 || Math.abs(tag.dv) > 0.2;
}, { evenWhenReduced: false });
function swing(kick) { if (reduced()) return; tag.v += kick * Math.min(1, 70 / (tag.d + 65)) * (Math.random() < 0.5 ? -1 : 1); tagLoop.wake(); }
function setDrop(px, now) {
  if (Math.abs(px - tag.target) < 0.5 && !now) return;
  tag.target = px;
  if (reduced() || now) { tag.d = px; tag.dv = 0; pend.style.setProperty('--drop', px.toFixed(1) + 'px'); return; }
  tagLoop.wake();
}
tagHang.addEventListener('pointerenter', () => swing(18));

const bag = [];
const bagList = $('[data-bag-list]'), bagNote = $('[data-bag-note]'), bagCount = $('[data-bag-count]'), bagClear = $('[data-bag-clear]');
function renderBag() {
  const total = bag.reduce((s, o) => s + o.price, 0);
  bagList.innerHTML = '';
  const counts = new Map();
  bag.forEach(o => counts.set(o, (counts.get(o) || 0) + 1));
  for (const [o, n] of counts) {
    const li = document.createElement('li');
    li.style.setProperty('--chip', o.tin);
    li.innerHTML = `<span class="bag-chip" aria-hidden="true"></span><span class="bag-what">${n} × ${o.country}</span><span class="bag-sum">${euro(o.price * n)}</span>`;
    const out = document.createElement('button');
    out.type = 'button'; out.className = 'bag-out'; out.textContent = 'Take one out';
    out.setAttribute('aria-label', `Take one tin of ${o.country} out of the bag`);
    out.addEventListener('click', () => { bag.splice(bag.lastIndexOf(o), 1); renderBag(); (bag.length ? $('.bag-out', bagList) || bagClear : $('[data-add="hand"]', bagList.parentElement)).focus({ preventScroll: true }); });
    li.append(out);
    bagList.append(li);
  }
  bagNote.textContent = bag.length
    ? `${bag.length} tin${bag.length > 1 ? 's' : ''}, ${euro(total)}. Collect at the counter on Rua das Andorinhas, or write to hello@example.com and they go out on the next roast day.`
    : 'The bag is empty. Each tin holds 250 g of one origin.';
  bagClear.hidden = !bag.length;
  bagCount.hidden = !bag.length;
  bagCount.innerHTML = bag.length ? `<span>${bag.length}</span>` : '';
  bagCount.setAttribute('aria-label', `${bag.length} in the bag`);
}
bagClear.addEventListener('click', () => { bag.length = 0; renderBag(); $('[data-add="hand"]', bagClear.parentElement).focus({ preventScroll: true }); });

function flyTin(from, o) {
  const panelOpen = nav && nav.sheet && !nav.sheet.hidden;
  const target = panelOpen ? bagList.lastElementChild || bagList : bagCount;
  const done = () => { target.classList.remove('bump'); void target.offsetWidth; target.classList.add('bump'); };
  if (reduced() || !from || !target.getBoundingClientRect().width) { done(); return; }
  const a = from.getBoundingClientRect(), b = target.getBoundingClientRect();
  const tin = document.createElement('span');
  tin.className = 'tin-fly';
  tin.setAttribute('aria-hidden', 'true');
  tin.style.setProperty('--tin', o.tin);
  tin.innerHTML = '<svg viewBox="0 0 24 30"><rect x="2" y="1" width="20" height="6" rx="1"/><rect x="3" y="6" width="18" height="23"/><rect class="l" x="6" y="12" width="12" height="11"/></svg>';
  document.body.append(tin);
  const x0 = a.left + a.width / 2 - 12, y0 = a.top + a.height / 2 - 15, x1 = b.left + b.width / 2 - 12, y1 = b.top + b.height / 2 - 15;
  const lift = Math.min(y0, y1) - Math.max(60, Math.abs(x1 - x0) * 0.25);
  const anim = tin.animate([
    { transform: `translate(${x0}px, ${y0}px) rotate(0deg) scale(1)` },
    { transform: `translate(${(x0 + x1) / 2}px, ${lift}px) rotate(${x1 > x0 ? 140 : -140}deg) scale(1.1)`, offset: 0.45 },
    { transform: `translate(${x1}px, ${y1}px) rotate(${x1 > x0 ? 300 : -300}deg) scale(.55)` },
  ], { duration: 620, easing: 'cubic-bezier(.45,0,.4,1)' });
  anim.onfinish = () => { tin.remove(); done(); };
}

const acks = new Map();
function addToBag(btn) {
  const kind = btn.dataset.add;
  const o = ORIGINS[kind === 'tins' ? picks.tins : hand];
  bag.push(o);
  renderBag();
  flyTin(btn, o);
  if (btn.hasAttribute('data-buy')) {
    if (btn.id === 'buy') swing(90);
    const act = $('[data-tag-act]', btn);
    act.textContent = 'In the bag';
    btn.dataset.added = '';
    clearTimeout(acks.get(btn));
    acks.set(btn, setTimeout(() => { act.textContent = 'Add to bag'; delete btn.dataset.added; }, 1800));
  }
}
$$('[data-add]').forEach(b => b.addEventListener('click', () => addToBag(b)));

const stub = $('[data-stub]');
const stubOff = new Map();
const stubIo = new IntersectionObserver(es => {
  es.forEach(e => stubOff.set(e.target, e.isIntersecting));
  stub.toggleAttribute('data-shown', ![...stubOff.values()].some(Boolean));
}, { rootMargin: '0px 0px -10% 0px' });
[heroEl, $('[data-refill-tin]'), $('.finale')].forEach(el => stubIo.observe(el));

function barStatus() {
  const now = lisbonNow();
  const h = HOURS[now.day];
  if (h && now.minutes >= h[0] && now.minutes < h[1]) {
    const left = h[1] - now.minutes;
    const flight = FLIGHTS.find(f => f > now.minutes && f < h[1]);
    const pouring = FLIGHTS.some(f => now.minutes >= f && now.minutes < f + 50);
    return {
      open: true, pouring,
      short: `Bar open until ${hhmm(h[1])}`,
      long: `Open now. The bar closes at ${hhmm(h[1])}, in ${left >= 60 ? `${Math.floor(left / 60)} h ` : ''}${left % 60} min.${pouring ? ' A flight is being poured.' : flight ? ` The next flight starts at ${hhmm(flight)}.` : ''}`,
      night: `The bar is open now, until ${hhmm(h[1])}.`,
    };
  }
  for (let k = 0; k < 8; k++) {
    const d = (now.day + k) % 7, hh = HOURS[d];
    if (!hh || (k === 0 && now.minutes >= hh[0])) continue;
    const when = k === 0 ? 'today' : k === 1 ? 'tomorrow' : `on ${DAYS[d]}`;
    return {
      open: false, pouring: false,
      short: `Bar opens ${when} at ${hhmm(hh[0])}`,
      long: `Closed now. The bar opens ${when} at ${hhmm(hh[0])}.`,
      night: `The bar is closed now. It opens ${when} at ${hhmm(hh[0])}.`,
    };
  }
  return { open: false, short: '', long: '', night: '' };
}

function weekRows() {
  const box = $('[data-week]');
  if (!box.children.length) $('[data-week-read]').textContent = 'Tap a day to read its hours.';
  const now = lisbonNow();
  const order = [1, 2, 3, 4, 5, 6, 0];
  const from = 8 * 60, span = 12 * 60;
  const pct = m => ((m - from) / span) * 100;
  const pressed = $('.day[aria-pressed="true"]', box);
  const keep = pressed ? +pressed.dataset.day : -1;
  box.innerHTML = '';
  order.forEach((d, i) => {
    const h = HOURS[d];
    const row = document.createElement('div');
    row.setAttribute('role', 'listitem');
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'day'; b.dataset.day = d; b.style.setProperty('--i', i);
    b.setAttribute('aria-pressed', String(d === keep));
    const label = h ? `${DAYS[d]}, ${hhmm(h[0])} to ${hhmm(h[1])}, flights at ${FLIGHTS.filter(f => f >= h[0] && f < h[1]).map(hhmm).join(' and ') || 'none'}` : `${DAYS[d]}, closed`;
    b.setAttribute('aria-label', label);
    if (d === now.day) b.setAttribute('aria-current', 'date');
    let track = `<span class="day-track">`;
    if (h) {
      track += `<span class="day-open" style="left:${pct(h[0])}%;width:${pct(h[1]) - pct(h[0])}%;--i:${i}"></span>`;
      FLIGHTS.filter(f => f >= h[0] && f < h[1]).forEach(f => { track += `<span class="day-flight" style="left:${pct(f)}%"></span>`; });
    } else track += `<span class="day-closed">closed</span>`;
    if (d === now.day && now.minutes >= from && now.minutes <= from + span) track += `<span class="day-now" style="left:${pct(now.minutes)}%"></span>`;
    track += `</span>`;
    b.innerHTML = `<span class="day-name">${d === now.day ? 'Today' : DAYS[d]}</span>${track}`;
    b.addEventListener('click', () => {
      $$('.day', box).forEach(x => x.setAttribute('aria-pressed', String(x === b)));
      $('[data-week-read]').textContent = h
        ? `${DAYS[d]}: open ${hhmm(h[0])} to ${hhmm(h[1])}. Flights at ${FLIGHTS.filter(f => f >= h[0] && f < h[1]).map(hhmm).join(' and ')}, three cups each, for six people.`
        : `${DAYS[d]}: closed. Monday is for cupping the week’s roasts and cleaning the drum.`;
    });
    row.append(b);
    box.append(row);
  });
  const scale = document.createElement('div');
  scale.className = 'week-scale'; scale.setAttribute('aria-hidden', 'true');
  const narrow = box.clientWidth < 520;
  scale.innerHTML = `<i></i><div>${[8, 11, 14, 17, 20].map((t, k, a) => `<span style="left:${pct(t * 60)}%;transform:translateX(${k === 0 ? 0 : k === a.length - 1 ? -100 : -50}%)">${String(t).padStart(2, '0')}${narrow ? '' : ':00'}</span>`).join('')}</div>`;
  box.append(scale);
}

function live() {
  const s = barStatus();
  $$('[data-bar-status]').forEach(el => { el.textContent = el.closest('.panel') ? s.long : s.short; });
  $$('[data-bar-long]').forEach(el => { el.textContent = s.long; });
  $$('[data-bar-night]').forEach(el => { el.textContent = s.night; });
  $('.counter').toggleAttribute('data-pouring', !!s.pouring);
  const today = lisbonNow().day;
  $$('[data-hours-list] li').forEach((li, i) => li.toggleAttribute('aria-current', [[2, 3, 4, 5], [6], [0], [1]][i].includes(today)));
  $('[data-o="roasted"]', heroEl).textContent = roastedLine(ORIGINS[picks.hero]);
  $('[data-o="roasted"]', shelfEl).textContent = roastedLine(ORIGINS[picks.tins]);
  weekRows();
}

const curveSvg = $('[data-curve]');
let curveT = 0, curveTouched = false, curveGeom = null;
function drawCurve() {
  const o = ORIGINS[picks.roast], c = o.curve;
  const w = Math.max(300, Math.round(curveSvg.parentElement.clientWidth || 800));
  const h = Math.round(Math.max(250, Math.min(520, w * 0.56)));
  const L = 52, R = w - 14, T = 34, B = h - 36;
  const tMax = 12, yMin = 60, yMax = w < 640 ? 245 : 230;
  const X = t => L + (t / tMax) * (R - L), Y = v => B - ((v - yMin) / (yMax - yMin)) * (B - T);
  curveSvg.setAttribute('viewBox', `0 0 ${w} ${h}`);
  let yellow = c.tp[0];
  while (beanTemp(c, yellow) < 150 && yellow < c.fc[0]) yellow += 0.01;
  const bands = [[0, yellow, 'Drying'], [yellow, c.fc[0], 'Browning'], [c.fc[0], c.drop[0], 'Crack']];
  $('[data-bands]', curveSvg).innerHTML = bands.map(([a, b, n]) => `<rect x="${X(a)}" y="${T}" width="${X(b) - X(a)}" height="${B - T}"/><text x="${X(a) + 8}" y="${T + 22}">${n}</text>`).join('');
  let grid = '';
  [100, 150, 200].forEach(v => { grid += `<line x1="${L}" x2="${R}" y1="${Y(v)}" y2="${Y(v)}"/><text x="${L - 8}" y="${Y(v) + 6}" text-anchor="end">${v}</text>`; });
  for (let t = 0; t <= tMax; t += 2) grid += `<text x="${X(t)}" y="${B + 26}" text-anchor="middle">${t}</text>`;
  grid += `<line class="axis" x1="${L}" x2="${R}" y1="${B}" y2="${B}"/><text x="${R}" y="${T - 12}" text-anchor="end">°C, by minute</text>`;
  $('[data-grid]', curveSvg).innerHTML = grid;
  const pathOf = cc => {
    let d = '';
    for (let t = 0; t <= cc.drop[0] + 1e-6; t += 0.05) d += `${d ? 'L' : 'M'}${X(t).toFixed(1)} ${Y(beanTemp(cc, t)).toFixed(1)}`;
    return d + `L${X(cc.drop[0]).toFixed(1)} ${Y(cc.drop[1]).toFixed(1)}`;
  };
  let ghosts = $('[data-ghosts]', curveSvg);
  if (!ghosts) {
    ghosts = document.createElementNS('http://www.w3.org/2000/svg', 'g');
    ghosts.setAttribute('class', 'curve-ghosts');
    ghosts.dataset.ghosts = '';
    curveSvg.insertBefore(ghosts, $('[data-line]', curveSvg));
  }
  ghosts.innerHTML = ORIGINS.filter(x => x !== o).map(x => `<path d="${pathOf(x.curve)}"/>`).join('');
  $('[data-line]', curveSvg).setAttribute('d', pathOf(c));
  curveSvg.style.setProperty('--line-tin', o.tin);
  const narrow = w < 640;
  const marks = [
    narrow ? [c.tp[0], c.tp[1], `turning point ${c.tp[1]} °C`, 'start', 18, 16] : [c.tp[0], c.tp[1], `turning point ${c.tp[1]} °C`, 'start', 10, 30],
    narrow ? [c.fc[0], beanTemp(c, c.fc[0]), `1st crack ${clock(c.fc[0])}`, 'end', -12, -14] : [c.fc[0], beanTemp(c, c.fc[0]), `first crack ${clock(c.fc[0])}`, 'end', -14, -16],
    narrow ? [c.drop[0], c.drop[1], `drop ${c.drop[1]} °C`, 'middle', Math.min(0, R - 58 - X(c.drop[0])), 46] : [c.drop[0], c.drop[1], `drop ${c.drop[1]} °C`, 'middle', Math.min(0, R - 62 - X(c.drop[0])), 46],
  ];
  $('[data-marks]', curveSvg).innerHTML = marks.map(([t, v, s, a, dx, dy]) => `<circle cx="${X(t)}" cy="${Y(v)}" r="7"/><text x="${X(t) + dx}" y="${Y(v) + dy}" text-anchor="${a}">${s}</text>`).join('');
  curveSvg.classList.toggle('is-narrow', narrow);
  curveGeom = { X, Y, L, R, T, B, c };
  const input = $('[data-scrub-input]');
  input.max = Math.round(c.drop[0] * 60);
  if (curveT > c.drop[0]) curveT = c.drop[0];
  readAt(curveT);
}
function readAt(t) {
  if (!curveGeom) return;
  const { X, Y, T, B, c } = curveGeom;
  t = Math.max(0, Math.min(c.drop[0], t));
  curveT = t;
  const bt = beanTemp(c, t), ror = t < c.tp[0] ? rateOfRise(c, t) : Math.max(0, rateOfRise(c, t));
  const cur = $('[data-cursor]', curveSvg), dot = $('[data-dot]', curveSvg);
  cur.setAttribute('x1', X(t)); cur.setAttribute('x2', X(t)); cur.setAttribute('y1', T); cur.setAttribute('y2', B);
  dot.setAttribute('cx', X(t)); dot.setAttribute('cy', Y(bt));
  $('[data-read="time"]').textContent = clock(t);
  $('[data-read="temp"]').textContent = `${Math.round(bt)} °C`;
  $('[data-read="ror"]').textContent = `${ror.toFixed(1)} °C a minute`;
  $('[data-read="stage"]').textContent = stageAt(c, t);
  $('[data-bean]').setAttribute('fill', beanColour(bt));
  const input = $('[data-scrub-input]');
  if (document.activeElement !== input) input.value = Math.round(t * 60);
  input.setAttribute('aria-valuetext', `${clock(t)}, ${Math.round(bt)} °C`);
}
$('[data-scrub-input]').addEventListener('input', e => { curveTouched = true; curveSvg.style.setProperty('--draw', 1); readAt(+e.target.value / 60); });
{
  const plot = $('.curve-plot');
  let down = false;
  const at = e => {
    if (!curveGeom) return;
    const r = curveSvg.getBoundingClientRect();
    const vb = curveSvg.viewBox.baseVal;
    const x = ((e.clientX - r.left) / r.width) * vb.width;
    curveTouched = true; curveSvg.style.setProperty('--draw', 1);
    readAt(((x - curveGeom.L) / (curveGeom.R - curveGeom.L)) * 12);
  };
  plot.addEventListener('pointerdown', e => { down = true; at(e); });
  plot.addEventListener('pointermove', e => { if (down || e.pointerType === 'mouse') at(e); });
  addEventListener('pointerup', () => { down = false; });
}

const refillLine = $('[data-words]');
{
  const words = refillLine.textContent.trim().split(/\s+/);
  refillLine.setAttribute('aria-label', refillLine.textContent.trim());
  refillLine.innerHTML = words.map((w, i) => `<span class="w" aria-hidden="true" style="--k:${(i / words.length).toFixed(3)}">${w}</span>`).join(' ');
}
const refillTin = $('[data-refill-tin]');
const beansSvg = $('[data-beans]');
const BEANS = Array.from({ length: 18 }, (_, k) => ({ d: k / 18 * 0.6, x: 168 + Math.sin(k * 2.39) * 14, r: (k * 73) % 360, spin: (k % 2 ? 1 : -1) * (160 + (k * 37) % 120), s: 0.95 + ((k * 13) % 5) / 12 }));
beansSvg.setAttribute('viewBox', '0 0 480 600');
beansSvg.innerHTML = BEANS.map(() => `<g data-pour-item><ellipse rx="13" ry="9.5"/><path d="M-10 2C-5 -4 5 5 10 -2"/></g>`).join('');
const beanEls = [...beansSvg.children];
beansSvg.insertAdjacentHTML('afterbegin', '<g class="rt-scoop"><path d="M0 0L-64-6L-58 28Q-30 40-4 26Z"/><rect x="-112" y="2" width="50" height="9" rx="4.5"/></g>');
const scoop = beansSvg.firstElementChild;
let lidWasUp = false;
function refillAt(p) {
  const up = smooth((p - 0.02) / 0.16), down = smooth((p - 0.58) / 0.12);
  const lift = up * (1 - down);
  refillTin.style.setProperty('--lift', lift.toFixed(4));
  const pour = up < 1 ? 0 : clamp01((p - 0.2) / 0.34);
  beanEls.forEach((g, k) => {
    const b = BEANS[k], t = clamp01((pour - b.d) / 0.4);
    const y = 40 + t * t * 230;
    g.setAttribute('transform', `translate(${b.x.toFixed(1)} ${y.toFixed(1)}) rotate(${(b.r + t * b.spin).toFixed(1)}) scale(${b.s.toFixed(2)})`);
    g.style.opacity = t > 0 && t < 1 ? 1 : 0;
  });
  const held = smooth((p - 0.04) / 0.14) * (1 - smooth((p - 0.56) / 0.1));
  const tilt = smooth(pour / 0.08) * (1 - smooth((pour - 0.92) / 0.08));
  scoop.setAttribute('transform', `translate(${(168 - (1 - held) * 150).toFixed(1)} 40) rotate(${(tilt * 42).toFixed(1)}) scale(1.7)`);
  scoop.style.opacity = held.toFixed(3);
  if (lift > 0.5) lidWasUp = true;
  if (lidWasUp && lift === 0 && down >= 1) { lidWasUp = false; refillTin.classList.remove('shut'); void refillTin.offsetWidth; refillTin.classList.add('shut'); }
  refillTin.toggleAttribute('data-open', lift > 0.02);
}

function fitMast() {
  if (document.fonts && ![...document.fonts].some(f => f.family.replace(/["']/g, '') === 'Darker Grotesque' && String(f.weight) === '900' && f.status === 'loaded')) return;
  const W = heroEl.clientWidth, H = innerHeight;
  const word = $('.mast-word');
  const before = mast.style.fontSize;
  mast.style.fontSize = '40px';
  const ratio = word.getBoundingClientRect().width / 40 || 3.75;
  mast.style.fontSize = before;
  let size;
  if (wide()) size = Math.min((W * 0.62) / ratio, H * 0.24);
  else {
    const pad = parseFloat(getComputedStyle(heroEl).paddingLeft) || 16;
    size = Math.min((W - 2 * pad) / (ratio * 1.03), H * 0.2);
  }
  heroEl.style.setProperty('--mast-size', size.toFixed(1) + 'px');
  const probe = document.createElement('i');
  probe.style.cssText = 'display:inline-block;width:0;height:0;vertical-align:baseline';
  word.append(probe);
  const base = (probe.getBoundingClientRect().top - mast.getBoundingClientRect().top) / size;
  probe.remove();
  if (base > 0.3 && base < 1.4) heroEl.style.setProperty('--mast-base', base.toFixed(3));
}

function heroFrame(w, h) {
  const hr = heroEl.getBoundingClientRect(), sr = slot.getBoundingClientRect();
  const top = sr.top - hr.top, bottom = sr.bottom - hr.top;
  const fill = Math.max(0.2, (bottom - top) / h);
  return { fx: (sr.left - hr.left + sr.width / 2) / w, fy: (top + bottom) / 2 / h, fill, maxWidth: Math.max(0.2, sr.width / w) };
}

function placeSubject() {
  const hr = heroEl.getBoundingClientRect(), sr = slot.getBoundingClientRect();
  let box = { left: sr.left - hr.left + (sr.width - sr.height * 0.78) / 2, top: sr.top - hr.top, width: sr.height * 0.78, height: sr.height };
  if (stage) {
    const f = stage.framing(), w = heroEl.clientWidth, h = heroEl.clientHeight;
    box = { left: f.left * w, top: f.top * h, width: f.width * w, height: f.height * h };
    heroEl.style.setProperty('--floor-y', `${(f.bottom * 100).toFixed(1)}%`);
  } else heroEl.style.setProperty('--floor-y', `${((sr.bottom - hr.top) / hr.height * 100).toFixed(1)}%`);
  Object.assign(subject.style, { left: `${box.left}px`, top: `${box.top}px`, width: `${box.width}px`, height: `${box.height}px` });
}

function layoutHero() {
  fitMast();
  const hr = heroEl.getBoundingClientRect(), sr = slot.getBoundingClientRect();
  heroEl.style.setProperty('--slot-top', `${sr.top - hr.top}px`);
  heroEl.style.setProperty('--slot-h', `${sr.height}px`);
  heroEl.setAttribute('data-slot', '');
  placeSubject();
  tagTarget(true);
}

function tagTarget(now) {
  const bar = parseFloat(getComputedStyle(page).getPropertyValue('--bar-h')) || 72;
  const inHero = scrollY < heroEl.offsetHeight * 0.3;
  const low = wide() && inHero && !reduced() ? Math.max(bar + 24, slot.getBoundingClientRect().top + 6) : Math.max(2, (bar - 64) / 2);
  setDrop(low, now);
}

let ticking = 0;
function onScroll() {
  if (ticking) return;
  ticking = requestAnimationFrame(() => {
    ticking = 0;
    const H = innerHeight;
    tagTarget(false);
    followGround(false);
    if (!curveTouched) {
      const r = $('.curve').getBoundingClientRect();
      const p = clamp01((H * 0.85 - r.top) / (H * 0.85 - H * 0.1 + r.height * 0.15));
      curveSvg.style.setProperty('--draw', Math.min(1, p * 1.25).toFixed(3));
      if (curveGeom) readAt(p * curveGeom.c.drop[0]);
    }
    {
      const r = $('.refill').getBoundingClientRect();
      const p = clamp01((H * 0.92 - r.top) / (H * 0.92 - H * 0.12));
      refillLine.style.setProperty('--p', p.toFixed(3));
      const t = refillTin.getBoundingClientRect(), f = $('.rt-frame', refillTin).getBoundingClientRect();
      const floor = H - 12, roof = header.getBoundingClientRect().bottom + 8;
      refillAt(reduced() ? 1 : clamp01((floor - f.bottom) / Math.max(160, floor - roof - (f.bottom - t.top))));
    }
    {
      const s = shelfEl.getBoundingClientRect();
      const p = clamp01((H - s.top) / (H * 0.75));
      $('[data-shelf]').style.setProperty('--p', p.toFixed(3));
    }
    rollUp();
    retintRail();
  });
}

const night = $('[data-night]');
function rollUp() {
  const H = innerHeight, r = night.getBoundingClientRect();
  const edge = r.top * 1.6 - H * 0.12;
  let e = clamp01(1 - (edge - r.top) / r.height);
  if (reduced()) e = 1;
  night.style.setProperty('--roll', e.toFixed(4));
  night.style.setProperty('--roll-y', `${((1 - e) * r.height).toFixed(1)}px`);
  night.toggleAttribute('data-rolled', e > 0.995);
  night.classList.toggle('is-lit', e > 0.8);
}

function watchIn(el, cls = 'is-waiting') {
  if (reduced()) return;
  const r = el.getBoundingClientRect();
  if (r.top < innerHeight && r.bottom > 0) return;
  el.classList.add(cls);
  const io = new IntersectionObserver(es => { if (es[0].isIntersecting) { el.classList.remove(cls); io.disconnect(); } }, { rootMargin: '0px 0px -12% 0px' });
  io.observe(el);
}

fillText(heroEl, ORIGINS[0]);
fillText(shelfEl, ORIGINS[0]);
fillRoast(ORIGINS[0]);
paperOn(heroEl, ORIGINS[0]);
paperOn(shelfEl, ORIGINS[0]);
renderBag();
live();
setInterval(live, 30000);
watchIn($('.counter'));
watchIn($('[data-week]'));
reveal();
drawCurve();
layoutHero();
followGround(true);
updateHand();
onScroll();
addEventListener('scroll', onScroll, { passive: true });
let rz = 0;
addEventListener('resize', () => { layoutHero(); cancelAnimationFrame(rz); rz = requestAnimationFrame(() => { drawCurve(); followGround(true); onScroll(); }); });
if (document.fonts) {
  const ready = () => { layoutHero(); page.classList.add('type-ready'); };
  document.fonts.load('900 100px "Darker Grotesque"').then(ready, ready);
  document.fonts.addEventListener('loadingdone', layoutHero);
}

const autoplay = attract(heroEl, () => {
  const now = performance.now();
  if (reduced() || chosen) return false;
  if (nav && nav.sheet && !nav.sheet.hidden) { lastTurn = now; return; }
  if (!stage || stage.taken) { lastTurn = now; return; }
  if (now - lastTurn < 4200) return;
  lastTurn = now;
  pickHero((picks.hero + 1) % ORIGINS.length, { auto: true });
}, { idle: 9000 });
['pointerenter', 'focusin'].forEach(t => heroPicker.addEventListener(t, () => autoplay.take()));

async function startStage() {
  const fonts = ['900 100px "Darker Grotesque"', '600 36px "Schibsted Grotesk"', 'italic 400 30px "Schibsted Grotesk"', '500 26px "Sometype Mono"'];
  try { await Promise.race([Promise.all(fonts.map(f => document.fonts.load(f))), new Promise(r => setTimeout(r, 2500))]); } catch (e) {}
  let mods;
  try {
    mods = await Promise.all([import('./stage/stage.js'), import('./tin.js')]);
  } catch (e) {
    heroEl.classList.add('stage-nogl');
    return;
  }
  const [{ createStage }, { buildTin, TIN }] = mods;
  layoutHero();
  stage = createStage({
    host: $('#stage'),
    view: { az: 0, el: 4.5, fov: 20 },
    fit: { height: TIN.height, width: TIN.width, center: TIN.height / 2 },
    frame: heroFrame,
    turnSeconds: 34,
    slideOut: 0.26,
    slideIn: 0.48,
    side: 1,
    build: renderer => {
      const t = buildTin(renderer);
      t.setOrigin(ORIGINS[picks.hero]);
      return t;
    },
    onSet: () => swing(14),
  });
  if (!stage) return;
  stage.setPalette({ shadow: ORIGINS[picks.hero].paper.ink, bounce: ORIGINS[picks.hero].paper.bg });
  placeSubject();
  page.dataset.ready = 'yes';
  if (page.classList.contains('poster-mode')) {
    const pre = document.createElement('pre');
    pre.id = 'poster-data';
    pre.textContent = stage.packshot(() => stage.model.setOrigin(ORIGINS[0]), 1200, 1500);
    document.body.append(pre);
    return;
  }
  const idle = window.requestIdleCallback || (f => setTimeout(f, 600));
  idle(() => {
    $$('.tin-card').forEach(card => {
      const i = +card.dataset.pick;
      const url = stage.packshot(() => stage.model.setOrigin(ORIGINS[i]), 480, 600, { type: 'image/webp' });
      const img = new Image(480, 600);
      img.alt = '';
      img.decoding = 'async';
      img.src = url;
      const pic = card.querySelector('.tin-pic');
      pic.prepend(img);
      pic.classList.add('has-render');
    });
    refillShots();
    stage.model.setOrigin(ORIGINS[picks.hero]);
    stage.wake();
  }, { timeout: 2500 });
}

function refillShots() {
  const lidParts = [], others = [];
  stage.model.tin.traverse(m => { if (m.isMesh) (/^lid/.test(m.name) ? lidParts : others).push(m); });
  const shot = (lid, body) => stage.packshot(() => {
    stage.model.setOrigin(ORIGINS[0]);
    lidParts.forEach(m => { m.visible = lid; });
    others.forEach(m => { m.visible = body; });
  }, 480, 600, { floor: body, type: 'image/webp' });
  $('.rt-shot-body', refillTin).src = shot(false, true);
  $('.rt-shot-lid', refillTin).src = shot(true, false);
  lidParts.concat(others).forEach(m => { m.visible = true; });
  $$('.rt-shot', refillTin).forEach(img => { img.hidden = false; });
  refillTin.classList.add('has-render');
}
startStage();
