import { readFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';

const VOID = new Set(['area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'source', 'track', 'wbr']);

export const MEDIA = [
  { verbs: ['hear', 'listen'], says: 'something the visitor can hear or watch play: a product moment, audio or video', test: /<(audio|video)\b|\sdata-(moment|audio)\b/i },
  { verbs: ['see', 'watch', 'show', 'demo'], says: 'something that shows it working: a product moment, a video, a canvas or a stage', test: /<(video|canvas)\b|\sdata-(moment|stage|scrub)\b/i },
  { verbs: ['try', 'play', 'test', 'use', 'calculate', 'estimate', 'pick', 'choose', 'build'], says: 'something the visitor can do: an input, a button, a slider or a control', test: /<(input|button|select|textarea)\b|\scontenteditable\b|\sdata-try\b|\srole\s*=\s*["'](slider|switch|button)/i },
  { verbs: ['book', 'buy', 'order', 'start', 'sign', 'join', 'contact', 'call', 'reserve', 'subscribe', 'apply', 'enquire', 'quote'], says: 'a way to act: a form, a button or a link that does it', test: /<(form|button)\b|<a\b[^>]*\shref\s*=/i },
  { verbs: ['compare'], says: 'the things side by side: a table, a list or a comparison', test: /<(table|ul|ol|dl)\b|\sdata-compare\b/i },
];

export function slug(text) {
  return String(text).toLowerCase().normalize('NFKD').replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-+|-+$/g, '');
}

export function normalise(asks) {
  if (!Array.isArray(asks)) return [];
  return asks.map((a) => {
    const item = typeof a === 'string' ? { ask: a } : { ...a };
    const words = String(item.ask || item.id || '').trim();
    const verb = String(item.verb || words.split(/\s+/)[0] || '').toLowerCase();
    return { ask: words, verb, id: item.id ? String(item.id) : slug(words), met: item.met === false ? false : true, why: item.why || '' };
  }).filter((a) => a.ask || a.id);
}

export function mediumFor(verb) {
  return MEDIA.find((m) => m.verbs.includes(verb)) || null;
}

export function element(html, at) {
  const open = html.lastIndexOf('<', at);
  const tag = html.slice(open + 1).match(/^([a-z][a-z0-9-]*)/i)?.[1]?.toLowerCase();
  if (!tag) return '';
  const end = html.indexOf('>', at);
  if (end < 0) return html.slice(open);
  if (VOID.has(tag) || html[end - 1] === '/') return html.slice(open, end + 1);
  const re = new RegExp(`<(/?)${tag}\\b[^>]*>`, 'gi');
  re.lastIndex = end + 1;
  let depth = 1, m;
  while ((m = re.exec(html))) {
    depth += m[1] ? -1 : 1;
    if (!depth) return html.slice(open, m.index + m[0].length);
  }
  return html.slice(open);
}

export function placements(pages) {
  const out = new Map();
  for (const { file, html } of pages) {
    for (const m of html.matchAll(/\sdata-ask\s*=\s*["']([^"']+)["']/gi)) {
      for (const id of m[1].split(/\s+/).filter(Boolean)) {
        if (!out.has(id)) out.set(id, []);
        out.get(id).push({ file, html: element(html, m.index), line: html.slice(0, m.index).split('\n').length });
      }
    }
  }
  return out;
}

export function fit(asks, pages) {
  const list = normalise(asks);
  const placed = placements(pages);
  const findings = [];
  for (const a of list) {
    if (!a.met) {
      if (!a.why) findings.push({ id: 'ask-unexplained', level: 'WARN', ask: a.ask, msg: `"${a.ask}" is marked as not met with no reason; say why in "why", because the delivery report has to` });
      continue;
    }
    const spots = placed.get(a.id) || [];
    if (!spots.length) {
      findings.push({ id: 'ask-unplaced', level: 'FAIL', ask: a.ask, msg: `"${a.ask}" has no place on the page: mark the element that delivers it with data-ask="${a.id}"` });
      continue;
    }
    const medium = mediumFor(a.verb);
    if (medium && !spots.some((s) => medium.test.test(s.html))) {
      const s = spots[0];
      findings.push({ id: 'ask-medium', level: 'FAIL', ask: a.ask, file: s.file, line: s.line, msg: `"${a.ask}" asks to ${a.verb}, but the element marked for it holds only words; it needs ${medium.says}` });
    }
  }
  const known = new Set(list.map((a) => a.id));
  for (const [id, spots] of placed) {
    if (!known.has(id)) findings.push({ id: 'ask-unknown', level: 'WARN', ask: id, file: spots[0].file, line: spots[0].line, msg: `data-ask="${id}" names no ask in .sauce/build.json` });
  }
  return findings;
}

function main(argv) {
  const recordAt = argv.indexOf('--build');
  const record = resolve(recordAt >= 0 ? argv[recordAt + 1] : '.sauce/build.json');
  const files = argv.filter((a, i) => !a.startsWith('--') && (recordAt < 0 || i !== recordAt + 1));
  const pages = files.map((f) => ({ file: f, html: readFileSync(f, 'utf8') }));
  if (!existsSync(record)) { process.stderr.write(`no ${record}: list the brief's asks there first\n`); process.exit(2); }
  if (!pages.length) { process.stderr.write('usage: brief.mjs page.html [more.html] [--build .sauce/build.json]\n'); process.exit(2); }
  const build = JSON.parse(readFileSync(record, 'utf8'));
  const found = fit(build.asks, pages);
  for (const f of found) process.stdout.write(`${f.level}  ${f.file ? `${f.file}:${f.line}  ` : ''}[${f.id}]  ${f.msg}\n`);
  const asks = normalise(build.asks);
  process.stdout.write(`${asks.length} asks, ${found.filter((f) => f.level === 'FAIL').length} FAIL, ${found.filter((f) => f.level === 'WARN').length} WARN\n`);
  process.exit(found.some((f) => f.level === 'FAIL') ? 1 : 0);
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main(process.argv.slice(2));
