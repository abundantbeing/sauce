#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const USAGE = `Sauce marks: draw candidate logo marks for one client, on a 24 grid, bold enough for a
16 pixel favicon. Every mark is drawn fresh from the client's own name and brief, so two
plumbers, or two vet clinics, never get the same mark.

  node marks.mjs --name "Holdline" --brief "an AI that answers the phone for vet clinics" [--out brand/marks]
                 [--color "#57c7a4"] [--ground "#121614"] [--only voice,time] [--seed 2]

It reads the name and the brief for what the business does (calls, bookings, water, heat, bread,
paws, leaves and so on), draws marks from those ideas first and a few shapes of the name's own
after, and writes each as an SVG (in --color, ready for favicon.svg) plus sheet.html to choose
from. --seed draws a new set for the same client. Pass the chosen file to sauce_brand.mjs as its
symbol, and use it beside the name in the header and the footer.`;

const f = (n) => Math.round(n * 10) / 10;
const pt = (x, y) => `${f(x)} ${f(y)}`;
const polar = (cx, cy, r, deg) => [cx + r * Math.cos((deg * Math.PI) / 180), cy + r * Math.sin((deg * Math.PI) / 180)];

const rect = (x, y, w, h, rx = Math.min(w, h) / 2) => `<rect x="${f(x)}" y="${f(y)}" width="${f(w)}" height="${f(h)}" rx="${f(Math.min(rx, w / 2, h / 2))}"/>`;
const disc = (x, y, r) => `<circle cx="${f(x)}" cy="${f(y)}" r="${f(r)}"/>`;
const shape = (d) => `<path d="${d}"/>`;
const cut = (...d) => `<path d="${d.join('')}" fill-rule="evenodd"/>`;
const line = (d, w = 3) => `<path d="${d}" fill="none" stroke="currentColor" stroke-width="${f(w)}" stroke-linecap="round" stroke-linejoin="round"/>`;
const turn = (deg, body) => (f(deg) ? `<g transform="rotate(${f(deg)} 12 12)">${body}</g>` : body);
const flip = (on, body) => (on ? `<g transform="matrix(-1 0 0 1 24 0)">${body}</g>` : body);

const rr = (x, y, w, h, r) => {
  r = Math.min(r, w / 2, h / 2);
  return `M${pt(x + r, y)}h${f(w - 2 * r)}a${f(r)} ${f(r)} 0 0 1 ${f(r)} ${f(r)}v${f(h - 2 * r)}a${f(r)} ${f(r)} 0 0 1 ${f(-r)} ${f(r)}h${f(2 * r - w)}a${f(r)} ${f(r)} 0 0 1 ${f(-r)} ${f(-r)}v${f(2 * r - h)}a${f(r)} ${f(r)} 0 0 1 ${f(r)} ${f(-r)}z`;
};
const ring = (cx, cy, r) => `M${pt(cx - r, cy)}a${f(r)} ${f(r)} 0 1 0 ${f(2 * r)} 0a${f(r)} ${f(r)} 0 1 0 ${f(-2 * r)} 0z`;
const poly = (points) => `M${points.map(([x, y]) => pt(x, y)).join('L')}z`;

function hash(text) {
  let h = 2166136261;
  for (const ch of text) { h ^= ch.codePointAt(0); h = Math.imul(h, 16777619); }
  return h >>> 0;
}

export function dice(text) {
  let a = hash(text) || 1;
  const next = () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  next.between = (lo, hi) => lo + (hi - lo) * next();
  next.pick = (list) => list[Math.floor(next() * list.length)];
  return next;
}

const leafPath = (x0, y0, x1, y1, bulge) => {
  const mx = (x0 + x1) / 2, my = (y0 + y1) / 2, dx = x1 - x0, dy = y1 - y0;
  const [nx, ny] = [-dy * bulge, dx * bulge];
  return `M${pt(x0, y0)}Q${pt(mx + nx, my + ny)} ${pt(x1, y1)}Q${pt(mx - nx, my - ny)} ${pt(x0, y0)}z`;
};

export const FAMILIES = {
  voice: {
    words: ['call', 'phone', 'voice', 'audio', 'talk', 'speak', 'answer', 'ring', 'listen', 'sound', 'hold', 'reception', 'podcast', 'radio', 'chat'],
    draw: {
      meter(d) {
        const n = d.pick([3, 4, 5]), gap = d.between(1.2, 2.2), w = (18 - gap * (n - 1)) / n;
        const peak = 1 + Math.floor(d() * (n - 2));
        const round = d.pick([w / 2, w * 0.3]);
        return Array.from({ length: n }, (_, i) => {
          const h = i === peak ? 18 : d.between(5, 15);
          return rect(3 + i * (w + gap), 12 - h / 2, w, h, round);
        }).join('');
      },
      waves(d) {
        const both = d() < 0.5, cx = both ? 12 : 7.5, core = d.between(3, 4), arcs = both ? 2 : d.pick([2, 3]), spread = d.between(38, 58);
        const body = d() < 0.5 ? disc(cx, 12, core) : rect(cx - core * 0.75, 12 - core * 1.6, core * 1.5, core * 3.2);
        const arc = (r, side) => {
          const [a, b] = side > 0 ? [-spread, spread] : [180 + spread, 180 - spread];
          const [x0, y0] = polar(cx, 12, r, a), [x1, y1] = polar(cx, 12, r, b);
          return line(`M${pt(x0, y0)}A${f(r)} ${f(r)} 0 0 ${side > 0 ? 1 : 0} ${pt(x1, y1)}`, 2.6);
        };
        let out = body;
        for (let i = 0; i < arcs; i++) {
          const r = core + 3 + i * 3.2;
          out += arc(r, 1);
          if (both) out += arc(r, -1);
        }
        return out;
      },
      bubble(d) {
        const rx = d.between(2.5, 6), tail = d.pick([6, 12, 18]), y = 3, h = d.between(13, 15);
        const holes = d() < 0.5
          ? [7, 12, 17].map((x) => ring(x, y + h / 2, 1.6)).join('')
          : [[7, 3], [10.9, 6], [14.8, 4.4]].map(([x, bh]) => rr(x, y + h / 2 - bh / 2, 2.2, bh, 1.1)).join('');
        return cut(rr(2.5, y, 19, h, rx), holes) + shape(poly([[tail - 2.5, y + h - 1], [tail + 2.5, y + h - 1], [tail + (tail < 12 ? -1.5 : 1.5), 21.5]]));
      },
    },
  },
  lines: {
    words: ['line', 'list', 'queue', 'task', 'work', 'log', 'text', 'doc', 'note', 'write', 'stack', 'copy', 'edit', 'news', 'journal', 'blog', 'letter'],
    draw: {
      stack(d) {
        const n = d.pick([3, 4]), h = n === 3 ? 4 : 3.2, gap = (16 - n * h) / (n - 1), align = d.pick(['left', 'right', 'centre', 'stagger']);
        const round = d.pick([h / 2, h * 0.3]);
        return Array.from({ length: n }, (_, i) => {
          const w = i === 0 ? 18 : d.between(6, 16);
          const x = align === 'left' ? 3 : align === 'right' ? 21 - w : align === 'centre' ? 12 - w / 2 : 3 + (i % 2) * (18 - w);
          return rect(x, 4 + i * (h + gap), w, h, round);
        }).join('');
      },
      page(d) {
        const k = d.pick([2, 3]), r = d.between(2, 4);
        const rows = Array.from({ length: k }, (_, i) => rr(7.5, 7.5 + i * 3.6, d.between(5, 9), 2.2, 1.1)).join('');
        return cut(rr(4.5, 2.5, 15, 19, r), rows);
      },
    },
  },
  time: {
    words: ['book', 'calendar', 'schedul', 'slot', 'diary', 'time', 'appoint', 'date', 'visit', 'clock', 'hour', 'shift', 'rota', 'planner'],
    draw: {
      dial(d) {
        const t = d.between(2.6, 3.6), a1 = d.pick([-90, -60, -30, 0, 30]), a2 = a1 + d.pick([90, 120, 150, 210]);
        const [x1, y1] = polar(12, 12, 4.6, a1), [x2, y2] = polar(12, 12, 3.2, a2);
        return cut(ring(12, 12, 10), ring(12, 12, 10 - t)) + line(`M${pt(x1, y1)}L12 12L${pt(x2, y2)}`, 2.6);
      },
      grid(d) {
        const k = d.pick([2, 3]), gap = 2.2, s = (18 - gap * (k - 1)) / k, chosen = Math.floor(d() * k * k), round = d.between(1, s / 3);
        const cells = [];
        for (let i = 0; i < k * k; i++) {
          const x = 3 + (i % k) * (s + gap), y = 3 + Math.floor(i / k) * (s + gap);
          cells.push(i === chosen ? rect(x, y, s, s, round) : disc(x + s / 2, y + s / 2, s * 0.2));
        }
        return cells.join('');
      },
    },
  },
  ai: {
    words: ['ai', 'agent', 'smart', 'auto', 'assistant', 'assist', 'mind', 'brain', 'intelligen', 'model', 'learns', 'robot', 'copilot'],
    draw: {
      spark(d) {
        const n = d.pick([4, 4, 5, 6]), inner = d.between(0.16, 0.3), spin = d.between(-20, 20);
        let out = '';
        for (let i = 0; i < n; i++) {
          const a = spin - 90 + (360 / n) * i, b = a + 360 / n;
          const [ox, oy] = polar(12, 12, 10, a), [cx, cy] = polar(12, 12, 10 * inner, a + 180 / n), [nx, ny] = polar(12, 12, 10, b);
          out += `${i ? '' : `M${pt(ox, oy)}`}Q${pt(cx, cy)} ${pt(nx, ny)}`;
        }
        return shape(`${out}z`);
      },
      nodes(d) {
        const k = d.pick([3, 4]), spin = d.between(0, 360 / k), big = Math.floor(d() * k);
        const at = Array.from({ length: k }, (_, i) => polar(12, 12, 7.4, spin + (360 / k) * i));
        return line(poly(at), 2.4) + at.map(([x, y], i) => disc(x, y, i === big ? 3.4 : 2.6)).join('');
      },
    },
  },
  flow: {
    words: ['flow', 'sync', 'loop', 'route', 'dispatch', 'send', 'deliver', 'ship', 'move', 'connect', 'relay', 'courier', 'logistic', 'freight', 'transfer'],
    draw: {
      route(d) {
        const bend = d.between(4, 9), mirror = d() < 0.5;
        return flip(mirror, line(`M5.5 18.5C5.5 ${f(18.5 - bend)} 18.5 ${f(5.5 + bend)} 18.5 5.5`, 3) + disc(5.5, 18.5, d.between(2.6, 3.4)) + disc(18.5, 5.5, d.between(2.6, 3.4)));
      },
      chevrons(d) {
        const k = d.pick([2, 3]), step = k === 2 ? 6 : 4.6, x0 = 12 - ((k - 1) * step) / 2 - 2.5, depth = d.between(5, 7);
        const body = Array.from({ length: k }, (_, i) => line(`M${pt(x0 + i * step, 12 - depth)}L${pt(x0 + i * step + 5, 12)}L${pt(x0 + i * step, 12 + depth)}`, 3)).join('');
        return turn(d.pick([0, 0, -90, -45]), body);
      },
    },
  },
  water: {
    words: ['plumb', 'water', 'drain', 'leak', 'pipe', 'flood', 'pool', 'wash', 'rain', 'drop', 'aqua', 'bath', 'shower', 'tap', 'clean', 'laundr'],
    draw: {
      drop(d) {
        const R = d.between(6, 7.4), cy = 21.5 - R, lean = d.between(0.9, 1.4), top = d.between(2, 3.4);
        const outline = `M12 ${f(top)}C12 ${f(top)} ${pt(12 - R, cy - R * lean)} ${pt(12 - R, cy)}A${f(R)} ${f(R)} 0 0 0 ${pt(12 + R, cy)}C${pt(12 + R, cy - R * lean)} 12 ${f(top)} 12 ${f(top)}z`;
        const mark = d.pick(['shine', 'band', 'none', 'twin']);
        if (mark === 'twin') {
          const small = (dx, k) => `M${pt(dx, 2.5 + (1 - k) * 8)}C${pt(dx, 2.5 + (1 - k) * 8)} ${pt(dx - R * k, cy - R * k * lean + (1 - k) * 6)} ${pt(dx - R * k, cy + (1 - k) * 4)}A${f(R * k)} ${f(R * k)} 0 0 0 ${pt(dx + R * k, cy + (1 - k) * 4)}C${pt(dx + R * k, cy - R * k * lean + (1 - k) * 6)} ${pt(dx, 2.5 + (1 - k) * 8)} ${pt(dx, 2.5 + (1 - k) * 8)}z`;
          return shape(small(8.5, 0.72)) + shape(small(16, 0.56));
        }
        const hole = mark === 'shine' ? ring(12 - R * 0.42, cy + R * 0.2, d.between(1.3, 1.9)) : mark === 'band' ? rr(12 - R * 0.6, cy + R * 0.1, R * 1.2, 1.8, 0.9) : '';
        return turn(d.between(-14, 14), hole ? cut(outline, hole) : shape(outline));
      },
      elbow(d) {
        const t = d.between(4, 5.6), r = d.between(4, 7);
        const R = r + t, cx = 21 - R, cy = 5 + R;
        const body = shape(`M3 5H${f(cx)}A${f(R)} ${f(R)} 0 0 1 21 ${f(cy)}V21H${f(21 - t)}V${f(cy)}A${f(r)} ${f(r)} 0 0 0 ${f(cx)} ${f(5 + t)}H3z`);
        return flip(d() < 0.5, body + disc(21 - t / 2, 21.5, 1.4));
      },
    },
  },
  heat: {
    words: ['heat', 'boiler', 'warm', 'fire', 'furnace', 'hvac', 'gas', 'stove', 'kiln', 'oven', 'grill', 'smoke', 'bbq', 'candle', 'forge', 'weld'],
    draw: {
      flame(d) {
        const R = d.between(5.4, 6.6), cy = 21.5 - R, tx = 12 + d.between(-2.4, 2.4), lick = d.between(0.9, 1.7);
        const outline = `M${pt(tx, 2.5)}C${pt(tx + R * 0.9, 6.5)} ${pt(12 + R, cy - R * 0.7)} ${pt(12 + R, cy)}A${f(R)} ${f(R)} 0 0 1 ${pt(12 - R, cy)}C${pt(12 - R, cy - R * 0.8)} ${pt(12 - R * 0.6, cy - R * lick)} ${pt(12 - R * 0.3, cy - R * (lick + 0.3))}C${pt(12 - R * 0.1, 9)} ${pt(tx - 1, 5)} ${pt(tx, 2.5)}z`;
        return d() < 0.5 ? cut(outline, ring(12, cy + R * 0.25, R * 0.38)) : shape(outline);
      },
      rising(d) {
        const k = d.pick([2, 3]), gap = k === 2 ? 6 : 5, x0 = 12 - ((k - 1) * gap) / 2, amp = d.between(1.4, 2.2);
        const waves = Array.from({ length: k }, (_, i) => {
          const x = x0 + i * gap;
          return line(`M${pt(x, 15)}C${pt(x - amp * 2, 12.5)} ${pt(x + amp * 2, 9.5)} ${pt(x, 7)}C${pt(x - amp * 2, 5.5)} ${pt(x, 4)} ${pt(x, 3.5)}`, 2.8);
        }).join('');
        return waves + rect(3, 18, 18, 3.6, d.between(1, 1.8));
      },
    },
  },
  power: {
    words: ['electric', 'power', 'energy', 'solar', 'charg', 'volt', 'battery', 'spark', 'wire', 'light'],
    draw: {
      bolt(d) {
        const j = () => d.between(-0.9, 0.9);
        const points = [[13.5 + j(), 2], [4.5, 13.5 + j()], [10.5 + j(), 13.5], [9.5 + j(), 22], [19.5, 10.5 + j()], [13.5 + j(), 10.5]];
        if (d() < 0.5) return shape(poly(points));
        const s = (v) => 12 + (v - 12) * 0.62;
        return cut(ring(12, 12, 10.5), poly(points.map(([x, y]) => [s(x), s(y)])));
      },
    },
  },
  home: {
    words: ['home', 'house', 'roof', 'build', 'property', 'estate', 'rooms', 'rental', 'stay', 'let', 'apartment', 'flat', 'renovat', 'interior', 'architect', 'joiner', 'carpent'],
    draw: {
      gable(d) {
        const apex = d.between(2, 4.5), eave = d.between(9, 11.5), dw = d.between(3.6, 5), dh = d.between(5, 7.5), dx = d.pick([12 - dw / 2, 6.5, 17.5 - dw]);
        const house = poly([[12, apex], [21.5, eave], [21.5, 21], [2.5, 21], [2.5, eave]]);
        const window = d() < 0.5 ? rr(dx < 10 ? 14.5 : 6, eave + 1.5, 3.4, 3.4, 0.8) : '';
        return cut(house, rr(dx, 21 - dh, dw, dh + 2, 1.2), window);
      },
      roofs(d) {
        const k = d.pick([2, 3]), pitch = d.between(5, 7.5), gap = k === 2 ? 6 : 4.4;
        const roofs = Array.from({ length: k }, (_, i) => line(`M3 ${f(4 + pitch + i * gap)}L12 ${f(4 + i * gap)}L21 ${f(4 + pitch + i * gap)}`, 3)).join('');
        return roofs + (d() < 0.5 ? rect(15.5, 3, 2.8, 4.5, 0.8) : '');
      },
    },
  },
  money: {
    words: ['invoic', 'pay', 'paid', 'money', 'bill', 'account', 'bank', 'ledger', 'tax', 'price', 'quote', 'cash', 'fund', 'finance', 'budget', 'wage', 'payroll', 'loan', 'insur'],
    draw: {
      coins(d) {
        const n = d.pick([3, 4]), h = n === 3 ? 4.6 : 3.6, gap = 0.9;
        const bars = Array.from({ length: n }, (_, i) => {
          const w = d.between(11, 18), x = 12 - w / 2 + d.between(-2, 2);
          return rect(Math.max(3, Math.min(21 - w, x)), 21 - (i + 1) * h - i * gap, w, h);
        }).join('');
        return bars;
      },
      receipt(d) {
        const teeth = d.pick([3, 4, 5]), w = 14, x = 5, step = w / teeth;
        let edge = `M${x} 2.5H${x + w}V21.5`;
        for (let i = teeth; i > 0; i--) edge += `L${pt(x + (i - 0.5) * step, 19.4)}L${pt(x + (i - 1) * step, 21.5)}`;
        const rows = rr(8, 6.5, d.between(6, 8), 2.4, 1.2) + rr(8, 11, d.between(3.5, 6), 2.4, 1.2);
        return cut(`${edge}z`, rows);
      },
    },
  },
  shield: {
    words: ['secur', 'safe', 'guard', 'protect', 'trust', 'privacy', 'lock', 'alarm', 'defen', 'cyber'],
    draw: {
      shield(d) {
        const w = d.between(7.5, 9), top = d.between(4.5, 6.5);
        const outline = `M12 2l${f(w)} ${f(top - 2.5)}v6c0 5.4-3.6 9.3-${f(w)} 10.8C${pt(12 - w + 3.6, 20.5)} ${pt(12 - w, 16.6)} ${pt(12 - w, 11.2)}v-6z`;
        const mark = d.pick(['dot', 'band', 'none']);
        return mark === 'dot' ? cut(outline, ring(12, 11, d.between(2.2, 3))) : mark === 'band' ? cut(outline, rr(8, 9.6, 8, 2.6, 1.3)) : shape(outline);
      },
    },
  },
  food: {
    words: ['bake', 'bread', 'cafe', 'coffee', 'kitchen', 'restaur', 'food', 'cook', 'chef', 'eat', 'pizza', 'cake', 'pastr', 'deli', 'brew', 'beer', 'wine', 'bar', 'diner', 'bistro', 'cater', 'menu', 'tea', 'soup', 'noodle', 'taco'],
    draw: {
      bowl(d) {
        const depth = d.between(7, 9), rim = d.between(10.5, 12.5), k = d.pick([1, 2, 3]), gap = k === 1 ? 0 : k === 2 ? 5 : 4.2;
        const steam = Array.from({ length: k }, (_, i) => {
          const x = 12 - ((k - 1) * gap) / 2 + i * gap;
          return line(`M${pt(x, rim - 2.4)}C${pt(x - 2, rim - 4.4)} ${pt(x + 2, rim - 6.4)} ${pt(x, rim - 8.4)}`, 2.4);
        }).join('');
        return steam + shape(`M2.5 ${f(rim)}h19a9.5 ${f(depth)} 0 0 1 -19 0z`);
      },
      loaf(d) {
        const k = d.pick([2, 3, 4]), lean = d.between(1.4, 2.4), top = d.between(4.5, 7);
        const crust = `M3 ${f(19.5)}V${f(top + 6)}C3 ${pt(top, 7)} ${f(top)} 12 ${f(top)}C17 ${pt(top, 21)} ${pt(top + 6, 21)} 19.5Q21 21 19.5 21H4.5Q3 21 3 19.5z`;
        const span = 12 / k;
        const scores = Array.from({ length: k }, (_, i) => {
          const x = 6 + span * i + span / 2 - 0.8;
          return poly([[x, top + 3.2], [x + 1.6, top + 3.2], [x + 1.6 + lean, top + 9], [x + lean, top + 9]]);
        }).join('');
        return cut(crust, scores);
      },
    },
  },
  pets: {
    words: ['dog', 'cat', 'pet', 'vet', 'pupp', 'kennel', 'groom', 'paw', 'walker', 'animal', 'horse', 'kitten'],
    draw: {
      paw(d) {
        const spread = d.between(24, 34), reach = d.between(7.2, 8.4), toe = d.between(2, 2.5);
        const toes = [-1.5, -0.5, 0.5, 1.5].map((s) => { const [x, y] = polar(12, 15.5, reach, -90 + s * spread); return disc(x, y + (Math.abs(s) > 1 ? 1.4 : 0), toe); }).join('');
        const pad = shape(`M${pt(7.4, 17)}C${pt(7.4, 13.6)} ${pt(10, 12.2)} 12 ${f(12.2)}C${pt(14, 12.2)} ${pt(16.6, 13.6)} ${pt(16.6, 17)}C${pt(16.6, 19.6)} ${pt(14.6, 20.6)} 12 ${f(20)}C${pt(9.4, 20.6)} ${pt(7.4, 19.6)} ${pt(7.4, 17)}z`);
        return turn(d.between(-18, 18), toes + pad);
      },
      bone(d) {
        const r = d.between(2.4, 3), body = disc(5.6, 9.6, r) + disc(9.6, 5.6, r) + disc(14.4, 18.4, r) + disc(18.4, 14.4, r) + line('M7.6 7.6L16.4 16.4', d.between(3.6, 4.6));
        return turn(d.pick([0, 90, -15, 15]), body);
      },
    },
  },
  garden: {
    words: ['garden', 'plant', 'flower', 'florist', 'landscap', 'tree', 'leaf', 'green', 'grow', 'farm', 'seed', 'botan', 'nurser', 'herb', 'organic', 'forest', 'lawn'],
    draw: {
      leaf(d) {
        const bulge = d.between(0.36, 0.48);
        const outline = leafPath(4.5, 19.5, 19.5, 4.5, bulge);
        const vein = poly([[6.4, 18.6], [16.8, 8.2], [17.6, 9], [7.2, 19.4]]);
        return flip(d() < 0.5, d() < 0.6 ? cut(outline, vein) : shape(outline));
      },
      sprout(d) {
        const l = d.between(5, 7), r = d.between(4.5, 7), h = d.between(9, 12);
        return line(`M12 21.5V${f(21.5 - h)}`, 2.8) + shape(leafPath(12, 21.5 - h + 2, 12 - l, 21.5 - h - l * 0.5, 0.36)) + shape(leafPath(12, 21.5 - h * 0.55, 12 + r, 21.5 - h * 0.55 - r * 0.6, 0.36));
      },
    },
  },
  health: {
    words: ['clinic', 'dental', 'dentist', 'physio', 'health', 'care', 'therap', 'medic', 'doctor', 'nurse', 'pharma', 'osteo', 'chiro', 'wellbeing', 'hospital'],
    draw: {
      plus(d) {
        const w = d.between(5.6, 7.2), round = d.between(1, w / 2), arm = d.between(18, 19.5);
        return rect(12 - w / 2, 12 - arm / 2, w, arm, round) + rect(12 - arm / 2, 12 - w / 2, arm, w, round);
      },
      disc(d) {
        const w = d.between(3, 3.8), arm = d.between(10, 12);
        const plus = poly([[12 - w / 2, 12 - arm / 2], [12 + w / 2, 12 - arm / 2], [12 + w / 2, 12 - w / 2], [12 + arm / 2, 12 - w / 2], [12 + arm / 2, 12 + w / 2], [12 + w / 2, 12 + w / 2], [12 + w / 2, 12 + arm / 2], [12 - w / 2, 12 + arm / 2], [12 - w / 2, 12 + w / 2], [12 - arm / 2, 12 + w / 2], [12 - arm / 2, 12 - w / 2], [12 - w / 2, 12 - w / 2]]);
        return turn(0, cut(d() < 0.5 ? ring(12, 12, 10.5) : rr(1.5, 1.5, 21, 21, d.between(4, 7)), plus));
      },
    },
  },
  beauty: {
    words: ['hair', 'salon', 'barber', 'nail', 'beauty', 'spa', 'skin', 'makeup', 'lash', 'brow', 'stylist', 'cosmet', 'tattoo'],
    draw: {
      scissors(d) {
        const r = d.between(3, 3.6), open = d.between(3, 6);
        const handles = cut(ring(6.5, 17.5, r), ring(6.5, 17.5, r - 1.5)) + cut(ring(17.5, 17.5, r), ring(17.5, 17.5, r - 1.5));
        return handles + line(`M8.6 14.8L${pt(12 + open, 2.5)}M15.4 14.8L${pt(12 - open, 2.5)}`, 2.8);
      },
      comb(d) {
        const n = d.pick([5, 6, 7]), back = d.between(4, 5.5), gap = 18 / n;
        const teeth = Array.from({ length: n }, (_, i) => rect(3 + i * gap + gap * 0.2, 4 + back - 1, gap * 0.6, d.between(10, 14), gap * 0.3)).join('');
        return turn(d.pick([0, -20, 20]), rect(3, 4, 18, back, back / 2) + teeth);
      },
    },
  },
  fitness: {
    words: ['gym', 'fitness', 'yoga', 'pilates', 'run', 'coach', 'train', 'sport', 'climb', 'box', 'swim', 'cycle', 'bike', 'athlet', 'dance', 'martial'],
    draw: {
      weight(d) {
        const plates = d.pick([1, 2]), h = d.between(11, 14);
        let body = rect(5, 10.6, 14, 2.8, 1.4);
        for (let i = 0; i < plates; i++) {
          const ph = h - i * 4;
          body += rect(2.5 + i * 3, 12 - ph / 2, 2.6, ph, 1.3) + rect(18.9 - i * 3, 12 - ph / 2, 2.6, ph, 1.3);
        }
        return turn(d.pick([0, -30, -45]), body);
      },
      pulse(d) {
        const a = d.between(4, 8), b = d.between(4, 8), x = d.between(8, 11);
        return line(`M2.5 13H${f(x - 2)}L${pt(x, 13 - a)}L${pt(x + 3, 13 + b)}L${pt(x + 5.5, 9)}L${pt(x + 7, 13)}H21.5`, 3);
      },
    },
  },
  learn: {
    words: ['school', 'tutor', 'learn', 'course', 'teach', 'class', 'study', 'lesson', 'academ', 'educat', 'college', 'library', 'read', 'book club', 'exam'],
    draw: {
      open(d) {
        const curve = d.between(1, 2.4), gap = d.between(0.8, 1.6);
        const page = (side) => {
          const x = 12 + side * gap / 2, out = 12 + side * 9.5;
          return shape(`M${pt(x, 6)}C${pt(x + side * 3, 4.5 - curve)} ${pt(out - side * 3, 4.5 - curve)} ${pt(out, 5.5)}V${f(19.5)}C${pt(out - side * 3, 18.5 - curve)} ${pt(x + side * 3, 18.5 - curve)} ${pt(x, 20.5)}z`);
        };
        return page(-1) + page(1);
      },
      cap(d) {
        const depth = d.between(4.5, 6);
        return shape(poly([[12, 3.5], [22, 8.5], [12, 8.5 + depth], [2, 8.5]])) + shape(`M6 ${f(11)}V${f(16)}Q12 ${f(19.5)} 18 16V11L12 ${f(8.5 + depth + 1)}z`) + line(`M20.5 9.5V${f(d.between(14, 17))}`, 2);
      },
    },
  },
  travel: {
    words: ['travel', 'trip', 'tour', 'flight', 'holiday', 'hotel', 'map', 'guide', 'journey', 'adventur', 'explor', 'hostel', 'camp', 'taxi', 'driv'],
    draw: {
      pin(d) {
        const R = d.between(7.2, 8.4), cy = 2 + R, hole = d.between(2.4, 3.4);
        const outline = `M12 22C12 22 ${pt(12 - R, cy + R * 0.6)} ${pt(12 - R, cy)}A${f(R)} ${f(R)} 0 0 1 ${pt(12 + R, cy)}C${pt(12 + R, cy + R * 0.6)} 12 22 12 22z`;
        return cut(outline, d() < 0.5 ? ring(12, cy, hole) : rr(12 - hole, cy - hole, hole * 2, hole * 2, 1));
      },
      compass(d) {
        const a = d.between(20, 70), w = d.between(2.6, 3.4);
        const [nx, ny] = polar(12, 12, 6.8, -90 + a), [sx, sy] = polar(12, 12, 6.8, 90 + a), [lx, ly] = polar(12, 12, w, a + 180), [rx2, ry2] = polar(12, 12, w, a);
        return cut(ring(12, 12, 10.5), ring(12, 12, 8.4)) + shape(poly([[nx, ny], [rx2, ry2], [sx, sy], [lx, ly]]));
      },
    },
  },
};

export const FORMS = {
  dots(d) {
    let bits = 0;
    while ([...bits.toString(2)].filter((b) => b === '1').length < 4 || (bits & 16) === 0 && d() < 0.3) bits = Math.floor(d() * 512);
    const r = d.between(2.4, 3);
    return Array.from({ length: 9 }, (_, i) => (bits >> i) & 1 ? disc(5 + (i % 3) * 7, 5 + Math.floor(i / 3) * 7, r) : '').join('');
  },
  orbit(d) {
    const a = d.between(0, 360), [x, y] = polar(12, 12, 8.6, a);
    return cut(ring(12, 12, 10), ring(12, 12, 7.2)) + disc(12, 12, d.between(3, 4.2)) + disc(x, y, d.between(2.4, 3.2));
  },
  links(d) {
    const t = d.between(2.6, 3.4), r = d.between(5.6, 6.6), off = d.between(3.2, 4.4), tilt = d.pick([1, -1]);
    const [ax, ay, bx, by] = [12 - off, 12 - off * tilt * 0.5, 12 + off, 12 + off * tilt * 0.5];
    return cut(ring(ax, ay, r), ring(ax, ay, r - t)) + cut(ring(bx, by, r), ring(bx, by, r - t));
  },
  steps(d) {
    const n = d.pick([2, 3]), s = n === 2 ? 9 : 6.4, round = d.between(1, s / 2.5);
    const up = d() < 0.5;
    return Array.from({ length: n }, (_, i) => rect(3 + i * s, up ? 21 - (i + 1) * s : 3 + i * s * 0.4, s - 0.6, (i + 1) * s * (up ? 1 : 0.6) + (up ? 0 : s * 0.4), round)).join('');
  },
  petals(d) {
    const n = d.pick([3, 4, 5, 6]), spin = d.between(0, 360 / n), len = d.between(8.5, 10), bulge = d.between(0.24, 0.34);
    return Array.from({ length: n }, (_, i) => { const [x, y] = polar(12, 12, len, spin + (360 / n) * i); return shape(leafPath(12, 12, x, y, bulge)); }).join('');
  },
};

export function words(text) {
  return new Set(String(text || '').toLowerCase().split(/[^a-z0-9]+/).filter(Boolean));
}

const says = (said, stem) => [...said].some((w) => w === stem || (stem.length > 3 && w.startsWith(stem)));

export function rank(name, brief) {
  const said = words(`${name} ${brief}`);
  const parts = String(name || '').toLowerCase().match(/[a-z]+/g) || [];
  const score = (fam) => fam.words.reduce((n, w) => n + (says(said, w) ? 1 : 0) + (parts.some((part) => part !== w && part.includes(w) && w.length > 3) ? 2 : 0), 0);
  return Object.entries(FAMILIES).map(([id, fam]) => ({ id, score: score(fam) })).filter((x) => x.score > 0).sort((a, b) => b.score - a.score).map((x) => x.id);
}

export function draw({ name, brief = '', seed = '', only } = {}) {
  const order = only || rank(name, brief).slice(0, 3);
  const key = `${String(name).toLowerCase().trim()}|${String(brief).toLowerCase().trim()}|${seed}`;
  const out = [];
  for (const fam of order) for (const [id, make] of Object.entries(FAMILIES[fam].draw)) out.push({ file: `mark-${fam}-${id}.svg`, body: make(dice(`${key}|${fam}|${id}`)) });
  const forms = Object.entries(FORMS);
  const start = hash(key) % forms.length;
  for (let i = 0; i < (only ? 0 : order.length ? 2 : 4); i++) {
    const [id, make] = forms[(start + i) % forms.length];
    out.push({ file: `mark-form-${id}.svg`, body: make(dice(`${key}|form|${id}`)) });
  }
  return out;
}

export function svg(body, color = 'currentColor') {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="${color}" color="${color}">${body}</svg>\n`;
}

const escape = (text) => String(text).replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[ch]);

function luminance(hex) {
  const m = String(hex).match(/^#?([0-9a-f]{6}|[0-9a-f]{3})$/i);
  if (!m) return null;
  const full = m[1].length === 3 ? [...m[1]].map((ch) => ch + ch).join('') : m[1];
  const [r, g, b] = [0, 2, 4].map((i) => { const v = parseInt(full.slice(i, i + 2), 16) / 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function contrast(a, b) {
  const [x, y] = [luminance(a), luminance(b)];
  if (x === null || y === null) return 21;
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
}

export function sheet(name, items, color, ground) {
  const light = '#ffffff', dark = '#141414';
  const grounds = [[ground, contrast(color, ground) >= 3 ? color : contrast(dark, ground) > contrast(light, ground) ? dark : light]];
  const other = contrast(ground, light) > contrast(ground, dark) ? light : dark;
  grounds.push([other, contrast(color, other) >= 3 ? color : other === light ? dark : light]);
  const title = escape(name);
  const tile = (it, bg, fg) => `<figure style="background:${bg};color:${fg}"><div class="row">${[16, 24, 48, 96].map((s) => `<span style="width:${s}px;height:${s}px">${svg(it.body).trim()}</span>`).join('')}</div>
<div class="nav"><span style="width:22px;height:22px">${svg(it.body).trim()}</span><b>${title}</b></div><figcaption>${it.file}</figcaption></figure>`;
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>${title}: marks</title>
<style>body{margin:24px;font:14px system-ui;background:#ececec}h1{font-size:18px}.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(320px,1fr));gap:12px}
figure{margin:0;padding:16px;border-radius:12px}.row{display:flex;align-items:end;gap:16px}.row span,.nav span{display:inline-block}.row svg,.nav svg{width:100%;height:100%;display:block}
.nav{display:flex;align-items:center;gap:10px;margin-top:14px;font:600 18px system-ui}figcaption{margin-top:10px;font:13px ui-monospace,monospace;opacity:.7}</style></head>
<body><h1>${title}: candidate marks, most fitting first</h1><div class="grid">
${items.map((it) => grounds.map(([bg, fg]) => tile(it, bg, fg)).join('')).join('\n')}
</div></body></html>`;
}

function args(argv) {
  const o = {};
  for (let i = 0; i < argv.length; i++) if (argv[i].startsWith('--')) o[argv[i].slice(2)] = argv[i + 1] && !argv[i + 1].startsWith('--') ? argv[++i] : true;
  return o;
}

function main() {
  const o = args(process.argv.slice(2));
  if (o.help || !o.name) { console.log(USAGE); return o.name ? 0 : 2; }
  let only;
  if (o.only) {
    only = String(o.only).split(',').map((x) => x.trim()).filter(Boolean);
    const unknown = only.filter((x) => !FAMILIES[x]);
    if (unknown.length || !only.length) { console.error(`unknown --only ${unknown.join(', ') || '(empty)'}; use ${Object.keys(FAMILIES).join(', ')}`); return 2; }
  }
  const out = path.resolve(o.out || 'brand/marks');
  fs.mkdirSync(out, { recursive: true });
  const color = o.color || '#1d1d1f';
  const ground = o.ground || '#f3efe7';
  const items = draw({ name: o.name, brief: o.brief, seed: o.seed ?? '', only });
  for (const it of items) fs.writeFileSync(path.join(out, it.file), svg(it.body, color));
  fs.writeFileSync(path.join(out, 'sheet.html'), sheet(o.name, items, color, ground));
  const ideas = only || rank(o.name, o.brief).slice(0, 3);
  console.log(`${items.length} marks for ${o.name}, most fitting first (${ideas.length ? ideas.join(', ') : 'shapes of the name alone'}):`);
  for (const it of items) console.log(`  ${it.file}`);
  console.log(`Open ${path.join(out, 'sheet.html')} to choose, or --seed 2 for a new set. Pass the chosen file to sauce_brand.mjs as "symbol".`);
  return 0;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) process.exitCode = main();
