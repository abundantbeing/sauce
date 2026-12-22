import { waiting, lift } from './requests.js';

const $ = (q) => document.querySelector(q);
const COUNT = ['No', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven'];
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const queue = [...waiting], log = [];
let open = queue[0], last = null, forget = 0, turning = 0, arrived = false;

function bringNight() {
  if ($('.night')) return;
  const night = Object.assign(new Image(2800, 1350), { alt: '', className: 'night', src: 'house/night.webp' });
  $('.over').before(night);
}

const sorted = () => [...queue].sort((a, b) => a.harm - b.harm);
const rooms = (r) => [r.room, ...(r.also ?? [])];
const make = (tag, text, name) => { const node = document.createElement(tag); if (text) node.textContent = text; if (name) node.className = name; return node; };
const picture = (id, mended) => `look/${id.toLowerCase()}${mended ? '-mended' : ''}.webp`;

const pins = new Map([...document.querySelectorAll('.pin')].map((pin) => [pin.dataset.id, pin]));
const outlines = new Map([...document.querySelectorAll('.room')].map((room) => [room.dataset.id, room]));

function showHouse() {
  for (const r of [...waiting, lift]) {
    const here = queue.includes(r), pin = pins.get(r.id), outline = outlines.get(r.id);
    pin.hidden = !here;
    pin.classList.toggle('is-open', r === open);
    pin.setAttribute('aria-current', r === open);
    outline.classList.toggle('is-waiting', here);
    outline.classList.toggle('is-open', r === open);
    for (const room of rooms(r)) document.querySelector(`.tile[data-room="${room}"]`)?.classList.toggle('is-on', r === lift ? here : !here);
  }
  $('.pour').classList.toggle('is-dry', !queue.includes(waiting[0]));
}

function showLook() {
  $('#look').src = picture(open.id);
  $('#look').alt = open.picture;
  $('#mended').src = picture(open.id, true);
  $('#mended').alt = '';
  $('.look').classList.remove('is-mended');
  $('.look').dataset.id = open.id;
  $('#soon').textContent = open.soon;
}

function showJob() {
  $('#where').textContent = `${open.where}, ${open.since}`;
  $('#what').textContent = open.what;
  $('#words').textContent = open.words;
  $('#facts').textContent = open.facts;
  $('#answers').replaceChildren(...open.answers.map(([label, note], i) => {
    const button = make('button'), key = make('kbd', String(i + 1));
    button.type = 'button';
    key.setAttribute('aria-hidden', 'true');
    button.append(key, make('b', label), make('span', note));
    button.addEventListener('click', () => answer(i));
    return button;
  }));
}

function showNext() {
  const rest = sorted().filter((r) => r !== open);
  $('#nh').textContent = !open ? 'What you settled' : rest.length ? 'After that' : 'Nothing after that';
  $('#next').replaceChildren(...(open ? rest.map((r) => {
    const li = make('li'), button = make('button');
    button.type = 'button';
    button.append(make('b', r.left), make('span', r.short));
    button.addEventListener('click', () => turnTo(r));
    li.append(button);
    return li;
  }) : log.map(({ request, i }) => {
    const li = make('li');
    li.append(make('b', request.where.replace(/, .*/, '')), make('span', request.answers[i][0]));
    return li;
  })));
}

function render() {
  const n = queue.length, done = !open;
  document.body.classList.toggle('is-done', done);
  document.body.classList.remove('is-settling');
  $('meta[name="theme-color"]').content = done ? '#2a1240' : '#ffb9c6';
  $('#lead').textContent = done ? 'Nobody is waiting' : `${COUNT[n]} ${n === 1 ? 'repair is' : 'repairs are'} waiting`;
  $('#how').textContent = done ? `${COUNT[log.length]} settled since noon, and every light is on because somebody is home.` : 'Worst first. Open a room to see what is wrong, then choose how to fix it.';
  $('#clock').textContent = `Tuesday 22 December, ${done ? '17:20' : '12:04'}`;
  $('#open').hidden = done;
  $('#again').hidden = !done;
  $('#news').hidden = !(open && open !== lift && queue.includes(lift));
  showHouse();
  showNext();
  if (done) return;
  showLook();
  showJob();
}

function turnTo(next) {
  clearTimeout(turning);
  open = next;
  $('#open').classList.add('is-leaving');
  turning = setTimeout(() => {
    render();
    $('#open').classList.remove('is-leaving');
    if (next && matchMedia('(max-width: 1080px)').matches) $('#open').scrollIntoView({ block: 'start', behavior: calm.matches ? 'instant' : 'smooth' });
  }, 170);
}

function answer(i) {
  if (!open || document.body.classList.contains('is-settling')) return;
  const request = open;
  last = { request, i };
  queue.splice(queue.indexOf(request), 1);
  log.push(last);
  bringNight();
  document.body.classList.add('is-settling');
  $('.look').classList.add('is-mended');
  $('#look').alt = '';
  $('#mended').alt = request.mended;
  $('#soon').textContent = request.answers[i][2];
  showHouse();
  $('#undo span').textContent = `${request.where.replace(/, .*/, '')}: ${request.answers[i][0].replace(/^./, (first) => first.toLowerCase())}`;
  $('#undo').hidden = false;
  clearTimeout(forget);
  forget = setTimeout(() => { $('#undo').hidden = true; last = null; }, 10000);
  clearTimeout(turning);
  turning = setTimeout(() => turnTo(sorted()[0] ?? null), 2400);
  if (log.length === 2 && !arrived) setTimeout(() => { arrived = true; if (!open) return; queue.push(lift); if (document.body.classList.contains('is-settling')) showHouse(); else render(); }, 6000);
}

function takeBack() {
  if (!last) return;
  queue.push(last.request);
  log.splice(log.indexOf(last), 1);
  $('#undo').hidden = true;
  document.body.classList.remove('is-settling');
  turnTo(last.request);
  last = null;
}

for (const r of [...waiting, lift]) for (const node of [pins.get(r.id), outlines.get(r.id)]) node.addEventListener('click', () => { if (queue.includes(r) && r !== open) turnTo(r); });
$('#undo button').addEventListener('click', takeBack);
$('#jump').addEventListener('click', () => turnTo(lift));
$('#again').addEventListener('click', () => { queue.splice(0, queue.length, ...waiting); log.length = 0; arrived = false; turnTo(queue[0]); });
addEventListener('keydown', (event) => {
  if (event.metaKey || event.ctrlKey || event.altKey) return;
  if (['1', '2', '3'].includes(event.key)) answer(+event.key - 1);
  if (event.key.toLowerCase() === 'z') takeBack();
});
render();
