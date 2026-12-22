const things = [...document.querySelectorAll('.thing')].map((el) => ({ el, id: el.id, name: el.querySelector('h3').textContent, left: +el.dataset.left, use: +el.dataset.use, unit: el.dataset.unit, pack: +el.dataset.pack, cost: +el.dataset.cost, packName: el.dataset.packname, packs: 0 }));
const line = document.querySelector('.line'), room = document.querySelector('.room'), busy = document.querySelector('#busy');
const headline = document.querySelector('#headline'), under = document.querySelector('#under'), list = document.querySelector('#list'), send = document.querySelector('#send'), undo = document.querySelector('#undo');
const WEEK = ['Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday', 'Monday', 'next Tuesday', 'next Wednesday'];
const COUNT = ['None', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'All ten'];
const HOURS_TO_MORNING = 0.7;
let day = 3, sent = null;

const due = () => day - 1 + HOURS_TO_MORNING;
const pace = () => 1 + busy.value / 100;
const daysLeft = (t) => t.left / (t.use * pace());
const isShort = (t) => daysLeft(t) < due();
const join = (names) => (names.length < 2 ? names.join('') : `${names.slice(0, -1).join(', ')} and ${names.at(-1)}`);
const money = (n) => `€${n.toLocaleString('en-GB')}`;
const many = (n, word) => `${n} ${word}${n === 1 ? '' : word.endsWith('x') ? 'es' : 's'}`;

function render() {
  const short = things.filter(isShort), when = WEEK[day];
  room.style.setProperty('--due', due());
  line.setAttribute('aria-valuenow', day);
  line.setAttribute('aria-valuetext', when);
  line.querySelector('b').textContent = `${when}, 07:00`;
  for (const t of things) {
    const days = daysLeft(t);
    t.el.style.setProperty('--days', Math.min(9.6, days).toFixed(2));
    t.el.style.setProperty('--more', (t.packs * t.pack / (t.use * pace())).toFixed(2));
    t.el.classList.toggle('is-short', isShort(t));
    t.el.querySelector('.tag b').textContent = `${days.toFixed(1)} days`;
    t.el.querySelector('.order').hidden = Boolean(sent) || !(isShort(t) || t.packs);
    t.el.querySelector('output').textContent = t.packs;
    t.el.querySelector('.less').disabled = !t.packs;
  }
  const chosen = things.filter((t) => t.packs), total = chosen.reduce((sum, t) => sum + t.packs * t.cost, 0);
  const left = short.filter((t) => !t.packs);
  how.textContent = +busy.value === 0 ? 'as busy as usual' : `${Math.abs(busy.value)}% ${busy.value > 0 ? 'busier' : 'quieter'}`;
  if (sent) {
    headline.textContent = `Ordered. ${COUNT[chosen.length]} ${chosen.length === 1 ? 'thing comes' : 'things come'} on ${when}`;
    under.textContent = short.length ? `Until then ${join(short.map((t) => t.name))} will run out for part of a day, so the van is asked to come first to you.` : 'Everything on the shelf lasts until the van is here.';
    list.textContent = `${money(total)}, on this month's account.`;
  } else {
    headline.textContent = short.length ? `${COUNT[short.length]} of these will not last until ${when}` : `All of it lasts until ${when}`;
    under.textContent = short.length ? `${when} at seven is the next delivery. Whatever stops short of the blue line runs out before it.` : 'Pull the blue line up to see what a late delivery would do.';
    list.textContent = chosen.length ? `${join(chosen.map((t) => `${many(t.packs, t.packName)} of ${t.name}`))}: ${money(total)}.` : short.length ? `${join(short.map((t) => t.name))} ${short.length === 1 ? 'falls' : 'fall'} short.` : 'Nothing to order today.';
  }
  const act = sent ? 'On its way' : !short.length && !chosen.length ? 'Nothing to order' : left.length ? 'Fill the gaps' : `Order for ${money(total)}`;
  send.textContent = act;
  send.setAttribute('aria-disabled', String(Boolean(sent) || (!short.length && !chosen.length)));
  undo.hidden = !sent && !chosen.length;
  undo.textContent = sent ? 'Take it back' : 'Clear';
}

function fillGaps() {
  for (const t of things) if (isShort(t) && !t.packs) t.packs = Math.max(1, Math.ceil(((due() + 4 - daysLeft(t)) * t.use * pace()) / t.pack));
}

function setDay(next) {
  const to = Math.min(8, Math.max(1, next));
  if (to !== day) { day = to; if (sent) sent = null; render(); }
}

const how = document.querySelector('#how');
line.hidden = false;
line.addEventListener('pointerdown', (event) => {
  line.setPointerCapture(event.pointerId);
  line.classList.add('is-held');
  const box = room.querySelector('.shelf').getBoundingClientRect(), tall = room.querySelector('.vessel').clientHeight;
  const move = (e) => setDay(Math.round((1 - (e.clientY - box.top) / tall) * 10 + 1 - HOURS_TO_MORNING));
  const stop = () => { line.classList.remove('is-held'); line.removeEventListener('pointermove', move); };
  line.addEventListener('pointermove', move);
  line.addEventListener('pointerup', stop, { once: true });
  line.addEventListener('pointercancel', stop, { once: true });
});
line.addEventListener('keydown', (event) => {
  const next = { ArrowUp: day + 1, ArrowRight: day + 1, ArrowDown: day - 1, ArrowLeft: day - 1, Home: 1, End: 8 }[event.key];
  if (next == null) return;
  event.preventDefault();
  setDay(next);
});
busy.addEventListener('input', () => { sent = null; render(); });
for (const t of things) {
  t.el.querySelector('.plus').addEventListener('click', () => { t.packs += 1; render(); });
  t.el.querySelector('.less').addEventListener('click', () => { t.packs = Math.max(0, t.packs - 1); render(); });
}
send.addEventListener('click', () => {
  if (send.getAttribute('aria-disabled') === 'true') return;
  if (things.some((t) => isShort(t) && !t.packs)) fillGaps();
  else sent = true;
  render();
});
undo.addEventListener('click', () => { if (sent) sent = null; else for (const t of things) t.packs = 0; render(); });
render();
