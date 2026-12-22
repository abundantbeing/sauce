const VOID = new Set(['area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'source', 'track', 'wbr']);
const INLINE = new Set(['a', 'abbr', 'b', 'bdi', 'cite', 'code', 'data', 'dfn', 'em', 'i', 'kbd', 'mark', 'q', 's', 'small', 'span', 'strong', 'sub', 'sup', 'time', 'tspan', 'u', 'var', 'wbr']);
const RAW = new Set(['script', 'style', 'textarea', 'title']);
const CLOSES = { li: ['li'], dt: ['dt', 'dd'], dd: ['dt', 'dd'], tr: ['tr', 'td', 'th'], td: ['td', 'th'], th: ['td', 'th'], option: ['option'] };
const HOLDS = new Set(['ol', 'ul', 'dl', 'table', 'select']);
const ENDS_PARAGRAPH = new Set(['address', 'article', 'aside', 'blockquote', 'details', 'div', 'dl', 'figure', 'footer', 'form', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'header', 'hr', 'main', 'nav', 'ol', 'p', 'pre', 'section', 'table', 'ul']);
const TAG_REACH = 20_000;
const DEEPEST = 100;
const NAMED = { nbsp: ' ', amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", rsquo: '\u2019', lsquo: '\u2018', rdquo: '\u201D', ldquo: '\u201C', hellip: '\u2026', middot: '\u00B7', numero: '\u2116', copy: '\u00A9' };

export function decode(text) {
  return text.replace(/&(?:#x([0-9a-f]{1,6})|#(\d{1,7})|([a-z]{2,8}));/gi, (whole, hex, dec, name) => {
    if (name) return NAMED[name.toLowerCase()] ?? ' ';
    const code = hex ? parseInt(hex, 16) : Number(dec);
    return code > 0 && code < 0x110000 ? String.fromCodePoint(code) : ' ';
  }).replace(/\u00A0/g, ' ');
}

function tagEnd(text, from) {
  let quote = '', braces = 0;
  const limit = Math.min(text.length, from + TAG_REACH);
  for (let i = from; i < limit; i++) {
    const c = text[i];
    if (quote) { if (c === quote) quote = ''; continue; }
    if (c === '"' || c === "'") quote = c;
    else if (c === '{') braces++;
    else if (c === '}') braces--;
    else if (c === '>' && braces <= 0) return i;
  }
  return text.indexOf('>', from);
}

export function attribute(element, name) {
  const m = element.attrs.match(new RegExp(`(?:^|\\s)${name}\\s*=\\s*(?:"([^"]*)"|'([^']*)'|([^\\s"'>]+))`, 'i'));
  return m ? m[1] ?? m[2] ?? m[3] ?? '' : null;
}

export function ancestor(element, wanted) {
  for (let at = element; at; at = at.parent) if (wanted(at)) return at;
  return null;
}

export const inside = (element, ...tags) => Boolean(ancestor(element, (at) => tags.includes(at.tag)));

export function readMarkup(text) {
  const root = { tag: '#root', attrs: '', index: 0, depth: 0, parent: null, end: text.length };
  const elements = [], runs = [];
  let current = root, pos = 0;
  const words = (from, to) => { if (to > from && /\S/.test(text.slice(from, to))) runs.push({ index: from, text: text.slice(from, to), element: current }); };
  const close = (element, end) => { element.end = end; current = element.parent; };
  while (pos < text.length) {
    const lt = text.indexOf('<', pos);
    if (lt < 0) { words(pos, text.length); break; }
    const next = text[lt + 1] || '';
    if (next === '!' || next === '?') {
      words(pos, lt);
      const stop = text.startsWith('<!--', lt) ? text.indexOf('-->', lt + 4) : text.indexOf('>', lt);
      if (stop < 0) break;
      pos = stop + (text.startsWith('<!--', lt) ? 3 : 1);
      continue;
    }
    if (!/[a-z/]/i.test(next)) { words(pos, lt + 1); pos = lt + 1; continue; }
    words(pos, lt);
    const gt = tagEnd(text, lt + 1);
    if (gt < 0) break;
    const name = text.slice(lt + 1, Math.min(gt, lt + 60)).match(/^\/?\s*([a-z][\w.:-]*)/i)?.[1]?.toLowerCase();
    pos = gt + 1;
    if (!name) continue;
    if (next === '/') {
      const open = ancestor(current, (at) => at.tag === name);
      if (open) close(open, pos);
      continue;
    }
    if (CLOSES[name]) {
      const stale = ancestor(current, (at) => CLOSES[name].includes(at.tag) || HOLDS.has(at.tag));
      if (stale && !HOLDS.has(stale.tag)) close(stale, lt);
    }
    if (ENDS_PARAGRAPH.has(name)) {
      const stale = ancestor(current, (at) => at.tag === 'p' || !INLINE.has(at.tag));
      if (stale?.tag === 'p') close(stale, lt);
    }
    const element = { tag: name, attrs: text.slice(lt + 1 + name.length, gt), index: lt, depth: current.depth + 1, parent: current, end: text.length };
    elements.push(element);
    if (VOID.has(name) || text[gt - 1] === '/') { element.end = pos; if (name === 'br') runs.push({ index: lt, text: ' ', element: current }); continue; }
    if (element.depth < DEEPEST) current = element;
    if (RAW.has(name)) {
      const shut = closingTag(text, name, pos);
      const stop = shut < 0 ? text.length : shut;
      if (name === 'title') words(pos, stop);
      pos = stop;
    }
  }
  return { root, elements, runs };
}

function closingTag(text, name, from) {
  const re = new RegExp(`</${name}\\b`, 'gi');
  re.lastIndex = from;
  return re.exec(text)?.index ?? -1;
}

export function passages(markup) {
  const out = [], open = new Map();
  for (const run of markup.runs) {
    const holder = ancestor(run.element, (at) => !INLINE.has(at.tag));
    let passage = open.get(holder);
    if (!passage) { passage = { element: holder, said: [], length: 0, end: '', pieces: [] }; open.set(holder, passage); out.push(passage); }
    const said = decode(run.text).replace(/\s+/g, ' ');
    const words = /[a-z.!?]/.test(passage.end) && /^[A-Z]/.test(said) ? ` ${said}` : said;
    passage.pieces.push({ at: passage.length, index: run.index, element: run.element });
    passage.said.push(words);
    passage.length += words.length;
    passage.end = words.at(-1) ?? passage.end;
  }
  return out.map(({ element, said, pieces }) => {
    const joined = said.join('');
    const lead = joined.length - joined.trimStart().length;
    const first = pieces.findLast((piece) => piece.at <= lead) ?? pieces[0];
    return { element, text: joined.replace(/\s+/g, ' ').trim(), index: first.index, first: first.element };
  });
}
