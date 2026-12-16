import { reduced } from '../kit/sauce-motion.js';

export const $ = (s, r = document) => r.querySelector(s);
export const $$ = (s, r = document) => [...r.querySelectorAll(s)];
export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const root = document.documentElement;
export const still = reduced();
export const SPRING = 'linear(0, 0.065, 0.214, 0.395, 0.573, 0.729, 0.853, 0.944, 1.004, 1.04, 1.056, 1.059, 1.054, 1.044, 1.034, 1.023, 1.014, 1.008, 1.003, 0.999, 0.997, 0.997, 0.997, 0.997, 0.997, 0.998, 0.999, 0.999, 1, 1, 1)';

const tok = (n, el = root) => getComputedStyle(el).getPropertyValue(n).trim();
export const C = {};
export function readColours() {
  Object.assign(C, {
    bg: tok('--bg'), bg2: tok('--bg-2'), bg3: tok('--bg-3'), ink: tok('--ink'), ink2: tok('--ink-2'), ink3: tok('--ink-3'),
    soft: tok('--rule-soft'), accent: tok('--accent'), onAccent: tok('--on-accent'), dim: tok('--name-dim'), lamp: tok('--lamp') || '255, 226, 160',
  });
}
readColours();
export const lamp = (a) => `rgba(${C.lamp}, ${a})`;

export function fitCanvas(cv, scale = 1) {
  const r = cv.getBoundingClientRect();
  const d = Math.min(2, devicePixelRatio || 1) * scale;
  const w = Math.max(1, Math.round(r.width * d)), h = Math.max(1, Math.round(r.height * d));
  if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
  const ctx = cv.getContext('2d');
  ctx.setTransform(d, 0, 0, d, 0, 0);
  return { ctx, w: r.width, h: r.height };
}

export function flipText(el, text, i = 0) {
  if (!el || el.textContent === text) return;
  el.textContent = text;
  if (still) return;
  el.classList.remove('is-flip');
  el.style.setProperty('--d', i);
  void el.offsetWidth;
  el.classList.add('is-flip');
}

const fonts0 = Promise.race([document.fonts ? document.fonts.ready : Promise.resolve(), new Promise((r) => setTimeout(r, 2500))]);
export const fonts = fonts0.then(() => new Promise((r) => requestAnimationFrame(r)));
fonts0.then(() => root.classList.remove('js-wait'));

export function plate(ctx, x, y, w, h, n, fill, ink) {
  const r = Math.min(2, h * 0.2);
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.roundRect ? ctx.roundRect(x - w / 2, y - h / 2, w, h, r) : ctx.rect(x - w / 2, y - h / 2, w, h);
  ctx.fill();
  if (n == null || h < 9) return;
  ctx.fillStyle = ink;
  ctx.font = `600 ${Math.round(h * 0.66)}px "Azeret Mono", ui-monospace, monospace`;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(String(n), x, y + h * 0.04);
}

const FRAME = new Path2D('M8 17 L17.5 17 L14 8.5 Z M14 8.5 L27.5 8.5 L17.5 17 M27.5 8.5 L33 17 M26 6.5 L29.5 6.5 M12 6 L16.5 6');
const BODY = new Path2D('M14.5 6 L24.5 2.6 L28 7');
const HELMET = new Path2D('M25.2 -1.2 L30.6 0.2 L29.4 2.8 L24.4 2.2 Z');
export function bike(ctx, x, y, s, frame, rider, phase = 0, alpha = 1) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(x - 20 * s, y - 23.2 * s);
  ctx.scale(s, s);
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  ctx.strokeStyle = frame; ctx.lineWidth = 2.2;
  ctx.beginPath(); ctx.arc(8, 17, 6.2, 0, Math.PI * 2); ctx.moveTo(39.2, 17); ctx.arc(33, 17, 6.2, 0, Math.PI * 2); ctx.stroke();
  ctx.stroke(FRAME);
  const px = 17.5 + 4.2 * Math.cos(phase), py = 17 + 4.2 * Math.sin(phase);
  const mx = (14.5 + px) / 2, my = (6 + py) / 2;
  const kx = mx + 3.4, ky = my - 1.2;
  ctx.strokeStyle = rider; ctx.lineWidth = 3;
  ctx.stroke(BODY);
  ctx.beginPath(); ctx.moveTo(14.5, 6); ctx.lineTo(kx, ky); ctx.lineTo(px, py); ctx.stroke();
  ctx.fillStyle = rider; ctx.fill(HELMET);
  ctx.restore();
}
