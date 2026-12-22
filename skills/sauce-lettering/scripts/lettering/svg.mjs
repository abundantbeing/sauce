import { flat } from './geometry.mjs';
import { fill, paint, polysOf } from './raster.mjs';
import { rgb } from './colour.mjs';

const SHORT = (n) => String(n);

export function pathData(contours, digits = 0) {
  const k = 10 ** digits, r = (v) => Math.round(v * k) / k;
  let out = '', last = '';
  const put = (cmd, nums) => {
    const text = nums.map((n) => SHORT(Math.round(n * k) / k).replace(/^(-?)0\./, '$1.'));
    out += cmd === last && cmd !== 'M' && cmd !== 'z' ? '' : cmd;
    text.forEach((t, i) => { out += (i || cmd === last) && !t.startsWith('-') ? ` ${t}` : t; });
    last = cmd;
  };
  for (const { segs, closed } of contours) {
    let [x, y] = segs[0][0].map(r);
    const [sx, sy] = [x, y];
    out += `M${SHORT(x)} ${SHORT(y)}`.replace(' -', '-'); last = 'M';
    segs.forEach((s, i) => {
      const [ex, ey] = s.at(-1).map(r);
      if (s.length === 2) {
        const isClosing = closed && i === segs.length - 1 && ex === sx && ey === sy;
        if (isClosing || (ex === x && ey === y)) return;
        if (ey === y) put('h', [ex - x]); else if (ex === x) put('v', [ey - y]); else put('l', [ex - x, ey - y]);
      } else {
        const [ax, ay] = s[1].map(r), [bx, by] = s[2].map(r);
        put('c', [ax - x, ay - y, bx - x, by - y, ex - x, ey - y]);
      }
      [x, y] = [ex, ey];
    });
    if (closed) { out += 'z'; last = 'z'; }
  }
  return out;
}

const n1 = (v) => String(Math.round(v * 10) / 10);

function mergeLayers(layers) {
  const out = [];
  for (const l of layers) {
    if (!l.group && !l.paths.some((q) => q.length)) continue;
    const prev = out.at(-1);
    const same = prev && !l.group && !prev.group && prev.paint === l.paint && prev.stroke === l.stroke && prev.cap === l.cap && prev.join === l.join && prev.rule === l.rule && prev.closed === l.closed && prev.alpha === l.alpha && prev.dash === l.dash;
    if (same) out[out.length - 1] = { ...prev, paths: [...prev.paths, ...l.paths] };
    else out.push(l);
  }
  return out;
}

export function markup(layers, colours, { live = false, digits = 0, id = 'm' } = {}) {
  let count = 0;
  const draw = (l) => {
    const d = pathData(l.paths.filter((q) => q.length).map((segs) => ({ segs, closed: l.stroke ? Boolean(l.closed) : true })), digits);
    const colour = l.raw || colours.css(l.paint, live), alpha = l.alpha ? ` opacity="${l.alpha}"` : '';
    if (!l.stroke) return `<path fill="${colour}"${l.rule ? ` fill-rule="${l.rule}"` : ''}${alpha} d="${d}"/>`;
    const cap = l.cap || 'round', join = l.join || 'round';
    return `<path fill="none" stroke="${colour}" stroke-width="${n1(l.stroke)}"${cap === 'butt' ? '' : ` stroke-linecap="${cap}"`}${join === 'miter' ? '' : ` stroke-linejoin="${join}"`}${l.dash ? ` stroke-dasharray="${l.dash.map(n1).join(' ')}"` : ''}${alpha} d="${d}"/>`;
  };
  const body = (list) => mergeLayers(list).map((l) => {
    if (!l.group) return draw(l);
    const key = `${id}${++count}`, [x, y, w, h] = l.box.map(Math.round);
    const shapes = mergeLayers(l.group.map((g) => ({ ...g, raw: g.on ? '#fff' : '#000', paint: g.on ? 'on' : 'off' }))).map(draw).join('');
    return `<mask id="${key}" maskUnits="userSpaceOnUse" x="${x}" y="${y}" width="${w}" height="${h}">${shapes}</mask><path fill="${colours.css(l.paint, live)}" mask="url(#${key})" d="M${x} ${y}h${w}v${h}h${-w}z"/>`;
  }).join('');
  return body(layers);
}

export function bounds(layers) {
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  const see = (l) => {
    if (l.group) { l.group.filter((g) => g.on).forEach(see); return; }
    const r = l.stroke ? l.stroke / 2 : 0;
    for (const p of l.paths) for (const [x, y] of flat(p, 20)) { x0 = Math.min(x0, x - r); y0 = Math.min(y0, y - r); x1 = Math.max(x1, x + r); y1 = Math.max(y1, y + r); }
  };
  layers.forEach(see);
  return [x0, y0, x1 - x0, y1 - y0];
}

export function coverOf(layer, view) {
  if (!layer.group) {
    const cover = fill(polysOf(layer), { ...view, rule: layer.rule || 'nonzero' });
    if (layer.alpha) for (let i = 0; i < cover.length; i++) cover[i] *= layer.alpha;
    return cover;
  }
  const out = new Float32Array(view.width * view.height);
  for (const g of layer.group) {
    const c = coverOf(g, view);
    for (let i = 0; i < out.length; i++) { const a = Math.min(1, c[i]); if (a > 0) out[i] = g.on ? out[i] + (1 - out[i]) * a : out[i] * (1 - a); }
  }
  return out;
}

export function paintLayers(board, layers, colours, { x, y, scale, dx = 0, dy = 0, width, height, only = null }) {
  const view = { x, y, scale, width, height, rows: scale > 0.08 ? 4 : 8 };
  for (const l of layers) {
    if (!l.group && !l.paths.length) continue;
    paint(board, coverOf(l, view), rgb(only || colours.hex(l.paint)), { dx, dy, width, height });
  }
}
