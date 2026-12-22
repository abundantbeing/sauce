import { clamp, ease } from './board.js';

const INKS = ['#401d0b', '#67270b', '#9c340d', '#bf4818', '#e0611d', '#fd862a', '#f7a43a', '#ffb74c', '#ffd481', '#fff0b8'];
const GLYPHS = '.:;-=+×x*%#@';
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
const FRAME = 1000 / 30, STILL = 12;
const { abs, ceil, exp, floor, hypot, max, min, round, sin } = Math;

export function plate(host, scene, motion) {
  const canvas = host.querySelector('canvas'), ctx = canvas.getContext('2d', { alpha: false });
  if (!ctx) return;
  const type = document.createElement('canvas'), pen = type.getContext('2d');
  const hand = { u: .5, v: .5, gain: 0 }, aim = { u: .5, v: .5, gain: 0 };
  let cells = [], picture = null, step = 0, time = STILL, age = motion.still ? 99 : 0, seen = false, loop = 0, last = 0, letGo = 0;

  function setType() {
    type.width = step * GLYPHS.length;
    type.height = step * INKS.length;
    pen.textAlign = 'center';
    pen.textBaseline = 'middle';
    pen.font = `600 ${round(step * 1.13)}px monospace`;
    INKS.forEach((ink, y) => {
      pen.fillStyle = ink;
      [...GLYPHS].forEach((glyph, x) => pen.fillText(glyph, (x + .5) * step, (y + .52) * step));
    });
  }

  function wordsIn(bounds, pad) {
    const range = document.createRange();
    return [...host.querySelectorAll('h1 span, p')].map((node) => {
      range.selectNodeContents(node);
      const box = range.getBoundingClientRect();
      return { x: (box.left + box.right) / 2 - bounds.left, y: (box.top + box.bottom) / 2 - bounds.top, across: box.width / 2 + pad, down: box.height / 2 + pad };
    });
  }

  function lay() {
    const bounds = host.getBoundingClientRect(), { width, height } = bounds;
    if (width < 1 || height < 1) return;
    const ratio = min(2, devicePixelRatio || 1), wide = width > 700, size = max(wide ? 8 : 7, min(12, width / 158));
    const cols = ceil(width / size), rows = ceil(height / size), words = wordsIn(bounds, size * 1.1), ramp = min(width * .07, height * .12);
    canvas.width = round(width * ratio);
    canvas.height = round(height * ratio);
    step = round(size * ratio);
    setType();
    picture = scene({ cols, rows, wide });
    cells = [];
    for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
      const x = (i + .5) * size, y = height - (rows - j - .5) * size;
      let clear = ramp;
      for (const word of words) clear = min(clear, hypot(max(0, abs(x - word.x) - word.across), max(0, abs(y - word.y) - word.down)));
      if (clear < 1) continue;
      const seed = abs(sin(29.39 * i + 81.72 * j) * 211.7) % 1;
      cells.push({ i, j, left: round(x * ratio - step / 2), top: round(y * ratio - step / 2), fade: ease(clear / ramp), grain: (BAYER[(i % 4) + (j % 4) * 4] / 16 - .5) * .09 + (seed - .5) * .05, seed: seed * .16 });
    }
    draw(0);
    host.classList.add('drawn');
  }

  function draw(dt) {
    if (!picture) return;
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    picture.pose(time, dt, hand, age);
    for (const cell of cells) {
      const level = picture.shade(cell.i, cell.j, time, hand) * cell.fade + cell.grain;
      if (level < .09) continue;
      const ink = min(INKS.length - 1, floor(level * 8)), glyph = floor(clamp(level * .86 + cell.seed) * (GLYPHS.length - 1));
      ctx.drawImage(type, glyph * step, ink * step, step, step, cell.left, cell.top, step, step);
    }
  }

  function tick(now) {
    loop = requestAnimationFrame(tick);
    if (last && now - last < FRAME - 2) return;
    const dt = last ? min((now - last) / 1000, .1) : 0, follow = 1 - exp(-dt / .11);
    last = now;
    time += dt;
    age += dt;
    hand.u += (aim.u - hand.u) * (hand.gain < .02 ? 1 : follow);
    hand.v += (aim.v - hand.v) * (hand.gain < .02 ? 1 : follow);
    hand.gain += (aim.gain - hand.gain) * (1 - exp(-dt / (aim.gain ? .16 : .34)));
    draw(dt);
  }

  function sync() {
    cancelAnimationFrame(loop);
    last = 0;
    if (seen && !motion.still && !document.hidden) loop = requestAnimationFrame(tick);
    else if (motion.still) { age = 99; hand.gain = aim.gain = 0; draw(1); }
  }

  function release() { aim.gain = 0; }

  function guide(event) {
    if (motion.still || !event.isPrimary) return;
    const bounds = host.getBoundingClientRect();
    aim.u = clamp((event.clientX - bounds.left) / bounds.width);
    aim.v = clamp((event.clientY - bounds.top) / bounds.height);
    aim.gain = 1;
    clearTimeout(letGo);
    if (event.pointerType !== 'mouse') letGo = setTimeout(release, 1600);
  }

  for (const name of ['pointerdown', 'pointermove']) host.addEventListener(name, guide, { passive: true });
  for (const name of ['pointerleave', 'pointercancel']) host.addEventListener(name, (event) => { if (event.pointerType === 'mouse') release(); }, { passive: true });
  addEventListener('blur', release);
  document.addEventListener('visibilitychange', sync);
  document.fonts.ready.then(lay);
  new ResizeObserver(lay).observe(host);
  new IntersectionObserver(([entry]) => { seen = entry.isIntersecting; sync(); }, { threshold: .12 }).observe(host);
  motion.watch(sync);
  lay();
}
