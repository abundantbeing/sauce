import { ancestor, attribute, inside } from './markup.mjs';

const MONTH = /^(?:jan|feb|mar|apr|may|jun|jul|aug|sep|sept|oct|nov|dec|januar[yi]?|februar[yi]?|march|april|june|july|august|september|october|november|december|m[aä]rz|mai|juni|juli|okto(?:ber|bre)|dezember|janvier|f[eé]vrier|mars|avril|juin|juillet|ao[uû]t|septembre|novembre|d[eé]cembre|enero|febrero|marzo|abril|mayo|junio|julio|agosto|septiembre|octubre|noviembre|diciembre|gennaio|febbraio|aprile|maggio|giugno|luglio|settembre|ottobre|dicembre|janeiro|fevereiro|mar[cç]o|maio|junho|julho|setembro|outubro|novembro|dezembro|januari|februari|maart|mei|augustus|desember)\b/i;
const UNIT = /^(?:mm|cm|m|km|in|ft|g|kg|ml|cl|l|oz|lb|lbs|h|hr|hrs|hours?|uhr|heures?|horas?|ore|min|mins|minutes?|s|sec|secs|seconds?|am|pm|px|pt|bar|bpm|hz|khz|kb|mb|gb|v|w|kw|x|by|to|of|and|or|people|seats|days?|weeks?|months?|years?)\b/i;
const REAL_PLACE = ['ol', 'table', 'time', 'data', 'pre', 'code', 'title'];
const LABEL_LENGTH = 60;

const COUNTED = '(?:no\\.?|n[\u00B0\u00BA]|nr\\.?|\u2116)';
const NAMED = '(?:step|phase|chapter|part|stage|section)';
const ALONE = new RegExp(`^[[(/\\s]*(?:(?:#\\s*|${NAMED}\\s+|[a-z]{1,3}/)?0[1-9]|${COUNTED}\\s*\\d{1,2}|(?:step|phase|chapter)\\s+\\d{1,2})[\\])./:\\s]*$`, 'i');
const LEADING = new RegExp(`^[[(]?(?:${COUNTED}\\s*|#\\s*|${NAMED}\\s+)?0[1-9][\\])]?(\\s*[./|:)\u00B7\u2022-]+\\s*|\\s+)(?=[^\\d\\s./|:)\u00B7\u2022-])`, 'i');
const LEADING_CODE = /^[A-Z]{1,3}\/0[1-9]\b/;
const TRAILING = /[A-Za-z\u00C0-\u024F)]\s*[/|\u00B7\u2022]\s*0[1-9]$/;
const NAMED_STEP = new RegExp(`^${NAMED}\\s+\\d{1,2}\\s*[.:/|\u00B7-]\\s*[^\\d\\s]`, 'i');
const POINT = /^\d{1,2}[.)]\s+[A-Z\u00C0-\u00DE]/;
const FORMAL = /\b(?:terms|privacy|policy|conditions|agreement|licen[cs]e|rules|recipe|method|how to|guide|instructions|documentation)\b/i;

const RAW_ALONE = />(?<!<t[dh]\b[^<>]*>)\s*(0[1-9]\s*[/.)]?|(?:No\.|Step|Phase|Chapter)\s*\d+)\s*</gi;
const RAW_LEADING = />(?<!<t[dh]\b[^<>]*>)\s*(0[1-9]\s*[/.|:\u00B7]\s*(?=[A-Za-z])([^<>"'`{}\n]{2,40}))/g;
const LISTED_DATA = /\b(?:num|number|no|index|step|order|count)["']?\s*:\s*(["'`])0[1-9]\1/g;
const RAW_COUNTER = /\b0[1-9]\s*\/\s*0[1-9]\b|\b\d{1,2}\s+of\s+\d{1,2}\b/gi;

function isDecorated(text) {
  const lead = text.match(LEADING);
  if (!lead) return false;
  const rest = text.slice(lead[0].length);
  const joined = /\S/.test(lead[1]) || /^[[(]|[\])]$/.test(lead[0].trim());
  return !MONTH.test(rest) && !UNIT.test(rest) && (joined || /^\p{Lu}/u.test(rest));
}

function isOrnament({ text, element }) {
  if (LEADING_CODE.test(text)) return true;
  if (text.length > LABEL_LENGTH && !/^h[1-6]$/.test(element.tag)) return false;
  return ALONE.test(text) || isDecorated(text);
}

export function numbered(page) {
  if (!page.markup) {
    const leading = [...page.text.matchAll(RAW_LEADING)].filter((m) => !MONTH.test(m[2]) && !UNIT.test(m[2])).map((m) => ({ index: m.index, text: m[1] }));
    return [...page.text.matchAll(RAW_ALONE)].map((m) => ({ index: m.index, text: m[0] })).concat(leading);
  }
  const out = [], whole = new Set();
  for (const p of page.passages) {
    if (!p.text || inside(p.first, ...REAL_PLACE)) continue;
    if (isOrnament(p)) { whole.add(p.element); out.push({ index: p.index, text: p.text }); }
  }
  for (const run of page.markup.runs) {
    const text = run.text.trim();
    if (!ALONE.test(text) || inside(run.element, ...REAL_PLACE) || whole.has(ancestor(run.element, (at) => page.holders.has(at)))) continue;
    out.push({ index: run.index + run.text.search(/\S/), text });
  }
  return out.sort((a, b) => a.index - b.index);
}

export function doubtful(page) {
  const listed = [...page.text.matchAll(LISTED_DATA)];
  const out = listed.length > 1 ? [{ index: listed[0].index, text: `${listed.length} items carry a typed number: ${listed[0][0]}` }] : [];
  if (!page.markup) return out;
  const points = [];
  const formal = page.passages.some((p) => /^h1$|^title$/.test(p.element.tag) && FORMAL.test(p.text));
  const lists = new Map();
  for (const p of page.passages) {
    if (!p.text) continue;
    const list = ancestor(p.element, (at) => at.tag === 'ol');
    if (list && /^0[1-9]\b(?![.:]\d)/.test(p.text) && !inside(p.element, 'time', 'table')) lists.set(list, [...(lists.get(list) || []), p]);
    if (inside(p.first, ...REAL_PLACE) || p.text.length > LABEL_LENGTH || isOrnament(p)) continue;
    if (TRAILING.test(p.text)) out.push({ index: p.index, text: p.text });
    else if (NAMED_STEP.test(p.text) && !formal) out.push({ index: p.index, text: p.text });
    else if (/^h[2-6]$/.test(p.element.tag) && POINT.test(p.text) && !formal) points.push({ index: p.index, text: p.text });
  }
  if (points.length > 1) out.push({ index: points[1].index, text: `${points.length} numbered headings: ${points.slice(0, 3).map((p) => p.text).join(', ')}` });
  for (const [, items] of lists) if (items.length > 1 && items.length < 10) out.push({ index: items[0].index, text: `a list of ${items.length} padded with a zero: ${items[0].text.slice(0, 40)}` });
  for (const m of page.text.matchAll(/>\s*\{\s*(?:String\(\s*(?:i|idx|index|n)\s*\+\s*1\s*\)|\(\s*(?:i|idx|index|n)\s*\+\s*1\s*\)\.toString\(\)|`\$\{(?:i|idx|index|n) \+ 1\}`)\.padStart\(\s*2/g)) out.push({ index: m.index, text: m[0].slice(1).trim() });
  return out;
}

const CONTROL = /^(?:button|input|select|output)$/;

function steered(element) {
  for (let at = element, up = 0; at && up < 3; at = at.parent, up++) {
    if (attribute(at, 'aria-live') !== null || attribute(at, 'role') === 'status' || at.steers) return true;
    if (/^(?:body|main|section|#root)$/.test(at.tag)) return false;
  }
  return false;
}

export function counters(page) {
  if (!page.markup) return [...page.text.matchAll(RAW_COUNTER)].map((m) => ({ index: m.index, text: m[0] }));
  for (const element of page.markup.elements) if (CONTROL.test(element.tag) && element.parent) element.parent.steers = true;
  const out = [];
  for (const p of page.passages) {
    if (inside(p.element, 'title', 'table') || steered(p.first)) continue;
    for (const m of p.text.matchAll(RAW_COUNTER)) out.push({ index: p.index, text: m[0] });
  }
  return out;
}

const LISTED = /(?:^|[\s>+~,(])(?:ol|li|tr|td|th|table|tbody|pre|code|figure|figcaption|summary|dd|dt)\b|\bline\b|clause|slide|toc|footnote/i;

export function counterStyles(page) {
  return page.blocks.flatMap((block) => [...block.body.matchAll(/(?:^|[;\s])content\s*:\s*([^;]+)/gi)].filter(([, value]) => {
    const drawn = value.replace(/counters?\([^()]*\)/gi, '0');
    const padded = /counters?\([^()]*decimal-leading-zero[^()]*\)|["']0["']\s*counters?\(/i.test(value);
    const typed = /^["'][[(]?(?:[a-z]{1,3}\/)?0[1-9]\s*[\]).:/|\u00B7-]?\s*["']/i.test(value);
    const named = /counters?\(/i.test(value) && new RegExp(`["']\\s*[[(]?(?:${COUNTED}|${NAMED})\\s*["']`, 'i').test(drawn);
    if (typed) return true;
    return (padded || named) && !LISTED.test(block.selector);
  }).map(([whole]) => ({ index: block.index, text: `${block.selector.slice(-40)} { ${whole.replace(/^[;\s]+/, '').trim()} }` })));
}

export function attributeNumbers(page) {
  if (!page.markup) return [];
  return page.markup.elements.flatMap((element) => [...element.attrs.matchAll(/\b(data-[\w-]+)\s*=\s*["']\s*((?:no\.?\s*)?0[1-9][./)]?)\s*["']/gi)].filter(() => !inside(element, ...REAL_PLACE)).map((m) => ({ index: element.index, text: `${m[1]}="${m[2]}"`, name: m[1].toLowerCase() })));
}
