const $ = (q) => document.querySelector(q);
const pool = $('#pool'), still = matchMedia('(prefers-reduced-motion: reduce)');
const show = (t) => (t >= 60 ? `${Math.floor(t / 60)}:${(t % 60).toFixed(1).padStart(4, '0')}` : t.toFixed(1));
const list = (names) => (names.length < 2 ? names.join('') : `${names.slice(0, -1).join(', ')} and ${names.at(-1)}`);
const squad = [...document.querySelectorAll('.lane')].map((lane) => {
  const now = +lane.dataset.now, lo = +lane.dataset.lo, hi = +lane.dataset.hi, middle = (lo + hi) / 2;
  const off = now > hi ? now - hi : now < lo ? now - lo : 0;
  return { lane, id: lane.dataset.id, name: lane.querySelector('.who').textContent, now, lo, hi, middle, off, by: now - middle, swims: lane.dataset.swims.split(',').map(Number), note: '' };
});
const SPREAD = 4.6, slowest = Math.max(...squad.flatMap((s) => [s.now, s.hi])) + 0.8, fastest = Math.min(...squad.flatMap((s) => [s.now, s.lo])) - 0.8;
let mode = 'self';

const place = (s, t) => (mode === 'self' ? 50 - ((t - s.middle) / SPREAD) * 50 : ((slowest - t) / (slowest - fastest)) * 96 + 2);

function swim(changed) {
  const before = new Map(squad.map((s) => [s.id, s.lane.getBoundingClientRect().top]));
  const order = [...squad].sort((a, b) => (mode === 'self' ? Math.abs(b.off) - Math.abs(a.off) || Math.abs(b.by) - Math.abs(a.by) : a.now - b.now));
  if (changed) pool.append(...order.map((s) => s.lane));
  for (const s of squad) {
    const { lane } = s;
    lane.style.setProperty('--x', place(s, s.now).toFixed(2));
    lane.style.setProperty('--lo', place(s, s.hi).toFixed(2));
    lane.style.setProperty('--hi', place(s, s.lo).toFixed(2));
    lane.classList.toggle('is-slow', s.off > 0);
    lane.classList.toggle('is-quick', s.off < 0);
    lane.querySelector('.time small').textContent = s.off ? `${Math.abs(s.by).toFixed(1)} s ${s.off > 0 ? 'slower' : 'faster'}` : 'as usual';
    if (!changed || still.matches) continue;
    const by = before.get(s.id) - lane.getBoundingClientRect().top;
    if (by) lane.animate([{ transform: `translateY(${by}px)` }, { transform: 'none' }], { duration: 700, easing: 'cubic-bezier(.65,0,.35,1)' });
    lane.classList.remove('is-swimming');
    requestAnimationFrame(() => lane.classList.add('is-swimming'));
  }
  const slow = order.filter((s) => s.off > 0), quick = order.filter((s) => s.off < 0);
  $('#headline').textContent = mode === 'all' ? `${order[0].name} first in ${show(order[0].now)}, ${order.at(-1).name} last in ${show(order.at(-1).now)}`
    : `${slow.length ? `${list(slow.map((s) => s.name))} ${slow.length === 1 ? 'is' : 'are'} off their usual` : 'Everyone is at their usual'}${quick.length ? `. ${list(quick.map((s) => s.name))} ${quick.length === 1 ? 'is' : 'are'} ahead` : ''}`;
  $('#scale').children[1].textContent = mode === 'self' ? 'their usual' : 'seconds for the hundred';
  for (const button of document.querySelectorAll('[data-mode]')) button.setAttribute('aria-pressed', String(button.dataset.mode === mode));
}

function open(s) {
  const panel = s.lane.querySelector('.open'), button = s.lane.querySelector('.water'), shut = !panel.hidden;
  for (const other of squad) { other.lane.querySelector('.open').hidden = true; other.lane.querySelector('.water').setAttribute('aria-expanded', 'false'); }
  if (shut) return;
  const lo = Math.min(...s.swims) - 0.3, hi = Math.max(...s.swims) + 0.3;
  const dots = s.swims.map((t, i) => `<i style="left:${(2 + (i / (s.swims.length - 1)) * 95).toFixed(1)}%;bottom:${(((hi - t) / (hi - lo)) * 86 + 6).toFixed(1)}%" title="${show(t)}"></i>`).join('');
  panel.innerHTML = `<h2>${s.name}'s last twelve hundreds, faster is higher</h2><div class="dots" role="img" aria-label="${s.swims.map(show).join(', ')}">${dots}<span style="left:4%">October</span><span style="left:95%">today</span></div><form><label for="note-${s.id}">Leave a note on the kickboard</label><textarea id="note-${s.id}" maxlength="60" placeholder="Sleep first, then we talk about the turn">${s.note}</textarea><button type="submit">Leave it in the lane</button></form>`;
  panel.hidden = false;
  button.setAttribute('aria-expanded', 'true');
  panel.querySelector('form').addEventListener('submit', (event) => {
    event.preventDefault();
    s.note = panel.querySelector('textarea').value.trim();
    s.lane.querySelector('.board')?.remove();
    if (s.note) { const board = document.createElement('span'); board.className = 'board'; board.textContent = s.note; s.lane.querySelector('.pool').append(board); }
    open(s);
    button.focus();
  });
}

for (const s of squad) s.lane.querySelector('.water').addEventListener('click', () => open(s));
for (const button of document.querySelectorAll('[data-mode]')) button.addEventListener('click', () => { if (mode !== button.dataset.mode) { mode = button.dataset.mode; swim(true); } });
swim(false);
pool.append(...[...squad].sort((a, b) => Math.abs(b.off) - Math.abs(a.off) || Math.abs(b.by) - Math.abs(a.by)).map((s) => s.lane));
