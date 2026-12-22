import zlib from 'node:zlib';
import { area, far, flat, left, oval, sub, unit } from './geometry.mjs';

export function strokePolys(points, width, { cap = 'round', closed = false } = {}) {
  const r = width / 2, out = [];
  const pts = points.filter((p, i) => !i || far(p, points[i - 1]) > 0.01);
  if (closed && pts.length > 2) pts.push(pts[0]);
  for (let i = 1; i < pts.length; i++) {
    let [a, b] = [pts[i - 1], pts[i]];
    const d = unit(sub(b, a)), n = left(d);
    if (cap === 'square' && !closed) { if (i === 1) a = [a[0] - d[0] * r, a[1] - d[1] * r]; if (i === pts.length - 1) b = [b[0] + d[0] * r, b[1] + d[1] * r]; }
    out.push([[a[0] + n[0] * r, a[1] + n[1] * r], [a[0] - n[0] * r, a[1] - n[1] * r], [b[0] - n[0] * r, b[1] - n[1] * r], [b[0] + n[0] * r, b[1] + n[1] * r]]);
  }
  const from = cap === 'round' || closed ? 0 : 1, to = cap === 'round' || closed ? pts.length : pts.length - 1;
  for (let i = from; i < to; i++) out.push(flat(oval(pts[i][0], pts[i][1], r), 20).slice(0, -1));
  return out.map((poly) => (area(poly) < 0 ? [...poly].reverse() : poly));
}

export function fill(polys, { x, y, scale, width, height, rule = 'nonzero', rows = 4 }) {
  const cover = new Float32Array(width * height), edges = [];
  for (const poly of polys) {
    for (let i = 0; i < poly.length; i++) {
      const a = poly[i], b = poly[(i + 1) % poly.length];
      const ax = (a[0] - x) * scale, ay = (a[1] - y) * scale, bx = (b[0] - x) * scale, by = (b[1] - y) * scale;
      if (ay === by) continue;
      edges.push(ay < by ? [ay, by, ax, (bx - ax) / (by - ay), 1] : [by, ay, bx, (ax - bx) / (ay - by), -1]);
    }
  }
  edges.sort((a, b) => a[0] - b[0]);
  let next = 0, live = [];
  for (let line = 0; line < height * rows; line++) {
    const sy = (line + 0.5) / rows, row = Math.floor(line / rows) * width;
    while (next < edges.length && edges[next][0] <= sy) live.push(edges[next++]);
    live = live.filter((e) => e[1] > sy);
    if (!live.length) continue;
    const hits = live.map((e) => [e[2] + (sy - e[0]) * e[3], e[4]]).sort((a, b) => a[0] - b[0]);
    let wind = 0, from = 0;
    for (const [hx, dir] of hits) {
      const was = rule === 'evenodd' ? wind & 1 : wind;
      wind += dir;
      const is = rule === 'evenodd' ? wind & 1 : wind;
      if (!was && is) from = hx;
      else if (was && !is) span(cover, row, width, from, hx, 1 / rows);
    }
  }
  return cover;
}

function span(cover, row, width, x0, x1, amount) {
  const a = Math.max(0, x0), b = Math.min(width, x1);
  if (b <= a) return;
  const i0 = Math.floor(a), i1 = Math.min(width - 1, Math.floor(b));
  if (i0 === i1) { cover[row + i0] += (b - a) * amount; return; }
  cover[row + i0] += (i0 + 1 - a) * amount;
  for (let i = i0 + 1; i < i1; i++) cover[row + i] += amount;
  cover[row + i1] += (b - i1) * amount;
}

export const polysOf = (shape) => (shape.stroke
  ? shape.paths.flatMap((segs) => (shape.dash ? [segs] : [segs]).flatMap((s) => strokePolys(flat(s, 12), shape.stroke, { cap: shape.cap || 'round', closed: shape.closed })))
  : shape.paths.map((segs) => flat(segs, 12)));

export function canvas(width, height, color = [255, 255, 255]) {
  const px = new Float32Array(width * height * 3);
  for (let i = 0; i < width * height; i++) { px[i * 3] = color[0]; px[i * 3 + 1] = color[1]; px[i * 3 + 2] = color[2]; }
  return { width, height, px };
}

export function paint(board, cover, color, { dx = 0, dy = 0, width, height, alpha = 1 }) {
  for (let j = 0; j < height; j++) {
    const ty = j + dy;
    if (ty < 0 || ty >= board.height) continue;
    for (let i = 0; i < width; i++) {
      const a = Math.min(1, cover[j * width + i]) * alpha, tx = i + dx;
      if (a <= 0 || tx < 0 || tx >= board.width) continue;
      const k = (ty * board.width + tx) * 3;
      for (let c = 0; c < 3; c++) board.px[k + c] += (color[c] - board.px[k + c]) * a;
    }
  }
}

const CRC = Array.from({ length: 256 }, (_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
const crc = (buf) => { let c = 0xffffffff; for (const b of buf) c = CRC[(c ^ b) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
const chunk = (type, data) => {
  const head = Buffer.alloc(8), body = Buffer.concat([Buffer.from(type), data]), tail = Buffer.alloc(4);
  head.writeUInt32BE(data.length); tail.writeUInt32BE(crc(body));
  return Buffer.concat([head.subarray(0, 4), body, tail]);
};

export function png({ width, height, px }) {
  const raw = Buffer.alloc((width * 3 + 1) * height);
  for (let y = 0; y < height; y++) for (let x = 0; x < width * 3; x++) raw[y * (width * 3 + 1) + 1 + x] = Math.max(0, Math.min(255, Math.round(px[y * width * 3 + x])));
  const head = Buffer.alloc(13);
  head.writeUInt32BE(width, 0); head.writeUInt32BE(height, 4); head[8] = 8; head[9] = 2;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', head), chunk('IDAT', zlib.deflateSync(raw, { level: 6 })), chunk('IEND', Buffer.alloc(0))]);
}

export function spansAt(polys, y) {
  const hits = [];
  for (const poly of polys) {
    for (let i = 0; i < poly.length; i++) {
      const a = poly[i], b = poly[(i + 1) % poly.length];
      if ((a[1] <= y) === (b[1] <= y)) continue;
      hits.push([a[0] + ((y - a[1]) / (b[1] - a[1])) * (b[0] - a[0]), b[1] > a[1] ? 1 : -1]);
    }
  }
  hits.sort((p, q) => p[0] - q[0]);
  const out = [];
  let wind = 0, from = 0;
  for (const [x, dir] of hits) { const was = wind; wind += dir; if (!was && wind) from = x; else if (was && !wind) out.push([from, x]); }
  return out;
}
