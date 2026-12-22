import { aside } from '../../../../skills/sauce-app/kit/aside.js';

const NS = 'http://www.w3.org/2000/svg', DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const $ = (q) => document.querySelector(q);
const say = $('#say'), plot = $('#plot'), title = $('#title'), body = $('#data tbody');
const still = matchMedia('(prefers-reduced-motion: reduce)');
const total = (list) => list.reduce((a, b) => a + b, 0);
const shops = [...document.querySelectorAll('.without button')].map((button) => {
  const now = button.dataset.now.split(',').map(Number), before = button.dataset.before.split(',').map(Number);
  return { id: button.dataset.id, name: button.querySelector('span').textContent, now: total(now), before: total(before), days: { now, before }, button };
});
const WHY = { quayside: 'which was shut for two days', hill: 'which had the signing', boat: 'moored at a better lock', arcade: 'quieter on every day but one', station: 'which barely moved' };
const NOTE = { quayside: 'shut on Wednesday and Thursday', hill: 'a signing on Saturday', boat: 'a better lock to moor at', arcade: 'a little less every day', station: 'much as usual' };
const kept = aside(shops, { usual: 0.01 });
let view = 'days', result = kept.result;

const figure = (words, to, stop = '') => {
  const live = (part) => `<button type="button" data-view="${to}" aria-pressed="${view === to}">${part}</button>`;
  return stop ? `<span class="held">${live(words)}${stop}</span>` : live(words);
};
const names = (list) => (list.length < 2 ? list.join('') : `${list.slice(0, -1).join(', ')} and ${list.at(-1)}`);

function sentence() {
  const { now, change, direction, main, left, enough } = result;
  if (!enough) return 'Every shop is left out, so there is nothing to compare. Put one back.';
  const start = left.length ? `Without ${names(left.map((s) => s.name))} we sold` : 'Last week we sold';
  const books = figure(`${now.toLocaleString('en-GB')} books`, 'days', ',');
  if (direction === 'steady') return `${start} ${books} ${figure('the same', 'causes')} as the week before, give or take a boxful.`;
  const by = Math.max(1, Math.round(Math.abs(change) * 100));
  const how = figure(`${by}% ${direction === 'up' ? 'more' : 'fewer'}`, 'causes');
  const why = main.part > 0.5 ? `${main.part > 0.95 ? 'All' : 'Most'} of it is ${figure(main.name, main.id, ',')} ${WHY[main.id]}.` : `${figure(main.name, main.id)} did the most to it, ${WHY[main.id]}.`;
  return `${start} ${books} ${how} than the week before. ${why}`;
}

const jitter = (n) => { const x = Math.sin(n * 127.1) * 43758.5453; return x - Math.floor(x); };
const draw = (svg, tag, attrs, words) => { const el = document.createElementNS(NS, tag); for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v); if (words != null) el.textContent = words; svg.append(el); };

function stacks(svg, W, H, list) {
  const day = DAYS.map((_, i) => ({ now: total(list.map((s) => s.days.now[i])), before: total(list.map((s) => s.days.before[i])) }));
  const most = Math.max(...day.flatMap((d) => [d.now, d.before]), 80), foot = H - 44, book = (foot - 26) / Math.ceil(most / 10), each = W / 7, wide = Math.min(130, each * 0.58);
  day.forEach((d, i) => {
    const middle = each * (i + 0.5);
    for (const [kind, shift] of [['before', wide * 0.16], ['now', -wide * 0.16]]) {
      const count = d[kind] / 10;
      for (let b = 0; b < count; b++) {
        const part = Math.min(1, count - b), w = wide * (0.8 + jitter(i * 97 + b * 7 + (kind === 'now' ? 3 : 0)) * 0.2);
        draw(svg, 'rect', { class: kind, x: (middle + shift - w / 2 + (jitter(b * 13 + i) - 0.5) * wide * 0.08).toFixed(1), y: (foot - (b + part) * book).toFixed(1), width: w.toFixed(1), height: Math.max(1, book * part - 1.4).toFixed(1), rx: 1 });
      }
    }
    if (!d.now) draw(svg, 'text', { x: middle - wide * 0.16, y: foot - 8, 'text-anchor': 'middle', class: 'quiet' }, d.before ? 'shut' : '');
    draw(svg, 'text', { x: middle, y: foot + 18, 'text-anchor': 'middle' }, DAYS[i]);
    draw(svg, 'text', { x: middle, y: foot + 37, 'text-anchor': 'middle', class: 'quiet' }, d.now);
  });
  draw(svg, 'line', { x1: 0, x2: W, y1: foot, y2: foot });
  return { head: ['Day', 'Last week', 'The week before'], rows: day.map((d, i) => [DAYS[i], d.now, d.before]) };
}

function spines(svg, W, H) {
  const rows = [{ name: 'The week before', total: result.before }, ...result.causes.filter((c) => c.by), { name: 'Last week', total: result.now }];
  const tall = H / rows.length, label = Math.min(150, W * 0.3), end = 46, most = Math.max(result.before, ...rows.map((r) => r.total || 0)) * 1.03, x = (v) => label + (v / most) * (W - label - end), spine = x(10) - x(0);
  let at = result.before;
  rows.forEach((row, r) => {
    const foot = tall * (r + 1) - 8, height = tall - 18;
    const from = row.total != null ? 0 : Math.min(at, at + row.by), to = row.total != null ? row.total : Math.max(at, at + row.by);
    for (let v = from, i = 0; v < to - 0.5; v += 10, i++) {
      const h = height * (0.74 + jitter(r * 31 + i) * 0.26), w = Math.min(spine, x(to) - x(v));
      draw(svg, 'rect', { class: row.total != null ? (r ? 'now' : 'before') : row.by < 0 ? 'gone' : 'now', x: x(v).toFixed(1), y: (foot - h).toFixed(1), width: Math.max(0.8, w - (spine > 4 ? 1.4 : 0.5)).toFixed(1), height: h.toFixed(1) });
    }
    if (row.total == null) at += row.by;
    draw(svg, 'line', { x1: label, x2: W - end, y1: foot, y2: foot });
    draw(svg, 'text', { x: 0, y: foot - 6 }, row.name);
    if (row.total == null && W > 700) draw(svg, 'text', { x: label, y: foot - 6, class: 'quiet' }, NOTE[row.id]);
    draw(svg, 'text', { x: row.total != null ? W : x(to) + 6, y: foot - 6, 'text-anchor': row.total != null ? 'end' : 'start', class: 'quiet' }, row.total != null ? row.total.toLocaleString('en-GB') : `${row.by > 0 ? '+' : '\u2212'}${Math.abs(row.by)}`);
  });
  return { head: ['Step', 'Books'], rows: rows.map((r) => [r.name, r.total ?? r.by]) };
}

function render() {
  const without = result.left.map((s) => s.id);
  if (view !== 'days' && view !== 'causes' && without.includes(view)) view = 'days';
  const one = shops.find((s) => s.id === view), W = plot.clientWidth, H = plot.clientHeight;
  say.innerHTML = sentence();
  title.textContent = view === 'causes' ? 'Where the difference is, shop by shop' : one ? `${one.name} alone, day by day` : 'Books sold, day by day';
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
  svg.setAttribute('width', W);
  svg.setAttribute('height', H);
  svg.setAttribute('aria-hidden', 'true');
  plot.replaceChildren(svg);
  const list = one ? [one] : shops.filter((s) => !without.includes(s.id));
  const table = view === 'causes' ? spines(svg, W, H) : stacks(svg, W, H, list);
  $('#data caption').textContent = title.textContent;
  $('#data thead').innerHTML = `<tr>${table.head.map((h) => `<th scope="col">${h}</th>`).join('')}</tr>`;
  body.innerHTML = table.rows.map(([h, ...cells]) => `<tr><th scope="row">${h}</th>${cells.map((c) => `<td>${c}</td>`).join('')}</tr>`).join('');
  for (const s of shops) s.button.setAttribute('aria-pressed', String(without.includes(s.id)));
  for (const note of document.querySelectorAll('[data-shop]')) note.classList.toggle('is-out', without.includes(note.dataset.shop));
}

function swap(...parts) {
  if (still.matches) return render();
  for (const part of parts) part.classList.add('is-swapping');
  setTimeout(() => { render(); for (const part of parts) part.classList.remove('is-swapping'); }, 140);
}

say.addEventListener('click', (event) => {
  const to = event.target.closest('button')?.dataset.view;
  if (!to || to === view) return;
  view = to;
  for (const b of say.querySelectorAll('button')) b.setAttribute('aria-pressed', String(b.dataset.view === to));
  swap(plot);
});
for (const s of shops) s.button.addEventListener('click', () => { result = kept.toggle(s.id); if (!['days', 'causes'].includes(view)) view = 'days'; swap(say, plot); });
new ResizeObserver(() => { if (plot.firstElementChild?.getAttribute('width') !== String(plot.clientWidth)) render(); }).observe(plot);
render();
