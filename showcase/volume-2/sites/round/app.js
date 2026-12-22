const NS = 'http://www.w3.org/2000/svg', $ = (q) => document.querySelector(q);
const TOWN = ['Harbour', 'Old town', 'Station', 'University', 'Hillside', 'Westpark'];
const OPENS = 10 * 60, SHUTS = 16.5 * 60, DROP = 4;
const map = $('#map'), upright = matchMedia('(max-width: 760px)');
const time = (m) => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(Math.round(m) % 60).padStart(2, '0')}`;
const ride = (a, b) => 6 + Math.abs(a - b) * 7;
const at = (h, m) => h * 60 + m;
const riders = [
  { id: 'ilse', name: 'Ilse', free: at(13, 35), done: [[at(9, 10), 2], [at(10, 5), 1], [at(11, 20), 0], [at(12, 10), 1], [at(12, 50), 0]], next: [
    { id: 'guest', at: 1, by: at(14, 15), what: 'Table flowers', to: 'the guesthouse', short: 'the guesthouse' },
    { id: 'uni', at: 3, by: at(14, 40), what: 'A farewell bunch', to: 'the reading room', short: 'the university' },
    { id: 'wedding', at: 4, by: at(14, 20), what: 'Bouquet and nine buttonholes', to: 'a wedding', short: 'the wedding' },
    { id: 'thanks', at: 5, by: at(15, 20), what: 'Dahlias, no card', to: 'a third floor', short: 'the dahlias' }] },
  { id: 'tarek', name: 'Tarek', free: at(13, 32), done: [[at(9, 25), 5], [at(10, 40), 4], [at(11, 25), 5], [at(12, 30), 3], [at(13, 28), 4]], next: [
    { id: 'clinic', at: 3, by: at(14, 5), what: 'Ranunculus', to: 'a waiting room', short: 'the clinic' },
    { id: 'hotel', at: 2, by: at(14, 35), what: 'Six vases', to: 'the station hotel', short: 'the hotel' },
    { id: 'birthday', at: 1, by: at(15, 30), what: 'Sweet peas', to: 'somebody turning ninety', short: 'the birthday' },
    { id: 'choir', at: 5, by: at(15, 40), what: 'One very large vase', to: 'the choir', short: 'the choir' }] },
  { id: 'wen', name: 'Wen', free: at(13, 31), done: [[at(9, 40), 0], [at(10, 30), 2], [at(11, 50), 3], [at(12, 55), 2], [at(13, 27), 1]], next: [
    { id: 'office', at: 0, by: at(14, 10), what: 'The Tuesday order', to: 'the harbour office', short: 'the harbour office' },
    { id: 'cafe', at: 2, by: at(14, 45), what: 'Two buckets of tulips', to: 'the kiosk', short: 'the kiosk' },
    { id: 'school', at: 4, by: at(15, 25), what: 'Sunflowers', to: 'the school play', short: 'the school' },
    { id: 'library', at: 1, by: at(15, 45), what: 'Eucalyptus', to: 'the library desk', short: 'the library' }] },
  { id: 'odile', name: 'Odile', free: at(13, 39), done: [[at(10, 15), 3], [at(11, 5), 4], [at(12, 20), 3], [at(13, 35), 4]], next: [
    { id: 'studio', at: 5, by: at(14, 0), what: 'Branches, tall ones', to: 'a photo studio', short: 'the studio' },
    { id: 'market', at: 2, by: at(15, 0), what: 'What the market did not sell', to: 'the soup kitchen', short: 'the kitchen' },
    { id: 'boat', at: 0, by: at(15, 40), what: 'A wreath', to: 'a boat', short: 'the boat' },
    { id: 'ward', at: 3, by: at(16, 0), what: 'Something yellow', to: 'ward six', short: 'the ward' }] },
];
let now = at(13, 40), picked = null, told = new Set(), flat = false;

function plan(rider, list = rider.next) {
  let [clock, place] = [Math.max(rider.free, 0), rider.done.at(-1)[1]];
  return list.map((stop) => {
    const leave = clock, arrive = clock + ride(place, stop.at);
    clock = arrive + DROP;
    place = stop.at;
    return { stop, leave, arrive, late: Math.max(0, Math.round(arrive - stop.by)) };
  });
}
const lateness = (legs) => legs.reduce((sum, l) => sum + (told.has(l.stop.id) ? 0 : l.late), 0);
const orders = (list) => (list.length < 2 ? [list] : list.flatMap((item, i) => orders([...list.slice(0, i), ...list.slice(i + 1)]).map((rest) => [item, ...rest])));

function worst() {
  const all = riders.flatMap((rider) => plan(rider).filter((l) => l.late && !told.has(l.stop.id)).map((leg) => ({ rider, leg })));
  return all.sort((a, b) => b.leg.late - a.leg.late)[0] || null;
}

function repair({ rider, leg }) {
  const best = orders(rider.next).map((list) => ({ list, cost: lateness(plan(rider, list)) })).sort((a, b) => a.cost - b.cost)[0];
  if (best.cost >= lateness(plan(rider))) return null;
  const was = rider.next.indexOf(leg.stop), is = best.list.indexOf(leg.stop);
  const passed = is < was ? best.list[is + 1] : best.list[is - 1];
  return { ...best, words: is === was ? `Ride in a better order` : `Take ${leg.stop.short} ${is < was ? 'before' : 'after'} ${passed.short}`, clean: best.cost === 0 };
}

const el = (tag, attrs, parent = map, words) => { const node = document.createElementNS(NS, tag); for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, v); if (words != null) node.textContent = words; parent.append(node); return node; };

function draw() {
  const tall = upright.matches, W = map.clientWidth, H = map.clientHeight;
  const names = tall ? 0 : 92, head = tall ? 34 : 6, foot = tall ? 6 : 26, clocks = tall ? 46 : 0;
  const from = tall ? at(11, 30) : OPENS, to = tall ? at(16, 0) : SHUTS;
  const t = (m) => (tall ? head + ((m - from) / (to - from)) * (H - head - foot) : names + ((m - from) / (to - from)) * (W - names - 12));
  const p = (place, r = 1.5) => (tall ? clocks + 14 + (place / 5) * (W - clocks - 34) + (r - 1.5) * 5 : head + 16 + (place / 5) * (H - head - foot - 34) + (r - 1.5) * 10);
  const xy = (m, place, r) => (tall ? [p(place, r), t(m)] : [t(m), p(place, r)]);
  map.setAttribute('viewBox', `0 0 ${W} ${H}`);
  map.replaceChildren();
  TOWN.forEach((name, i) => {
    const [x1, y1] = xy(from, i), [x2, y2] = xy(to, i);
    el('line', { class: 'street', x1, y1, x2, y2 });
    if (tall) el('text', { x: x1, y: i % 2 ? 26 : 10, 'text-anchor': i === 5 ? 'end' : i ? 'middle' : 'start' }, map, name.replace('University', 'Univ.'));
    else el('text', { x: 0, y: y1 + 5 }, map, name);
  });
  for (let h = Math.ceil(from / 60); h * 60 <= to; h++) {
    const [x, y] = xy(h * 60, 0);
    el('line', tall ? { class: 'grid', x1: clocks, x2: W, y1: y, y2: y } : { class: 'grid', x1: x, x2: x, y1: head, y2: H - foot });
    el('text', tall ? { class: 'hour', x: 0, y: y + 4 } : { class: 'hour', x, y: H - 4, 'text-anchor': 'middle' }, map, `${h}:00`);
  }
  const [nx, ny] = xy(now, 0), marks = [], rings = [], bikes = [];
  el('line', tall ? { class: 'now', x1: clocks, x2: W, y1: ny, y2: ny } : { class: 'now', x1: nx, x2: nx, y1: head, y2: H - foot });
  riders.forEach((rider, r) => {
    const colour = `var(--${rider.id})`, legs = plan(rider), path = [];
    const add = (m, place) => { if (m >= from) path.push([m, place]); };
    rider.done.forEach(([m, place], i) => { const before = rider.done[i - 1]; if (before) add(Math.max(before[0] + DROP, m - ride(before[1], place)), before[1]); add(m, place); });
    const d = (list) => list.map(([m, place], i) => `${i ? 'L' : 'M'}${xy(m, place, r).map((n) => n.toFixed(1)).join(' ')}`).join('');
    const last = rider.done.at(-1), first = legs[0];
    let here = [now, last[1]];
    if (first && now > first.leave) { const share = Math.min(1, (now - first.leave) / (first.arrive - first.leave)); here = [now, last[1] + (first.stop.at - last[1]) * share]; path.push([Math.max(from, first.leave), last[1]]); }
    path.push(here);
    el('path', { class: 'track', d: d(path), stroke: colour });
    const ahead = [here];
    for (const leg of legs) { if (leg.leave > now) ahead.push([leg.leave, ahead.at(-1)[1]]); ahead.push([leg.arrive, leg.stop.at]); }
    el('path', { class: 'track is-next', d: d(ahead), stroke: colour });
    for (const [m, place] of rider.done) if (m >= from) { const [cx, cy] = xy(m, place, r); el('circle', { cx, cy, r: 3.4, fill: 'var(--ground)' }); }
    legs.forEach((leg) => {
      const [cx, cy] = xy(leg.arrive, leg.stop.at, r), late = leg.late && !told.has(leg.stop.id);
      rings.push([cx, cy]);
      if (late) {
        const [bx, by] = xy(leg.stop.by, leg.stop.at, r);
        el('path', { class: 'promise', d: tall ? `M${bx - 11} ${by}h22M${bx} ${by}V${cy - 9}` : `M${bx} ${by - 11}v22M${bx} ${by}H${cx - 9}` });
        marks.push({ cx, cy, words: `${leg.late} min late` });
      }
      const g = el('g', { class: `halt${picked === leg.stop.id ? ' is-picked' : ''}`, tabindex: 0, role: 'button', 'aria-label': `${rider.name}, ${time(leg.arrive)}, ${leg.stop.what} for ${leg.stop.to}${leg.late ? `, ${leg.late} minutes late` : ''}` });
      el('circle', { cx, cy, r: 8, stroke: colour }, g);
      el('rect', { x: cx - 20, y: cy - 20, width: 40, height: 40, fill: 'transparent' }, g);
      const choose = () => { picked = picked === leg.stop.id ? null : leg.stop.id; render(); map.querySelector('.is-picked')?.focus(); };
      g.addEventListener('click', choose);
      g.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); choose(); } });
    });
    bikes.push({ rider, colour, spot: xy(...here, r) });
  });
  const along = tall ? 0 : 1, end = (tall ? W : H - foot) - 15;
  bikes.sort((a, b) => a.spot[along] - b.spot[along]);
  bikes.forEach(({ spot }, i) => { if (i) spot[along] = Math.max(spot[along], bikes[i - 1].spot[along] + 30); });
  bikes.reduceRight((limit, { spot }) => (spot[along] = Math.min(spot[along], limit)) - 30, end);
  for (const { rider, colour, spot: [cx, cy] } of bikes) {
    const bike = el('g', { class: `bike is-${rider.id}` });
    el('circle', { cx, cy, r: 14, fill: colour }, bike);
    el('text', { x: cx, y: cy + 1.5 }, bike, rider.name[0]);
  }
  for (const { cx, cy, words } of marks) {
    const above = [cx - 42, cy - 33], below = [cx - 42, cy + 13], left = [cx - 98, cy - 9.5], right = [cx + 14, cy - 9.5];
    const places = tall ? [left, right, below, above] : [above, below, right, left];
    const clear = ([x, y]) => x >= Math.max(names, clocks) && x + 84 <= W && y >= head && y + 19 <= H - foot
      && rings.every(([rx, ry]) => (rx === cx && ry === cy) || rx + 10 < x || rx - 10 > x + 84 || ry + 10 < y || ry - 10 > y + 19);
    const [x, y] = places.find(clear) || places[0];
    el('rect', { class: 'missback', x, y, width: 84, height: 19, rx: 3 });
    el('text', { class: 'miss', x: x + 42, y: y + 14, 'text-anchor': 'middle' }, map, words);
  }
}

function render() {
  const bad = worst(), fix = bad && repair(bad);
  $('#clock').textContent = time(now);
  $('#headline').textContent = bad ? `${bad.rider.name} will miss ${bad.leg.stop.short} by ${bad.leg.late} minute${bad.leg.late === 1 ? '' : 's'}` : 'Everybody gets their flowers on time';
  $('#under').textContent = !bad ? `${told.size ? 'One customer has the new time. ' : ''}The tightest is ${tightest()}.` : flat && bad.rider.id === 'wen' ? `A puncture by the station cost 25 minutes. ${TOWN[bad.leg.stop.at]} is waiting for ${time(bad.leg.stop.by)}.` : `A flat tyre at the harbour cost 40 minutes. ${TOWN[bad.leg.stop.at]} is waiting for ${time(bad.leg.stop.by)}.`;
  $('#do').hidden = !fix;
  if (fix) $('#do').textContent = fix.words;
  $('#tell').hidden = !bad;
  if (bad) $('#tell').textContent = `Tell them ${time(bad.leg.arrive)}`;
  $('#riders').innerHTML = riders.map((r) => { const leg = plan(r)[0]; return `<li><span class="line" style="background:var(--${r.id})"></span><b>${r.name}</b><span>${leg ? `${leg.stop.what} for ${leg.stop.to}` : 'Back to the shop, round finished'}</span><em>${leg ? time(leg.arrive) : ''}</em></li>`; }).join('');
  const shown = riders.some((r) => r.next.some((s) => s.id === picked)) ? picked : bad?.leg.stop.id;
  const rider = riders.find((r) => r.next.some((s) => s.id === shown)), i = rider ? rider.next.findIndex((s) => s.id === shown) : -1;
  if (shown !== picked) picked = null;
  if (rider) {
    const leg = plan(rider)[i], stop = leg.stop, room = Math.round(stop.by - leg.arrive);
    $('#what').textContent = `${stop.what}, for ${stop.to}`;
    $('#who').textContent = `${rider.name} is there at ${time(leg.arrive)}. The promise was ${time(stop.by)}, so ${told.has(stop.id) ? 'they know the new time' : room >= 0 ? `there ${room === 1 ? 'is 1 minute' : `are ${room} minutes`} to spare` : `that is ${-room} minutes late`}.`;
  } else {
    $('#what').textContent = 'Pick a stop on any line';
    $('#who').textContent = 'Its order, its promise and what moving it would do.';
  }
  $('#sooner').hidden = !rider || i === 0;
  $('#later').hidden = !rider || i === rider.next.length - 1;
  draw();
}

function tightest() {
  const legs = riders.flatMap((r) => plan(r).map((l) => ({ r, l, room: Math.round(l.stop.by - l.arrive) }))).filter((x) => x.room >= 0).sort((a, b) => a.room - b.room)[0];
  return legs ? `${legs.l.stop.short}, with ${legs.room} minute${legs.room === 1 ? '' : 's'} to spare` : 'the ride home';
}

function shift(by) {
  const id = picked || worst().leg.stop.id, rider = riders.find((r) => r.next.some((s) => s.id === id)), i = rider.next.findIndex((s) => s.id === id);
  picked = id;
  [rider.next[i], rider.next[i + by]] = [rider.next[i + by], rider.next[i]];
  render();
}

$('#do').addEventListener('click', () => { const bad = worst(), fix = bad && repair(bad); if (fix) { bad.rider.next = fix.list; render(); } });
$('#tell').addEventListener('click', () => { const bad = worst(); if (bad) { told.add(bad.leg.stop.id); render(); } });
$('#sooner').addEventListener('click', () => shift(-1));
$('#later').addEventListener('click', () => shift(1));
setInterval(() => {
  if (document.hidden || worst() || picked || now >= at(15, 55)) return;
  now += 1;
  for (const rider of riders) {
    const leg = plan(rider)[0];
    if (leg && now >= leg.arrive) { rider.done.push([leg.arrive, leg.stop.at]); rider.free = leg.arrive + DROP; rider.next.shift(); }
  }
  const wen = riders[2];
  if (!flat && now >= at(14, 12) && wen.next.length > 1) { flat = true; wen.free = Math.max(wen.free, now) + 25; }
  render();
}, 900);
upright.addEventListener('change', render);
new ResizeObserver(draw).observe(map);
render();
