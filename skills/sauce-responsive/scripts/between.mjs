export const DEVICES = [
  { id: 'desktop', height: 900, widths: [1080, 1180, 1280, 1366, 1440, 1536, 1728, 1920] },
  { id: 'tablet', height: 1024, widths: [540, 600, 680, 744, 768, 820, 912, 1024] },
  { id: 'phone', height: 800, widths: [320, 344, 360, 375, 390, 412, 440, 480] },
];
export const LARGER = { widths: [390, 320], sizes: [20, 24] };

export const CHEAP = ['overflow', 'clipped', 'ink-clipped', 'ink-overlap', 'text-spill', 'label-wrap', 'lonely-word', 'loose-stop', 'word-split', 'breaks-apart', 'tap-target', 'nav-lost'];
export const HOLDS_WHEN_LARGER = ['overflow', 'clipped', 'ink-clipped', 'ink-overlap', 'text-spill', 'word-split', 'breaks-apart', 'nav-lost'];

const TOUCH_TO = 1024;
const LINES = 8;

export function flatten(report) {
  const out = [];
  for (const [level, list] of [['FAIL', report.fails || []], ['WARN', report.warns || []]]) {
    for (const f of list) {
      const { rule, msg, culprits, items, ...rest } = f;
      if (rule === 'tap-target' && report.width > TOUCH_TO) continue;
      const parts = culprits?.length ? culprits : items?.length ? items : [rest];
      for (const part of parts) out.push({ level, rule, msg, ...part });
    }
  }
  return out;
}

export const keyOf = (f) => `${f.rule}|${f.at || ''}|${f.text || ''}`;

const worse = (a, b) => (!a ? b : (b.level === 'FAIL') !== (a.level === 'FAIL') ? (b.level === 'FAIL' ? b : a) : (b.over || 0) > (a.over || 0) || (b.lines || 0) > (a.lines || 0) || (b.fit || Infinity) < (a.fit || Infinity) ? b : a);

const byKey = (findings) => findings.reduce((map, f) => map.set(keyOf(f), worse(map.get(keyOf(f)), f)), new Map());

const alike = (a, b) => a.size === b.size && [...a.keys()].every((key) => b.has(key));

export async function walk(widths, probe, { within = 4, budget = 24 } = {}) {
  const seen = new Map();
  const look = async (w) => { if (!seen.has(w)) seen.set(w, byKey(await probe(w))); };
  const ordered = [...widths].sort((a, b) => a - b);
  for (const w of ordered) await look(w);
  const gaps = ordered.slice(1).map((w, i) => [ordered[i], w]);
  for (let left = budget; gaps.length && left > 0;) {
    const [lo, hi] = gaps.shift();
    if (hi - lo <= within || alike(seen.get(lo), seen.get(hi))) continue;
    const mid = Math.round((lo + hi) / 2);
    await look(mid);
    left -= 1;
    gaps.push([lo, mid], [mid, hi]);
  }
  return seen;
}

export function ranges(seen) {
  const widths = [...seen.keys()].sort((a, b) => a - b);
  const found = new Map();
  widths.forEach((w, i) => {
    for (const [key, finding] of seen.get(w)) {
      const entry = found.get(key) || { finding: null, spans: [] };
      const last = entry.spans[entry.spans.length - 1];
      if (last && last.end === i - 1) { last.end = i; last.to = w; } else entry.spans.push({ from: w, to: w, start: i, end: i });
      entry.finding = worse(entry.finding, finding);
      found.set(key, entry);
    }
  });
  const edge = { low: widths[0], high: widths[widths.length - 1] };
  return [...found.values()].map(({ finding, spans }) => ({ ...finding, spans: spans.map(({ from, to }) => [from, to]), where: where(spans, edge) }));
}

function where(spans, { low, high }) {
  if (spans.length === 1 && spans[0].from === low && spans[0].to === high && low !== high) return 'at every width';
  return spans.map(({ from, to }) => (from === to ? `at ${from}` : from === low ? `from ${from} up to ${to}` : to === high ? `from ${from} up` : `from ${from} to ${to}`)).join(' and ');
}

const called = (f) => (f.text ? `"${f.text}"` : f.at ? `\`${f.at}\`` : 'something');

const SAYS = {
  overflow: (f) => `${called(f)} sticks ${f.over}px out past the side of the screen`,
  clipped: (f) => `${called(f)} is cut off by its own box`,
  'ink-clipped': (f) => `the letters of ${called(f)} are sliced, ${f.over}px ${f.side}`,
  'ink-overlap': (f) => `the lines of ${called(f)} run ${f.over}px into each other`,
  'text-spill': (f) => `${called(f)} runs ${f.over}px past the border of its box`,
  'label-wrap': (f) => `the label ${called(f)} wraps to ${f.lines} lines`,
  'lonely-word': (f) => `${called(f)} leaves "${f.word}" alone on its last line`,
  'loose-stop': (f) => `a line of ${called(f)} starts with "${f.mark}"`,
  'word-split': (f) => `${called(f)} splits "${f.word}" across two lines`,
  'breaks-apart': (f) => `${called(f)} breaks across two lines`,
  'tap-target': (f) => `${called(f)} is ${f.size} to a thumb, under 44x44`,
  'nav-lost': (f) => `the header loses ${called(f)}, with no button that brings it back`,
};

const SIDE = { 'off the top': 'top', 'off the bottom': 'bottom', 'off the left': 'left', 'off the right': 'right' };

const FIXES = {
  overflow: (f) => `${f.at} { min-width: 0; max-width: 100%; overflow-wrap: anywhere; }`,
  clipped: (f) => `${f.at} { overflow: visible; min-width: 0; }`,
  'ink-clipped': (f) => { const side = SIDE[f.side] || 'bottom'; return `${f.clip || f.at} { padding-${side}: ${f.over + 2}px; margin-${side}: -${f.over + 2}px; }`; },
  'ink-overlap': (f) => `${f.at} { line-height: ${f.leading || 1}; }`,
  'text-spill': (f) => `${f.at} { min-width: 0; ${f.nowrap ? 'white-space: normal; ' : ''}overflow-wrap: anywhere; }`,
  'label-wrap': (f) => `${f.at} { white-space: nowrap; }`,
  'lonely-word': (f) => (f.balanced ? null : `${f.at} { text-wrap: balance; }`),
  'word-split': (f) => (f.fit ? `${f.at} { font-size: min(${f.now}px, ${f.fit}cqi); }` : null),
  'loose-stop': () => null,
  'breaks-apart': (f) => (f.alone ? `${f.at} { white-space: nowrap; }` : /\s/.test(f.text) ? f.text.replace(/\s+/g, '&nbsp;') : null),
  'tap-target': (f) => `${f.at} { min-width: 44px; min-height: 44px; display: inline-grid; place-items: center; }`,
};

const ALSO = {
  'label-wrap': 'and let the row of buttons wrap or stack',
  'word-split': 'with container-type: inline-size on the column',
  'nav-lost': 'give the bar a menu button (aria-expanded, aria-controls) and a sheet that holds every link: sauce-nav-footer',
  'lonely-word': 'or tie the last two words together with a no-break space',
  'loose-stop': 'wrap the control and the mark after it in one element with white-space: nowrap',
  'breaks-apart': 'and give the column room, or set the text smaller here',
};

export function fixFor(given) {
  const f = { ...given, at: given.at?.replace(/^(html > )?body > /, ''), clip: given.clip?.replace(/^(html > )?body > /, '') };
  const css = f.at ? FIXES[f.rule]?.(f) : null;
  return [css && `\`${css}\``, css || f.rule === 'nav-lost' ? ALSO[f.rule] : ALSO[f.rule]?.replace(/^(and|or) /, '')].filter(Boolean).join(', ');
}

const rank = (f) => (f.level === 'FAIL' ? 0 : 1) * 100 + CHEAP.indexOf(f.rule);

function gather(found) {
  const groups = new Map();
  for (const f of found) {
    const key = `${f.level}|${f.rule}|${f.at}|${f.where}`;
    const group = groups.get(key);
    if (group) group.more += 1; else groups.set(key, { ...f, more: 0 });
  }
  return [...groups.values()].sort((a, b) => rank(a) - rank(b));
}

export function lines(found) {
  const told = new Map();
  const out = [];
  for (const f of gather(found)) {
    const n = (told.get(f.rule) || 0) + 1;
    told.set(f.rule, n);
    if (n > LINES) continue;
    const says = SAYS[f.rule] ? SAYS[f.rule](f) : f.msg;
    const fix = fixFor(f);
    out.push({ level: f.level, rule: f.rule, el: f.at, spans: f.spans, msg: `${f.where}: ${says}${f.more ? `, and ${f.more} more like it` : ''}.${fix ? ` Fix: ${fix}.` : ''}` });
  }
  for (const [rule, n] of told) if (n > LINES) out.push({ level: 'WARN', rule, msg: `${n - LINES} more ${rule} ${n - LINES === 1 ? 'place' : 'places'} not listed; fix these first and run it again.` });
  return out;
}

export function whenLarger(runs, usual) {
  const found = new Map();
  for (const { size, width, findings } of runs) {
    for (const [key, f] of byKey(findings.filter((g) => HOLDS_WHEN_LARGER.includes(g.rule)))) {
      if (usual.get(width)?.has(key)) continue;
      const entry = found.get(key) || { finding: null, at: [] };
      entry.finding = worse(entry.finding, f);
      entry.at.push({ size, width });
      found.set(key, entry);
    }
  }
  return [...found.values()].map(({ finding, at }) => {
    const smallest = Math.min(...at.map((a) => a.size));
    const widths = [...new Set(at.map((a) => a.width))].sort((a, b) => a - b);
    const most = Math.max(...runs.map((r) => r.size));
    return { ...finding, level: 'FAIL', where: `with the browser's text at ${smallest}px${smallest < most ? ' and up' : ''}, ${widths.map((w) => `${w}`).join(' and ')} wide` };
  });
}

export function ignoresSetting(usual, larger, size) {
  return usual > 0 && larger / usual < 1 + (size / 16 - 1) * 0.25;
}

export const PAGE_TEXT_SIZE = `(() => {
  let letters = 0, sum = 0;
  for (const el of document.querySelectorAll('p, li, dd, dt, td, th, a, button, label, h1, h2, h3')) {
    const own = [...el.childNodes].filter((n) => n.nodeType === 3).reduce((t, n) => t + n.data.trim().length, 0);
    if (!own || !el.getClientRects().length) continue;
    letters += own; sum += own * parseFloat(getComputedStyle(el).fontSize);
  }
  return letters ? sum / letters : 0;
})()`;

export const BROWSER_TEXT_SIZE = `(() => {
  const probe = document.createElement('i');
  probe.style.cssText = 'font: medium serif; position: absolute; visibility: hidden';
  document.body.append(probe);
  const size = parseFloat(getComputedStyle(probe).fontSize);
  probe.remove();
  return size;
})()`;

export const scaleRoot = (size) => `(() => {
  const html = document.documentElement;
  html.style.fontSize = parseFloat(getComputedStyle(html).fontSize) * ${size / 16} + 'px';
  dispatchEvent(new Event('resize'));
})()`;
