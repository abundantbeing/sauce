import { draw } from '../../../../skills/sauce-app/kit/forms.js';

const $ = (q) => document.querySelector(q);
const STEP = 5, LENGTH = 73, START = 14 * 60 + 10;
const BANDS = { heat: [8, 10.5], damp: [93, 98], air: [0, 14] };
const clock = (m) => `${String(Math.floor(m / 60) % 24).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
const noise = (n) => { const x = Math.sin(n * 91.7) * 9301.3; return x - Math.floor(x) - 0.5; };
const calm = (seed, mean, swing, i) => mean + Math.sin((i + seed * 5) / 7) * swing * 0.6 + noise(seed * 100 + i) * swing;

const caves = [1, 2, 3, 4, 5].map((n) => ({ n, heat: [], damp: [], air: [], cause: null, silentFrom: n === 2 ? 43 : null }));
let minute = 0, now = START, chosen = 4, hush = 0;

function reading(cave, i) {
  const at = { heat: calm(cave.n, 9.1, 0.5, i), damp: calm(cave.n + 9, 95.6, 1, i), air: calm(cave.n + 20, 3 + cave.n * 1.3, 1.2, i) };
  if (cave.n === 4) {
    const open = Math.max(0, i - 62), warm = cave.cause ? Math.max(0, cave.peak * 0.8 ** (i - cave.since)) : 5.6 * (1 - Math.exp(-open / 7));
    at.heat += warm;
    at.damp -= warm * 0.62;
  }
  if (cave.silentFrom != null && i >= cave.silentFrom) at.damp = null;
  return at;
}

function push(cave, i) {
  const next = reading(cave, i);
  for (const key of ['heat', 'damp', 'air']) { cave[key].push(next[key] == null ? null : Math.round(next[key] * 10) / 10); if (cave[key].length > LENGTH) cave[key].shift(); }
}
for (const cave of caves) for (let i = 0; i < LENGTH; i++) push(cave, i);
minute = LENGTH;

function outFor(values, [lo, hi]) {
  let n = 0;
  while (n < values.length && values.at(-1 - n) != null && (values.at(-1 - n) > hi || values.at(-1 - n) < lo)) n += 1;
  return n * STEP;
}

const xs = () => Array.from({ length: LENGTH }, (_, i) => now - (LENGTH - 1 - i) * STEP);
const spec = () => {
  const cave = caves[chosen - 1];
  const started = LENGTH - 1 - (minute - 1 - 62), said = LENGTH - 1 - (minute - 1 - (cave.since ?? 0));
  return {
    form: 'strips', x: xs(), xFormat: clock, label: `Cave ${cave.n}, the last six hours`,
    events: cave.cause && started >= 0 ? [{ at: started, label: cave.cause }, ...(said >= started + 6 ? [{ at: Math.min(LENGTH - 1, said), label: 'put right' }] : [])] : [],
    strips: [
      { name: 'Warmth', unit: '\u00b0', values: cave.heat, band: BANDS.heat, min: 7, max: 16, format: (v) => v.toFixed(1) },
      { name: 'Damp', unit: '%', values: cave.damp, band: BANDS.damp, min: 90, max: 100, format: (v) => v.toFixed(0) },
      { name: 'Ammonia', unit: ' ppm', values: cave.air, band: BANDS.air, min: 0, max: 20, format: (v) => v.toFixed(0) },
    ],
  };
};
const strips = draw($('#strips'), spec());

function render() {
  const cave = caves[chosen - 1], out = outFor(cave.heat, BANDS.heat), warm = cave.heat.at(-1);
  strips.update(spec());
  $('#clock').textContent = clock(now);
  for (const button of document.querySelectorAll('[data-cave]')) {
    const c = caves[button.dataset.cave - 1], bad = outFor(c.heat, BANDS.heat) > 0;
    button.setAttribute('aria-pressed', String(c.n === chosen));
    button.classList.toggle('is-out', bad);
    button.querySelector('em').textContent = bad ? `${c.heat.at(-1).toFixed(1)}\u00b0, too warm` : c.silentFrom != null ? 'damp probe silent' : '';
  }
  const headline = $('#headline'), ask = $('#ask'), why = document.querySelector('.why');
  const text = out && cave.cause ? `Cave 4 is coming back, ${warm.toFixed(1)}\u00b0 and falling`
    : out ? `Cave 4 has been too warm for ${out} minutes`
    : cave.silentFrom != null ? `The damp probe in cave 2 went silent at ${clock(START - (72 - cave.silentFrom) * STEP)}`
    : cave.cause ? 'Cave 4 is back where it should be' : `Cave ${cave.n} is where it should be`;
  if (headline.textContent !== text) headline.textContent = text;
  why.hidden = !out || Boolean(cave.cause);
  ask.textContent = out && !cave.cause ? `What happened at ${clock(START - 50)}?`
    : cave.cause ? `Written down: ${cave.cause.toLowerCase()} at ${clock(START - 50)}, put right at ${clock(cave.saidAt)}.`
    : cave.silentFrom != null ? 'Nothing is guessed while it is silent. The other two still read.'
    : `Last looked at ${clock(now)}. The band has held all six hours.`;
}

for (const button of document.querySelectorAll('[data-cave]')) button.addEventListener('click', () => { chosen = +button.dataset.cave; render(); });
for (const button of document.querySelectorAll('[data-why]')) button.addEventListener('click', () => {
  const cave = caves[3];
  Object.assign(cave, { cause: button.dataset.why, since: minute - 1, saidAt: now, peak: cave.heat.at(-1) - 9.1 });
  render();
});
$('#strips').addEventListener('sauce:point', ({ detail }) => {
  if (!detail) { $('#read').textContent = 'Move along the strips to read all three at one moment.'; return; }
  const [time, heat, damp, air] = detail.row;
  const say = (v, unit) => (typeof v === 'number' ? `${v}${unit}` : 'no reading');
  $('#read').textContent = `At ${time}: ${say(heat, '\u00b0')}, damp ${say(damp, '%')}, ammonia ${say(air, ' ppm')}.`;
});
setInterval(() => {
  if (document.hidden || $('#strips').matches(':hover, :focus')) return;
  for (const cave of caves) push(cave, minute);
  minute += 1;
  now += STEP;
  render();
}, 2600);
render();
