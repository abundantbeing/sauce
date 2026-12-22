import { lerp } from './geometry.mjs';

export function rgb(hex) {
  const m = String(hex).trim().match(/^#?([0-9a-f]{6}|[0-9a-f]{3})$/i);
  if (!m) return null;
  const full = m[1].length === 3 ? [...m[1]].map((c) => c + c).join('') : m[1];
  return [0, 2, 4].map((i) => parseInt(full.slice(i, i + 2), 16));
}

const toHex = (c) => `#${c.map((v) => Math.round(v).toString(16).padStart(2, '0')).join('')}`;
const luminance = (c) => { const [r, g, b] = c.map((v) => { const s = v / 255; return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };

export function contrast(a, b) {
  const [x, y] = [luminance(rgb(a)), luminance(rgb(b))];
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
}

const blend = (a, b, t) => rgb(a).map((v, i) => lerp(v, rgb(b)[i], t));

export function palette({ ink, accent, ground, third, fourth } = {}) {
  const base = { ink: ink || '#16130f', ground: ground || '#ffffff', light: '#ffffff', dark: '#000000' };
  base.accent = accent || toHex(blend(base.ink, base.ground, 0.42));
  base.third = third || toHex(blend(base.accent, base.ground, 0.4));
  base.fourth = fourth || toHex(blend(base.ink, base.accent, 0.5));
  const given = { ink, accent, ground, third, fourth };
  const parts = (paint) => { const [a, b, t] = paint.split('/'); return { a, b, t: Number(t) / 100 }; };
  return {
    base,
    hex(paint) { const { a, b, t } = parts(paint); return b ? toHex(blend(base[a], base[b], t)) : base[a]; },
    css(paint, live) {
      const { a, b, t } = parts(paint);
      if (!b && a === 'ink' && !given.ink) return 'currentColor';
      if (!live) return this.hex(paint);
      const one = (name) => (name === 'light' || name === 'dark' ? base[name] : `var(--${name}, ${base[name]})`);
      return b ? `color-mix(in srgb, ${one(a)} ${Math.round(100 - t * 100)}%, ${one(b)})` : one(a);
    },
  };
}
