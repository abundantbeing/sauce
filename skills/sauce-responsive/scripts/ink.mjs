export const MARKERS = [[255, 0, 255], [0, 255, 0], [0, 80, 255]];
const BIG = 24, BIG_BOLD = 18.66;
const SOLID = 0.5;
const SAMPLE = 3000;

const LINEAR = Float64Array.from({ length: 256 }, (_, v) => (v / 255 <= 0.03928 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4));
const clamp = (v) => Math.max(0, Math.min(255, Math.round(v)));

export const light = ([r, g, b]) => 0.2126 * LINEAR[r] + 0.7152 * LINEAR[g] + 0.0722 * LINEAR[b];

export function contrast(a, b) {
  const [x, y] = [light(a), light(b)];
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
}

export function coverage(hidden, marked, marker = MARKERS[0]) {
  const shares = [];
  for (let c = 0; c < 3; c++) {
    const span = marker[c] - hidden[c];
    if (Math.abs(span) >= 48) shares.push((marked[c] - hidden[c]) / span);
  }
  if (!shares.length) return 0;
  const low = Math.min(...shares), high = Math.max(...shares);
  return high - low > 0.25 ? 0 : Math.max(0, Math.min(1, (low + high) / 2));
}

export const inkAt = (hidden, shown, share) => hidden.map((h, c) => clamp(h + (shown[c] - h) / share));

export const needed = ({ size, weight }) => (size >= BIG || (size >= BIG_BOLD && weight >= 700) ? 3 : 4.5);

const pixel = (image, x, y) => { const i = (y * image.width + x) * 3; return [image.data[i], image.data[i + 1], image.data[i + 2]]; };

function* inside(image, rects, scale) {
  for (const [left, top, width, height] of rects) {
    const right = Math.min(image.width, Math.ceil((left + width) * scale)), bottom = Math.min(image.height, Math.ceil((top + height) * scale));
    for (let y = Math.max(0, Math.floor(top * scale)); y < bottom; y++) for (let x = Math.max(0, Math.floor(left * scale)); x < right; x++) yield [x, y];
  }
}

export function pickMarker(hidden, rects, scale = 1) {
  const near = MARKERS.map(() => 0);
  let n = 0;
  for (const [x, y] of inside(hidden, rects, scale)) {
    if (n++ % 7) continue;
    const ground = pixel(hidden, x, y);
    MARKERS.forEach((marker, i) => { if (Math.max(...marker.map((v, c) => Math.abs(v - ground[c]))) < 96) near[i] += 1; });
  }
  return MARKERS[near.indexOf(Math.min(...near))];
}

export function letters({ shown, hidden, marked, marker }, rects, { scale = 1, opacity = 1 } = {}) {
  const found = [];
  for (const [x, y] of inside(hidden, rects, scale)) {
    const ground = pixel(hidden, x, y);
    const share = Math.min(1, coverage(ground, pixel(marked, x, y), marker) / opacity);
    if (share >= SOLID) found.push({ x: x / scale, y: y / scale, ground, ink: inkAt(ground, pixel(shown, x, y), share) });
  }
  return found;
}

const part = (list, at) => list[Math.min(list.length - 1, Math.floor(list.length * at))];

function where(weak, all) {
  const [xs, ys] = ['x', 'y'].map((axis) => { const v = all.map((p) => p[axis]); return [Math.min(...v), Math.max(...v)]; });
  const share = (axis, [from, to], a, b) => weak.filter((p) => { const t = (p[axis] - from) / Math.max(1, to - from); return t >= a && t <= b; }).length / weak.length;
  const most = (names, least) => names.map(([axis, span, a, b, name]) => ({ name, share: share(axis, span, a, b) })).filter((n) => n.share >= least).sort((a, b) => b.share - a.share)[0]?.name;
  return most([['x', xs, 0, 1 / 3, 'at the left end'], ['x', xs, 2 / 3, 1, 'at the right end'], ['x', xs, 1 / 3, 2 / 3, 'in the middle'], ['y', ys, 0, 1 / 3, 'along the top'], ['y', ys, 2 / 3, 1, 'along the bottom']], 0.7)
    || most([['x', xs, 0, 0.5, 'in the left half'], ['x', xs, 0.5, 1, 'in the right half']], 0.8) || null;
}

const passes = (pixels, ink, need, veil, tone) => pixels.filter((p) => contrast(ink, p.ground.map((v) => clamp(v * (1 - veil) + tone * veil))) >= need).length / pixels.length;

export function remedy(pixels, need) {
  const step = Math.max(1, Math.floor(pixels.length / SAMPLE));
  const some = pixels.filter((_, i) => i % step === 0);
  const ink = part([...some].sort((a, b) => light(a.ink) - light(b.ink)), 0.5).ink;
  const pale = light(ink) > 0.18;
  const other = pale ? [17, 17, 17] : [255, 255, 255];
  let veil = null;
  for (let v = 5; v <= 90 && veil === null; v += 5) if (passes(some, ink, need, v / 100, pale ? 0 : 255) >= 0.98) veil = v;
  return { pale, veil, swap: passes(some, other, need, 0, 0) >= 0.98 };
}

export function judge(shots, text, { scale = 1 } = {}) {
  const pixels = letters(shots, text.rects, { scale, opacity: text.opacity });
  if (pixels.length < 24) return null;
  const need = needed(text);
  const ratios = pixels.map((p) => contrast(p.ink, p.ground));
  const under = (limit) => ratios.filter((k) => k < limit).length / ratios.length;
  const limit = under(3) > 0.1 ? 3 : need;
  const share = under(limit);
  const level = limit === 3 && share > 0.1 ? 'FAIL' : share > (limit === 3 ? 0.03 : 0.1) ? 'WARN' : null;
  const weak = pixels.filter((_, i) => ratios[i] < limit);
  return { level, share, limit, worst: part([...ratios].sort((a, b) => a - b), 0.02), side: level ? where(weak, pixels) : null, ...(level && remedy(pixels, limit)) };
}

export function say(text, found) {
  const share = Math.round(found.share * 100);
  const how = [
    found.veil !== null && `${found.pale ? 'darken' : 'lighten'} the picture under the words by ${found.veil}% (a soft gradient in the picture's own ${found.pale ? 'darkest' : 'palest'} tone, behind the words only)`,
    found.swap && `set the words ${found.pale ? 'dark, which clears' : 'white, which clears'} ${found.limit} to 1 over all of them`,
    'move the words to a calmer part of the picture',
  ].filter(Boolean);
  return `${share}% of the letters of "${text.text}" fall under ${found.limit} to 1 against the picture behind them${found.side ? `, mostly ${found.side}` : ''} (the worst reads ${found.worst.toFixed(1)} to 1). Fix: ${how.length > 1 ? `${how.slice(0, -1).join(', or ')}, or ${how[how.length - 1]}` : how[0]}.`;
}
