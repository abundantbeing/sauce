import { oval, reversePath } from './geometry.mjs';

function shape(d) {
  const nums = d.match(/[MLCZ]|-?[\d.]+/g), out = [];
  let i = 0, cmd = '', at = [0, 0], start = [0, 0], segs = [];
  const point = () => [Number(nums[i++]), Number(nums[i++])];
  while (i < nums.length) {
    if (/[MLCZ]/.test(nums[i])) cmd = nums[i++];
    if (cmd === 'M') { at = start = point(); cmd = 'L'; }
    else if (cmd === 'L') { const q = point(); segs.push([at, q]); at = q; }
    else if (cmd === 'C') { const a = point(), b = point(), q = point(); segs.push([at, a, b, q]); at = q; }
    else if (cmd === 'Z') { if (at[0] !== start[0] || at[1] !== start[1]) segs.push([at, start]); out.push(segs); segs = []; cmd = ''; }
  }
  return out;
}

const hole = (cx, cy, r) => reversePath(oval(cx, cy, r));
const petals = (n, spread, r) => Array.from({ length: n }, (_, i) => oval(50 + Math.cos((i * 2 * Math.PI) / n - Math.PI / 2) * spread, 50 + Math.sin((i * 2 * Math.PI) / n - Math.PI / 2) * spread, r));
const rays = (n) => Array.from({ length: n }, (_, i) => {
  const a = (i * 2 * Math.PI) / n, half = 0.17, at = (r, t) => [50 + Math.cos(a + t) * r, 50 + Math.sin(a + t) * r];
  const pts = [at(31, -half), at(50, 0), at(31, half)];
  return pts.map((q, k) => [q, pts[(k + 1) % 3]]);
});

export const OBJECTS = {
  droplet: shape('M50 3 C52 10 82 46 82 67 C82 85 68 98 50 98 C32 98 18 85 18 67 C18 46 48 10 50 3 Z'),
  flame: shape('M53 2 C58 24 84 40 84 66 C84 85 69 98 50 98 C31 98 16 85 16 66 C16 50 24 41 31 29 C34 38 38 44 44 46 C52 36 51 18 53 2 Z'),
  leaf: shape('M6 94 C2 48 30 8 95 5 C96 64 60 100 20 88 L58 44 L12 88 Z'),
  sun: [oval(50, 50, 26), ...rays(9)],
  moon: shape('M64 4 C34 6 14 27 14 53 C14 79 36 98 62 97 C76 96 87 90 94 79 C58 86 36 44 64 4 Z'),
  bolt: shape('M60 2 L16 57 L46 57 L36 98 L84 39 L54 39 L68 2 Z'),
  fish: [...shape('M3 50 C20 22 54 18 75 43 L97 24 L91 50 L97 76 L75 57 C54 82 20 78 3 50 Z'), hole(24, 45, 5)],
  bird: shape('M2 38 C20 20 40 27 50 47 C60 27 80 20 98 38 C82 36 64 48 50 78 C36 48 18 36 2 38 Z'),
  key: [oval(23, 50, 21), hole(23, 50, 9), ...shape('M42 44 L98 44 L98 72 L87 72 L87 56 L79 56 L79 67 L69 67 L69 56 L42 56 Z')],
  flower: [...petals(6, 27, 19), hole(50, 50, 11)],
  loaf: shape('M6 60 C6 34 26 22 50 22 C74 22 94 34 94 60 C94 74 86 80 76 80 L24 80 C14 80 6 74 6 60 Z M34 34 L28 56 L36 56 L42 34 Z M54 34 L48 56 L56 56 L62 34 Z M74 36 L68 56 L76 56 L82 40 Z').map((segs, i) => (i ? reversePath(segs) : segs)),
  sail: [...shape('M54 3 L54 76 L94 76 C90 48 76 20 54 3 Z'), ...shape('M46 18 L46 76 L10 76 C18 58 30 34 46 18 Z'), ...shape('M4 84 L96 84 L82 98 L20 98 Z')],
  ball: [oval(50, 50, 42)],
};

export const FLAT = { fish: 0.58, bird: 0.6, key: 0.52, loaf: 0.6 };

export const placeObject = (name, [x, y], size) => OBJECTS[name].map((segs) => segs.map((s) => s.map(([a, b]) => [x + ((a - 50) / 100) * size, y + ((b - 50) / 100) * size])));
