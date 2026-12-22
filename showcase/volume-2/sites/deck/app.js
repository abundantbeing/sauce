const NS = 'http://www.w3.org/2000/svg';
const deck = document.querySelector('#deck'), level = document.querySelector('#level'), table = [...document.querySelectorAll('tbody tr')];
const $ = (id) => document.querySelector(id);
const upright = matchMedia('(max-width: 760px)');
const DECK = 78, LANES = [1, 2, 3, 4], STILL = 0.35;
const cars = table.map((row, order) => ({ row, order, id: row.dataset.id, name: row.querySelector('th').textContent, kind: row.dataset.kind, t: +row.dataset.t, m: +row.dataset.m, lane: +row.dataset.lane, port: row.dataset.port }));
let picked = null, last = null, closed = false, seconds = 700;

const el = (tag, attrs, parent) => { const node = document.createElementNS(NS, tag); for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, v); parent?.append(node); return node; };
const inLane = (list, lane) => list.filter((c) => c.lane === lane).sort((a, b) => a.order - b.order);

function stand(list) {
  const places = new Map();
  for (const lane of LANES) { let at = 0; for (const car of inLane(list, lane)) { places.set(car.id, at); at += car.m + 1.2; } }
  return places;
}

function weigh(list) {
  const places = stand(list), aboard = list.filter((c) => c.lane);
  const heel = aboard.reduce((sum, c) => sum + c.t * (c.lane - 2.5), 0) / 38;
  const trim = aboard.reduce((sum, c) => sum + c.t * (DECK / 2 - places.get(c.id) - c.m / 2), 0) / 2600;
  const boxed = LANES.flatMap((lane) => { const row = inLane(list, lane); return row.filter((c, i) => c.port === 'Rysvik' && row.slice(0, i).some((x) => x.port === 'Holm')); });
  const full = LANES.filter((lane) => inLane(list, lane).reduce((sum, c) => sum + c.m + 1.2, 0) > DECK + 1.2);
  return { heel, trim, boxed, full, level: Math.abs(heel) <= STILL };
}

const moved = (car, lane) => cars.map((c) => (c === car ? { ...c, lane, order: 100 } : c));
const room = (car, lane) => inLane(cars, lane).reduce((sum, c) => sum + c.m + 1.2, 0) + car.m <= DECK + 0.1;

function best() {
  const now = weigh(cars);
  const cost = (w) => Math.max(0, Math.abs(w.heel) - STILL) * 10 + Math.abs(w.heel) + w.boxed.length * 1.5 + w.full.length * 20;
  let pick = null;
  for (const car of cars) for (const lane of LANES) {
    if (lane === car.lane || !room(car, lane)) continue;
    const next = weigh(moved(car, lane)), gain = cost(now) - cost(next) - (car.lane ? 0 : 0.2);
    if (gain > 0.25 && (!pick || gain > pick.gain)) pick = { car, lane, gain, next };
  }
  return pick;
}

const SHAPES = {
  car: (m) => [`M4 -17Q0 -17 0 -11V11Q0 17 4 17H${m - 9}Q${m} 17 ${m} 8V-8Q${m} -17 ${m - 9} -17Z`, `M${m * 0.62} -12Q${m * 0.72} 0 ${m * 0.62} 12H${m * 0.5}V-12ZM${m * 0.16} -11H${m * 0.24}V11H${m * 0.16}Z`, ''],
  van: (m) => [`M3 -19H${m - 12}Q${m} -18 ${m} -8V8Q${m} 18 ${m - 12} 19H3Q0 19 0 15V-15Q0 -19 3 -19Z`, `M${m * 0.76} -14Q${m * 0.86} 0 ${m * 0.76} 14H${m * 0.68}V-14Z`, `M${m * 0.34} -19V19`],
  camper: (m) => [`M3 -20H${m - 14}L${m} -13V13L${m - 14} 20H3Q0 20 0 16V-16Q0 -20 3 -20Z`, `M${m - 18} -14L${m - 9} -9V9L${m - 18} 14Z`, `M${m * 0.2} -12H${m * 0.44}V-2H${m * 0.2}Z`],
  coach: (m) => [`M7 -21H${m - 7}Q${m} -21 ${m} -12V12Q${m} 21 ${m - 7} 21H7Q0 21 0 14V-14Q0 -21 7 -21Z`, `M${m - 9} -15Q${m - 4} 0 ${m - 9} 15H${m - 14}V-15Z`, `M${m * 0.16} -9H${m * 0.3}V9H${m * 0.16}ZM${m * 0.68} -9H${m * 0.8}V9H${m * 0.68}Z`],
  tanker: (m) => [`M15 -20H${m - 40}Q${m - 28} -20 ${m - 28} -8V-18H${m - 6}Q${m} -18 ${m} -10V10Q${m} 18 ${m - 6} 18H${m - 28}V8Q${m - 28} 20 ${m - 40} 20H15Q0 20 0 0Q0 -20 15 -20Z`, `M${m - 9} -13H${m - 3}V13H${m - 9}Z`, `M${m * 0.2} -20V20M${m * 0.6} -20V20`],
  lorry: (m) => [`M0 -21H${m - 34}V21H0ZM${m - 30} -18H${m - 6}Q${m} -18 ${m} -10V10Q${m} 18 ${m - 6} 18H${m - 30}Z`, `M${m - 10} -13H${m - 4}V13H${m - 10}Z`, `M${m * 0.14} -21V21M${m * 0.28} -21V21M${m * 0.6} -21V21`],
};

let frame = null;
function layout() {
  const tall = upright.matches, per = tall ? 7.1 : 12.2;
  const size = tall ? { w: 390, h: 812 } : { w: 1240, h: 360 };
  const bow = tall ? 86 : 150, lane = tall ? 58 : 62, mid = tall ? 195 : 146;
  const at = (metres, across) => (tall ? [mid + across, bow + metres * per] : [size.w - bow - metres * per, mid + across]);
  return { tall, per, size, bow, lane, mid, at };
}

function hullPath({ tall, size, mid }) {
  if (tall) return `M${mid - 134} 700V190Q${mid - 130} 78 ${mid} 14Q${mid + 130} 78 ${mid + 134} 190V700Q${mid} 716 ${mid - 134} 700Z`;
  return `M74 ${mid - 136}H1010Q1150 ${mid - 130} 1226 ${mid}Q1150 ${mid + 130} 1010 ${mid + 136}H74Q58 ${mid} 74 ${mid - 136}Z`;
}

function build() {
  frame = layout();
  const { tall, size, lane, per, at } = frame;
  deck.setAttribute('viewBox', `0 0 ${size.w} ${size.h}`);
  deck.replaceChildren();
  for (let i = 0; i < (tall ? 14 : 5); i++) {
    const y = tall ? 30 + i * 52 : 22 + i * 62;
    let d = `M-60 ${y}`;
    for (let x = -60; x < size.w + 60; x += 80) d += `q20 -9 40 0t40 0`;
    el('path', { class: 'wave', d }, deck);
  }
  el('path', { class: 'hull', d: hullPath(frame) }, deck);
  el('path', { class: 'rim', d: hullPath(frame) }, deck);
  for (const n of LANES) {
    const [x1, y1] = at(-1.4, (n - 2.5) * lane - lane / 2 + 4), [x2, y2] = at(DECK + 0.6, (n - 2.5) * lane + lane / 2 - 4);
    const g = el('g', { class: 'lane', 'data-lane': n }, deck);
    el('rect', { x: Math.min(x1, x2), y: Math.min(y1, y2), width: Math.abs(x2 - x1), height: Math.abs(y2 - y1), rx: 6 }, g);
    const [tx, ty] = at(DECK - (tall ? 1.6 : 0.6), (n - 2.5) * lane);
    el('text', { x: tx, y: ty + 6, 'text-anchor': tall ? 'middle' : 'start' }, g);
    g.addEventListener('click', () => picked && place(picked, n));
    g.addEventListener('keydown', (event) => { if (picked && (event.key === 'Enter' || event.key === ' ')) { event.preventDefault(); place(picked, n); } });
  }
  if (tall) el('rect', { class: 'quay', x: 0, y: 742, width: 390, height: 70 }, deck);
  else el('rect', { class: 'quay', x: 0, y: 296, width: 1240, height: 64 }, deck);
  el('text', { class: 'quaytext', x: tall ? 14 : 48, y: tall ? 736 : 333, visibility: tall ? 'hidden' : 'visible' }, deck).textContent = 'Still on the quay';
  for (const car of cars) {
    const m = car.m * per, [body, glass, seam] = SHAPES[car.kind](m);
    const g = el('g', { class: `car${car.port === 'Rysvik' ? ' is-first' : ''}`, tabindex: 0, role: 'button', 'data-id': car.id }, deck);
    const turn = el('g', { transform: tall ? 'rotate(-90)' : '' }, g);
    el('rect', { class: 'halo', x: -6, y: -27, width: m + 12, height: 54, rx: 9 }, turn);
    el('path', { class: 'body', d: body }, turn);
    el('path', { class: 'glassy', d: glass }, turn);
    if (seam) el('path', { class: 'seam', d: seam }, turn);
    const label = el('text', tall ? { x: 0, y: -m * (car.kind === 'car' ? 0.4 : 0.46) } : { x: m * (car.kind === 'car' ? 0.38 : 0.45), y: 1 }, g);
    if (car.m > 5.5 || !tall) label.textContent = car.m > 5.5 ? `${car.t} t` : car.t;
    car.node = g;
    g.addEventListener('click', () => choose(car));
    g.addEventListener('keydown', (event) => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); choose(car); } if (event.key === 'Escape') choose(null); });
    drag(car);
  }
  render();
}

function spot(car, places) {
  const { tall, per, lane, at } = frame;
  if (car.lane) {
    const [x, y] = at(places.get(car.id) + (tall ? car.m : car.m), (car.lane - 2.5) * lane);
    return [x, y];
  }
  const waiting = inLane(cars, 0), before = waiting.slice(0, waiting.indexOf(car)).reduce((sum, c) => sum + c.m + 2, 0) * per;
  return tall ? [waiting.indexOf(car) * 62 + 40, 806 - (70 - Math.min(66, car.m * per)) / 2] : [220 + before, 328];
}

function render() {
  const now = weigh(cars), places = stand(cars), hint = closed ? null : best();
  for (const car of cars) {
    const [x, y] = spot(car, places), small = frame.tall && !car.lane ? Math.min(1, 62 / (car.m * frame.per)) : 1;
    car.node.style.transform = `translate(${x}px, ${y}px) scale(${small})`;
    car.node.classList.toggle('is-boxed', now.boxed.some((c) => c.id === car.id));
    car.node.classList.toggle('is-picked', picked === car);
    car.node.classList.toggle('is-hint', !picked && hint?.car === car);
    car.node.setAttribute('aria-label', `${car.name}, ${car.t} tonnes, ${car.lane ? `lane ${car.lane}` : 'on the quay'}, off at ${car.port}`);
    car.node.setAttribute('aria-pressed', String(picked === car));
    car.row.querySelector('select').value = car.lane;
  }
  for (const g of deck.querySelectorAll('.lane')) {
    const n = +g.dataset.lane, used = inLane(cars, n).reduce((sum, c) => sum + c.m + 1.2, 0), open = Boolean(picked) && picked.lane !== n && room(picked, n);
    g.querySelector('text').textContent = `${Math.max(0, Math.floor(DECK - used))} m`;
    g.classList.toggle('is-open', open);
    g.classList.toggle('is-hint', !picked && hint?.lane === n);
    if (open) { g.setAttribute('tabindex', 0); g.setAttribute('role', 'button'); g.setAttribute('aria-label', `Lane ${n}, ${Math.floor(DECK - used)} metres free`); } else { g.removeAttribute('tabindex'); g.removeAttribute('role'); }
  }
  const waiting = inLane(cars, 0).length, side = now.heel < 0 ? 'port' : 'starboard';
  level.querySelector('.bubble').style.transform = `translate(${Math.max(-76, Math.min(76, -now.heel * 38))}px, ${Math.max(-60, Math.min(60, now.trim * 30))}px)`;
  level.classList.toggle('is-level', now.level);
  level.setAttribute('aria-label', `Spirit level: ${Math.abs(now.heel).toFixed(1)} degrees to ${side}`);
  $('#heel').textContent = `${Math.abs(now.heel).toFixed(1)}°`;
  $('#heelsay').textContent = Math.abs(now.heel) < 0.05 ? 'level' : `to ${side}`;
  $('#trim').textContent = `${Math.abs(now.trim).toFixed(1)}°`;
  $('#trimsay').textContent = now.trim >= 0 ? 'by the bow' : 'by the stern';
  const ready = now.level && !now.boxed.length && !waiting;
  const the = hint && hint.car.name.toLowerCase().replace(/^/, 'the ');
  $('#headline').textContent = closed ? 'Doors closed. Fifteen aboard and level' : picked ? `Where should the ${picked.name.toLowerCase()} stand?` : !now.level ? `She leans to ${side}.${hint ? ` Move ${the}` : ' Shift some weight across'}` : now.boxed.length ? `Level, but the ${now.boxed[0].name.toLowerCase()} is boxed in` : waiting ? `Level. ${waiting === 1 ? 'One is' : `${['', '', 'Two', 'Three', 'Four'][waiting]} are`} still on the quay` : 'Level, and everyone gets off in turn';
  $('#under').textContent = closed ? 'The bridge has the figures. Taking the doors back up opens the deck again.' : now.boxed.length ? `${now.boxed.length === 1 ? 'One vehicle leaves' : `${now.boxed.length} vehicles leave`} at Rysvik with somebody for Holm in front. What leaves first stands nearest the bow.` : 'Pick a vehicle, then the lane it should stand in. What leaves first stands nearest the bow.';
  $('#do').hidden = closed || !hint || Boolean(picked);
  if (hint) $('#do').textContent = `${hint.car.lane ? 'Move' : 'Load'} it in lane ${hint.lane}`.replace('Move it in', 'Move it to');
  if (hint && now.level) $('#do').textContent = `${hint.car.lane ? 'Move' : 'Load'} ${the} ${hint.car.lane ? 'to' : 'in'} lane ${hint.lane}`;
  $('#back').hidden = !last && !picked;
  $('#back').textContent = picked ? 'Leave it' : 'Put it back';
  $('#close').setAttribute('aria-disabled', String(!ready && !closed));
  $('#close').classList.toggle('is-done', closed);
  $('#close').textContent = closed ? 'Open them again' : 'Close the doors';
}

function choose(car) { if (closed) return; picked = picked === car ? null : car; render(); }

function place(car, lane) {
  if (car.lane !== lane && lane && !room(car, lane)) return;
  last = { car, lane: car.lane, order: car.order };
  car.lane = lane;
  car.order = Math.max(...cars.map((c) => c.order)) + 1;
  picked = null;
  closed = false;
  deck.append(car.node);
  render();
}

function drag(car) {
  car.node.addEventListener('pointerdown', (event) => {
    if (closed || event.pointerType === 'touch') return;
    const start = [event.clientX, event.clientY], scale = deck.viewBox.baseVal.width / deck.getBoundingClientRect().width, from = spot(car, stand(cars));
    let moving = false;
    const move = (e) => {
      const dx = (e.clientX - start[0]) * scale, dy = (e.clientY - start[1]) * scale;
      if (!moving && Math.hypot(dx, dy) < 8) return;
      if (!moving) { moving = true; picked = car; render(); car.node.style.transition = 'none'; car.node.style.pointerEvents = 'none'; }
      car.node.style.transform = `translate(${from[0] + dx}px, ${from[1] + dy}px)`;
    };
    const up = (e) => {
      removeEventListener('pointermove', move);
      if (!moving) return;
      const lane = document.elementFromPoint(e.clientX, e.clientY)?.closest('.lane');
      car.node.style.transition = car.node.style.pointerEvents = '';
      addEventListener('click', (click) => click.stopPropagation(), { capture: true, once: true });
      setTimeout(() => (lane && +lane.dataset.lane !== car.lane ? place(car, +lane.dataset.lane) : choose(null)));
    };
    addEventListener('pointermove', move);
    addEventListener('pointerup', up, { once: true });
  });
}

$('#do').addEventListener('click', () => { const hint = best(); if (hint) place(hint.car, hint.lane); });
$('#back').addEventListener('click', () => {
  if (picked) return choose(null);
  if (last) { last.car.lane = last.lane; last.car.order = last.order; last = null; }
  render();
});
$('#close').addEventListener('click', () => { if ($('#close').getAttribute('aria-disabled') === 'true') return; closed = !closed; render(); });
for (const car of cars) car.row.querySelector('select').addEventListener('change', (event) => { const lane = +event.target.value; if (lane && !room(car, lane)) event.target.value = car.lane; else place(car, lane); });
setInterval(() => { if (closed || !seconds || document.hidden) return; seconds -= 1; $('#clock').textContent = `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`; }, 1000);
upright.addEventListener('change', build);
build();
