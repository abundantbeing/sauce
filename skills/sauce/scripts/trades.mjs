import fs from 'node:fs';

const load = (name) => JSON.parse(fs.readFileSync(new URL(name, import.meta.url), 'utf8'));

export const TRADES = load('./trades.json').trades;
export const STATIONS = load('./stations.json').stations;

const PLACE = /\b(?:in|inside|above|below|beneath|under|beside|next to|opposite|behind|near|from) (?:a|an|the|our|their) (?:(?:former|old|converted|disused|abandoned)\b[^,.;]*|(?:street|station|depot|warehouse|church|mill|factory|garage|farm|school|hotel|bank|library|theatre|airport|port|harbour|market|park|railway|bridge|ferry)\b(?! for)[^,.;]*)/g;
const PHRASE_ENDS = /\b(?:in|on|at|by|for|with|from|of|about|that|which|where|and|plus|including|selling|making|covering)\b|[,;.:]/;
const AFTER_FOR = /\bfor\b/;
const AFTER_MORE = /\b(?:with|and|plus|including)\b|[,;.:]/;

const escape = (text) => text.replace(/[.+?^${}()|[\]\\]/g, '\\$&');
const ends = (word) => (word.endsWith('*') ? `${escape(word.slice(0, -1))}[a-z]*` : `${escape(word)}(?:'s)?`);

function matcher(words) {
  return new RegExp(`(?<![a-z-])(?:${[...words].sort((a, b) => b.length - a.length).map(ends).join('|')})(?![a-z])`, 'g');
}

const READERS = new Map();
const reader = (entry) => READERS.get(entry) || READERS.set(entry, matcher(entry.words)).get(entry);

function found(entries, text) {
  const all = entries.flatMap((entry) => [...text.matchAll(reader(entry))].map((m) => ({ entry, word: m[0], from: m.index, to: m.index + m[0].length })));
  return all.filter((a) => !all.some((b) => b.entry !== a.entry && b.from <= a.from && b.to >= a.to && b.word.length > a.word.length));
}

function worth({ entry, word, from }, text, head, site) {
  const before = text.slice(0, from);
  let w = /[ -]/.test(word) ? 1.6 : 1;
  if (entry.broad) w *= site ? 0.4 : 0.15;
  if (entry.calm) w *= 1.4;
  if (from === head) w *= 1.6;
  if (AFTER_FOR.test(before)) w *= site ? 0.35 : 0.8;
  if (AFTER_MORE.test(before)) w *= 0.6;
  return w * (1 - Math.min(from, 200) / 2000);
}

function ranked(entries, text, site = true) {
  const matches = found(entries, text);
  const opening = text.split(PHRASE_ENDS).find((part) => part.trim().split(/\s+/).length > 1) || text;
  const stop = text.indexOf(opening) + opening.length;
  const head = Math.max(-1, ...matches.filter((m) => m.from < stop).map((m) => m.from));
  const scores = new Map();
  for (const match of matches) {
    const row = scores.get(match.entry) || scores.set(match.entry, { entry: match.entry, words: new Map() }).get(match.entry);
    row.words.set(match.word, Math.max(row.words.get(match.word) || 0, worth(match, text, head, site)));
  }
  return [...scores.values()].map((row) => ({ entry: row.entry, words: [...row.words.keys()], score: [...row.words.values()].reduce((x, y) => x + y, 0) })).sort((x, y) => y.score - x.score);
}

const SITE_FOR = /^\s*(?:an?|the|our|my)?\s*(?:(?!personal )[a-z-]+ )?(?:landing page|web ?site|web page|home ?page|one-pager|page|site) (?:for|about|of) (?=\w)/;
const APP_FOR = /^.*?\b(?:app|dashboard|admin|panel|back office|portal|tool|system|screen)s? (?:for|about|of) (?=\w)/;

const MADE = {
  site: 'landing[- ]pages?|home ?pages?|web ?pages?|web ?sites?|one[- ]pagers?|portfolios?|(?:online|web) (?:shops?|stores?)|(?<!(?:job|building|construction|work|camp|dig|camping)[- ])sites?',
  dashboard: 'dashboards?|control (?:rooms?|panels?|towers?)|back[- ]offices?|admin(?: (?:panels?|areas?|screens?|tools?|pages?))?|(?:status|ops|operations|wall|wait) (?:boards?|screens?)|(?:support|admin|ops|operations|management|control) consoles?|cockpits?|command centres?|command centers?',
  app: '(?:web|mobile|phone|ios|android|internal) apps?|apps?|(?:client|customer|staff|patient|member) portals?|internal tools?|booking systems?|(?:support|team|shared|ticket) inbox(?:es)?|crms?',
};
const GOES_ON = '(?=\\s*(?:$|[^a-z\\s]|(?:for|of|to|with|that|which|where|when|showing|so|on|in|and|at|by|from|who|we|they|is|needs?|has|like|as|using|built|about|but|please)\\b))';
const KIND_WORDS = new RegExp(`\\b(?:(?<site>${MADE.site})\\b|(?:(?<dashboard>${MADE.dashboard})|(?<app>${MADE.app}))\\b${GOES_ON})`, 'g');
const TO_MAKE = /\b(?:build|design|make|create|redesign|draw|need|needs|want|wants)(?: (?:me|us|up))? (?:an?|the|our|my|this)?(?: [a-z'-]+){0,4} ?$/;

const lower = (brief) => String(brief || '').toLowerCase().replace(/[‘’]/g, "'");
const plain = (brief, kind) => lower(brief).replace(kind === 'site' ? SITE_FOR : APP_FOR, '').replace(PLACE, ' ');

export function readKind(brief) {
  const said = [...lower(brief).matchAll(KIND_WORDS)].map((m) => ({ word: m[0], from: m.index, kind: Object.keys(m.groups).find((k) => m.groups[k]) }));
  const asked = said.find((m) => TO_MAKE.test(lower(brief).slice(0, m.from))) || said[0];
  return asked ? { kind: asked.kind, word: asked.word, mixed: said.some((m) => m.kind !== asked.kind) } : { kind: 'site', word: null, mixed: false };
}

export function readTrade(brief, { trade: named, kind = 'site' } = {}) {
  if (named) {
    const trade = TRADES.find((t) => t.id === named);
    if (!trade) throw new Error(`no trade called "${named}"; "deal.mjs trades" lists them`);
    return { trade, words: [], named: true, next: null };
  }
  const [first, second] = ranked(TRADES, plain(brief, kind), kind === 'site');
  if (!first) return { trade: null, words: [], next: null };
  return { trade: first.entry, words: first.words, next: second && second.score >= first.score * 0.5 ? second.entry : null };
}

export function styleWeights({ trade, next }, ids, screens = null) {
  if (!trade) return null;
  if (screens) return Object.fromEntries(ids.map((id) => [id, Math.sqrt(Math.max(trade.never?.includes(id) ? 0.25 : 0.35, trade.styles[id] || 0)) * (screens[id] ?? 0.5) ** 1.6]));
  const floor = 0.02;
  return Object.fromEntries(ids.map((id) => {
    if (trade.never?.includes(id)) return [id, 0];
    const second = next && !next.never?.includes(id) ? (next.styles[id] || 0) * 0.35 : 0;
    return [id, Math.max(floor, (trade.styles[id] || 0) + second)];
  }));
}

export function stationWeights(brief, trade) {
  const said = new Map(ranked(STATIONS, lower(brief), false).map((row) => [row.entry.id, row.score]));
  return (station) => {
    const place = trade ? trade.stations.indexOf(station.id) : -1;
    return 0.06 + (said.get(station.id) || 0) * 6 + (place < 0 ? 0 : 1.6 - place * 0.3);
  };
}
