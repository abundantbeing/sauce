import { checks } from './checks.js';

const $ = (q) => document.querySelector(q);
const SVG = 'http://www.w3.org/2000/svg';
const FRAMES = 30, STEP = 46;
const COUNT = ['No', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten', 'Eleven', 'Twelve'];
const slider = $('#day'), wheel = $('#wheel'), canvas = $('#turning'), calm = matchMedia('(prefers-reduced-motion: reduce)');
const today = new Date(2026, 11, 22);
let picked = null, answer = 'Not today';

const dateOf = (n) => { const d = new Date(today); d.setDate(d.getDate() + n); return d; };
const long = (n) => dateOf(n).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' }).replace(',', '');
const short = (n) => dateOf(n).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', ...(n > 300 && { year: 'numeric' }) });
const ago = (n) => (n === 1 ? 'yesterday' : n === 2 ? 'two days ago' : `${n} days ago`);
const at = () => +slider.value;
const isOut = (c) => c.days == null || c.days < at();
const node = (name, attributes) => { const made = document.createElementNS(SVG, name); for (const [key, value] of Object.entries(attributes)) made.setAttribute(key, value); return made; };

const defs = node('defs', {});
$('#cabins').append(defs);
checks.forEach((c, i) => {
  const clip = node('clipPath', { id: `cabin-${i}` }), points = c.shape.split(' ').map((pair) => pair.split(',').map(Number));
  clip.append(node('polygon', { points: c.shape }));
  defs.append(clip);
  c.x = points.reduce((sum, [x]) => sum + x, 0) / points.length;
  c.y = points.reduce((sum, [, y]) => sum + y, 0) / points.length;
  c.node = node('g', { class: 'cabin', tabindex: 0, role: 'button' });
  c.node.append(node('image', { href: 'wheel/dark.webp', width: 1313, height: 1260, 'clip-path': `url(#cabin-${i})` }), node('polygon', { points: c.shape }));
  c.node.addEventListener('click', () => pick(c));
  c.node.addEventListener('keydown', (event) => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); pick(c); } });
  $('#cabins').append(c.node);
  c.tick = document.createElement('i');
  $('#ticks').append(c.tick);
});

const turning = { frames: [], phase: 0, running: false, stopping: false, before: 0 };
function loadFrames() {
  if (turning.frames.length) return;
  turning.frames = Array.from({ length: FRAMES }, (_, i) => Object.assign(new Image(), { src: `wheel/turn/${String(i).padStart(2, '0')}.webp` }));
}
function turn(now) {
  if (!turning.running) return;
  if (now - turning.before >= STEP) {
    const frame = turning.frames[turning.phase], pen = canvas.getContext('2d');
    if (frame.complete && frame.naturalWidth) {
      turning.before = now;
      pen.clearRect(0, 0, canvas.width, canvas.height);
      pen.drawImage(frame, 0, 0, canvas.width, canvas.height);
      wheel.classList.add('is-turning');
      canvas.hidden = false;
      turning.phase = (turning.phase + 1) % FRAMES;
      if (turning.stopping && turning.phase === 0) { turning.running = turning.stopping = false; wheel.classList.remove('is-turning'); canvas.hidden = true; return; }
    }
  }
  requestAnimationFrame(turn);
}
function setTurning(yes) {
  if (calm.matches) return;
  if (yes) { loadFrames(); turning.stopping = false; if (!turning.running) { turning.running = true; requestAnimationFrame(turn); } }
  else if (turning.running) turning.stopping = true;
}

function why(c) {
  if (c.days == null) return `has no proof yet. Needs ${c.proof}.`;
  if (c.days < 0) return `ran out ${ago(-c.days)}. Needs ${c.proof}.`;
  return `runs out on ${short(c.days)}. Book it before then.`;
}

function say(text) {
  if (answer === text) return;
  answer = text;
  $('#word').replaceChildren(...text.split(' ').flatMap((part) => [Object.assign(document.createElement('span'), { textContent: part }), ' ']));
  $('#word').classList.remove('is-new');
  requestAnimationFrame(() => $('#word').classList.add('is-new'));
}

function render() {
  const missing = checks.filter(isOut).sort((a, b) => (a.days ?? -999) - (b.days ?? -999)), yes = !missing.length, now = at() === 0;
  const next = checks.filter((c) => !isOut(c)).sort((a, b) => a.days - b.days)[0];
  say(yes ? (now ? 'Yes today' : 'Still yes') : now ? 'Not today' : 'Not then');
  document.body.classList.toggle('is-yes', yes);
  $('#ask').textContent = `Would the big wheel pass if they came ${now ? 'today' : `on ${short(at())}`}?`;
  $('#date').textContent = `${long(at())}${now ? ', today' : ''}`;
  $('#proved').textContent = 24 - missing.length;
  $('#coming').textContent = next ? `Next to run out: ${next.name.toLowerCase()}, ${short(next.days)}` : 'Every proof has run out by then';
  const how = `${COUNT[missing.length] ?? missing.length} ${missing.length === 1 ? 'cabin' : 'cabins'}`;
  $('#because').textContent = yes ? 'All 24 cabins are lit, so the wheel turns.' : now ? `${how} ${missing.length === 1 ? 'is' : 'are'} dark, so the wheel stands still.` : `${how} would be dark by then.`;
  $('#fix').replaceChildren(...(yes && next ? [next] : missing.slice(0, 3)).map((c) => {
    const li = document.createElement('li'), p = document.createElement('p'), b = document.createElement('b');
    b.textContent = c.name;
    p.append(b, ` ${why(c)}`);
    li.append(p);
    if (c.days == null || c.days < 0) {
      const button = Object.assign(document.createElement('button'), { type: 'button', textContent: `Add the ${c.proof.includes('film') ? 'film' : 'photo'}` });
      button.addEventListener('click', () => prove(c));
      li.append(button);
    }
    li.addEventListener('pointerenter', () => c.node.classList.add('is-named'));
    li.addEventListener('pointerleave', () => c.node.classList.remove('is-named'));
    return li;
  }));
  if (missing.length > 3) $('#fix').append(Object.assign(document.createElement('li'), { className: 'more', textContent: `and ${missing.length - 3} more by then, the other dark cabins` }));
  for (const c of checks) {
    c.node.classList.toggle('is-out', isOut(c));
    c.node.classList.toggle('is-soon', !isOut(c) && c.days - at() < 10);
    c.node.classList.toggle('is-picked', c === picked);
    c.node.setAttribute('aria-label', `${c.name}, ${isOut(c) ? 'not proved' : `proved until ${short(c.days)}`}`);
    c.tick.hidden = c.days == null || c.days < 0 || c.days > 90;
    c.tick.style.setProperty('--at', (c.days ?? 0) / 90);
    c.tick.classList.toggle('is-past', isOut(c));
  }
  slider.style.setProperty('--at', at() / 90);
  slider.setAttribute('aria-valuetext', `${long(at())}, ${24 - missing.length} of 24 proved`);
  showAbout();
  setTurning(yes);
}

function showAbout() {
  const about = $('#about');
  about.hidden = !picked;
  if (!picked) return;
  const c = picked, name = document.createElement('b');
  name.textContent = c.name;
  about.replaceChildren(name, isOut(c) && (c.days == null || c.days < 0) ? `${c.days == null ? 'No proof yet' : `Ran out ${ago(-c.days)}`}. Waiting for ${c.who}.` : `${c.proof[0].toUpperCase()}${c.proof.slice(1)}, from ${c.who}. Good until ${short(c.days)}.`);
  about.style.left = `${(c.x / 13.13).toFixed(1)}%`;
  about.style.top = `${(c.y / 12.6).toFixed(1)}%`;
  about.dataset.side = c.x > 656 ? 'left' : 'right';
}

function pick(c) { picked = picked === c ? null : c; render(); }
function prove(c) {
  c.days = c.lasts;
  c.node.classList.remove('is-named');
  if (checks.filter((other) => other.days == null || other.days < 0).length < 2) loadFrames();
  picked = null;
  render();
  ($('#fix button') ?? slider).focus({ preventScroll: true });
}

document.addEventListener('pointerdown', (event) => { if (picked && !event.target.closest('.cabin, .about')) { picked = null; render(); } });
slider.addEventListener('input', () => { picked = null; render(); });
render();
