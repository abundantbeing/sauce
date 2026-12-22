import { clamp, dice, mapPath } from './geometry.mjs';
import { LETTERS, knows } from './alphabet.mjs';
import { deal, hand } from './hand.mjs';
import { cased, setLine } from './setting.mjs';
import { palette } from './colour.mjs';
import { plainLayers } from './strokes.mjs';
import { placeObject } from './objects.mjs';
import { readCuts, sweepOut } from './moves.mjs';
import { bounds, markup } from './svg.mjs';
import { TOOLS } from './tools.mjs';
import { PAIRS, SIZES, bones, distance, judge, picture } from './legible.mjs';

const lineBounds = (glyphs, p) => bounds(plainLayers(glyphs, p));
const moved = (g, dx, dy) => ({ ...g, x: g.x + dx, strokes: g.strokes.map((s) => ({ ...s, segs: mapPath(s.segs, ([x, y]) => [x + dx, y + dy]), ...(s.at ? { at: [s.at[0] + dx, s.at[1] + dy] } : {}) })), extras: (g.extras || []).map((e) => ({ ...e, at: [e.at[0] + dx, e.at[1] + dy] })) });

export function settings({ tool, seed, name = '', fixed = {}, as }) {
  const spec = TOOLS[tool];
  if (!spec) throw new Error(`unknown tool "${tool}"; use ${Object.keys(TOOLS).join(', ')}`);
  const client = String(seed ?? name), traits = deal(client, spec, fixed), casing = as || dice(`${client}|case`).pick(spec.cases);
  return { spec, traits, casing, client };
}

function setLines(text, spec, traits, { casing, moves, extra, small }) {
  const lines = text.split('|').map((t) => t.trim()).filter(Boolean), shown = lines.map((l) => cased(l, casing)), hasSmall = /\p{Ll}/u.test(shown.join('').replace(/^\P{L}+/u, ''));
  const weight = small ? Math.min(Math.max(traits.weight, spec.smallWeight || 0), spec.smallMost || 1) : traits.weight, make = (width) => hand({ ...traits, weight, width }, spec, hasSmall);
  let from = 0;
  const parts = shown.map((l) => { const size = [...l].length, part = { text: l, moves: moves.filter((m) => m.index >= from && m.index < from + size).map((m) => ({ ...m, index: m.index - from, ...(m.touch ? { touch: m.touch - from } : {}) })), extra: Object.fromEntries(Object.entries(extra).filter(([k]) => k >= from && k < from + size).map(([k, v]) => [k - from, v])) }; from += size; return part; });
  const track = (spec.track || 1) * (small ? 1.12 : 1), put = (part, width, gaps = {}) => { const p = make(width); return { p, ...setLine(part.text, p, { track, moves: part.moves, extra: { ...part.extra, ...gaps } }) }; };
  let set = parts.map((part) => put(part, traits.width));
  if (parts.length > 1) {
    const goal = Math.max(...set.map((s) => s.width));
    set = parts.map((part, i) => {
      let width = traits.width, line = set[i];
      for (let k = 0; k < 4 && Math.abs(line.width - goal) > 6; k++) { width = clamp(width * (goal / line.width), traits.width * 0.86, 1.75); line = put(part, width); }
      const slack = (goal - line.width) / Math.max(1, [...part.text].length - 1);
      return Math.abs(slack) < 3 ? line : put(part, width, Object.fromEntries([...part.text].map((_, k) => [k, k ? slack : 0])));
    });
  }
  let floor = null;
  const glyphs = [];
  set.forEach((line, i) => {
    let list = line.glyphs;
    for (const m of parts[i].moves) if (m.sweeps) list = sweepOut(list, m.index, line.p);
    const [x0, y0, , h] = lineBounds(list, line.p), dy = floor === null ? 0 : floor + line.p.H * 0.15 - y0;
    glyphs.push({ p: line.p, list: list.map((g) => moved(g, -x0, dy)) });
    floor = y0 + dy + h;
  });
  return { lines: glyphs, shown: shown.join(' '), hasSmall };
}

export function drawName({ text, tool, seed, colours = {}, cut, as, fixed, extra = {}, small = false }) {
  const { spec, traits, casing, client } = settings({ tool, seed, name: text, fixed, as }), paints = palette(colours);
  const { lines, shown } = setLines(text, spec, traits, { casing, moves: readCuts(cased(text.replace(/\s*\|\s*/g, '|').replaceAll('|', ''), casing), cut), extra, small });
  const has = (k) => Boolean(colours[k]);
  const layers = lines.flatMap(({ p, list }) => {
    const ctx = { p, d: dice(`${client}|${tool}|hand at work`), has, traits, small };
    const drawn = (small ? spec.small : spec.draw)(list, ctx);
    const objects = list.flatMap((g) => (g.extras || []).flatMap((e) => placeObject(e.name, e.at, e.size)));
    return objects.length ? [...drawn, { paint: has('accent') ? 'accent' : 'ink', paths: objects }] : drawn;
  });
  const bones = lines.flatMap(({ list }) => list.flatMap((g) => g.strokes.filter((s) => s.role !== 'dot' && s.segs.length).map((s) => ({ segs: s.segs, closed: Boolean(s.closed) }))));
  return { layers, bones, colours: paints, traits, casing, shown, p: lines[0].p, box: bounds(layers), spec };
}

const escape = (text) => String(text).replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[ch]);

export function viewOf(drawing) {
  const pad = drawing.p.H * 0.012, [x, y, w, h] = drawing.box;
  return [Math.floor(x - pad), Math.floor(y - pad), Math.ceil(w + pad * 2), Math.ceil(h + pad * 2)];
}

export function toSvg(drawing, { title, live = false, hidden = false, id = 'm' } = {}) {
  const view = viewOf(drawing);
  const high = 240, wide = Math.round((high * view[2]) / view[3]);
  const who = hidden ? ' aria-hidden="true" focusable="false"' : ' role="img"';
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${view.join(' ')}" width="${wide}" height="${high}"${who}>${hidden ? '' : `<title>${escape(title)}</title>`}${markup(drawing.layers, drawing.colours, { live, id })}</svg>\n`;
}

export const alphabetFor = (text) => {
  const used = [...new Set([...text].filter((c) => !/[\s|]/.test(c)))], letters = [];
  if (used.some((c) => /\p{Lu}/u.test(c))) letters.push(...LETTERS.upper);
  if (used.some((c) => /\p{Ll}/u.test(c))) letters.push(...LETTERS.lower);
  if (used.some((c) => /\d/.test(c))) letters.push(...LETTERS.figures);
  return { used, letters: [...new Set([...letters, ...used.filter((c) => /[\p{L}\d&]/u.test(c) && c.normalize('NFD').length === 1)])] };
};

const REMEDY = { I: ['I', 'slab'], l: ['l', 'tail'], 1: ['I', 'slab'], A: ['A', 'point'], J: ['J', 'plain'], Q: ['Q', 'cross'], G: ['G', 'bar'], a: ['a', 'double'], M: ['M', 'deep'], W: ['M', 'deep'], E: ['E', 'square'], Y: ['Y', 'fork'], y: ['y', 'fork'], K: ['K', 'branch'], R: ['R', 'leg'], P: ['P', 'shut'], g: ['g', 'single'], e: ['e', 'flat'], '&': ['and', 'loop'], t: ['t', 'hook'] };

const FORM_OF = { k: 'K', w: 'M', W: 'M', '&': 'and', æ: 'a' };

function lookOver({ tool, seed, name, colours, fixed }, text, seen) {
  const { used, letters } = alphabetFor(text), traits = settings({ tool, seed, name, fixed }).traits, found = [];
  for (const [kind, cap] of Object.entries(SIZES)) {
    const drawn = new Map(letters.map((ch) => {
      const key = [kind, ch, traits.forms[FORM_OF[ch] || ch], traits.open].join('|');
      if (!seen.has(key)) { const one = drawName({ text: ch, tool, seed: seed ?? name, colours, fixed, as: 'typed', small: kind === 'header' }); seen.set(key, picture(one.layers, one.colours, cap, one.p)); }
      return [ch, seen.get(key)];
    }));
    found.push(...judge({ chars: letters, focus: used, drawn, traits, colours: palette(colours), cap }));
  }
  const inName = found.filter((f) => used.includes(f.a) && (f.kind === 'reads-as' || used.includes(f.b)));
  return { inName, nearby: found.filter((f) => !inName.includes(f) && (used.includes(f.a) || used.includes(f.b))) };
}

export function settle({ text, tool, seed, colours = {}, as, fixed = {} }) {
  const first = settings({ tool, seed, name: text, as }), casing = first.casing, shown = cased(text.replaceAll('|', ' '), casing);
  const unknown = [...new Set([...shown].filter((c) => !/\s/.test(c) && !knows(c)))];
  if (unknown.length) throw new Error(`no drawing for ${unknown.map((c) => `"${c}"`).join(', ')}`);
  let forms = { ...first.traits.forms, ...fixed.forms }, open = fixed.open, report;
  const changes = [], seen = new Map(), ask = (extraFixed) => ({ tool, seed: seed ?? text, name: text, colours, fixed: { ...fixed, forms, ...(open === undefined ? {} : { open }), ...extraFixed }, casing });
  for (let round = 0; round < 5; round++) {
    report = lookOver(ask(), shown, seen);
    if (!report.inName.length) break;
    let changed = false;
    const seenPairs = new Set();
    for (const f of report.inName) {
      if (seenPairs.has(f.a + f.b)) continue;
      seenPairs.add(f.a + f.b);
      let helped = false;
      for (const ch of [f.a, f.b]) {
        const [key, value] = REMEDY[ch] || [];
        if (key && !fixed.forms?.[key] && forms[key] !== value) { forms = { ...forms, [key]: value }; changes.push(`${ch} redrawn (${value}) so it is not taken for ${ch === f.a ? f.b : f.a}`); helped = true; break; }
      }
      const now = open ?? first.traits.open;
      if (!helped && fixed.open === undefined && now < 0.96 && /[ceoCOGS35689]/.test(f.a + f.b)) { open = Math.min(1, now + 0.4); changes.push(`openings widened so ${f.a} is not taken for ${f.b}`); helped = true; }
      changed ||= helped;
    }
    if (!changed) break;
  }
  const extra = {}, joined = [...shown.replaceAll(' ', '')], settled = ask().fixed;
  joined.forEach((ch, i) => {
    const pair = ch + (joined[i + 1] || ''), twin = PAIRS.find(([a]) => a === pair)?.[1];
    if (!twin) return;
    const base = { tool, seed: seed ?? text, colours, fixed: settled, as: 'typed', small: true }, see = (o) => { const d = drawName(o); return bones(picture(d.layers, d.colours, SIZES.header, d.p), SIZES.header); };
    const gap = (add) => distance(see({ ...base, text: pair, extra: { 1: add } }), see({ ...base, text: twin }));
    let add = 0;
    while (gap(add) < 0.03 && add < 60) add += 30;
    if (add) { extra[i + 1] = add; changes.push(`${pair} opened by ${add} units so it does not close up into ${twin}`); }
  });
  return { casing, shown, fixed: settled, extra, changes, problems: report.inName, nearby: report.nearby };
}
