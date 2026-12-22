#!/usr/bin/env node
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { checkSet, heldHand, keepRest, OWN_STATION, sameAsHeld } from './held.mjs';
import { readKind, readTrade, stationWeights, styleWeights, STATIONS, TRADES } from './trades.mjs';
import { courses } from './courses.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const STYLES = path.resolve(HERE, '../../sauce-styles/styles');
const RECOLOR = path.resolve(HERE, '../../sauce-styles/scripts/recolor.py');
const POOLS = JSON.parse(fs.readFileSync(path.join(HERE, 'pools.json'), 'utf8'));
const MOODS = JSON.parse(fs.readFileSync(path.resolve(HERE, '../../sauce-styles/scripts/moods.json'), 'utf8')).moods;
const HUE_FAMILY = 50;
const HUE_RECENT = [0.02, 0.12, 0.35, 0.7];
const KEYS = ['style', 'ground', 'mood', 'hero', 'plating', 'nav', 'tempo', 'voice', 'bite', 'aftertaste', 'station'];
const KINDS = ['site', 'app', 'dashboard'];
const PAIR_MEMORY = 10;
const CALM = {
  ground: { colour: 0.3 }, mood: { candy: 0.1, citrus: 0.2, bloom: 0.2, heat: 0.2 }, tempo: { sprung: 0, mechanical: 0.1, brisk: 0.4 },
  voice: { dry: 0, maker: 0.4 }, bite: { refusal: 0, name: 0.6 }, aftertaste: { stamp: 0, mark: 0.1, sound: 0.2 },
};
const RECENT = { style: [0, 0, 0.03, 0.25, 0.6, 0.9], other: [0.25, 0.5, 0.7, 0.85, 0.95, 1] };
const KEEP = 40;

const USAGE = `Sauce dealer: deals the parts of a build so no two sites come out the same.

  node deal.mjs [--brief "words"] [--trade id] [--kind site|app|dashboard] [--no-art] [--set key=value] [--seed s] [--dry] [--json]
  node deal.mjs trades                     the trades it knows, for --trade when the brief was read wrong
  node deal.mjs courses --claims a,b,c     lay out the middle of the page from what proves each claim
  node deal.mjs stations [id]              the openings for an app or a dashboard, by the question they answer; with an id, that one in full
  node deal.mjs roll <n> [--strike 2,3]    pick one of the n candidates still standing (--seed s to repeat)
  node deal.mjs check [--json]             is this build a near repeat of a recent one?
  node deal.mjs history [--json]           the recent builds
  node deal.mjs like <value> [...]         remember a taste (any part it deals, by its name)
  node deal.mjs dislike <value> [...]
  node deal.mjs reset [--global|--project] forget the history (and with --taste, the taste)

With a hand already dealt in this project, --set changes that part and keeps the rest. --set station=own is
an opening of your own.

History is kept in ~/.sauce/history.json and ./.sauce/history.json. Switch it off for one run with
--no-history, or always with SAUCE_HISTORY=off. SAUCE_HOME moves the global folder.`;

export function rng(seed) {
  let h = 1779033703 ^ String(seed).length;
  for (const ch of String(seed)) { h = Math.imul(h ^ ch.charCodeAt(0), 3432918353); h = (h << 13) | (h >>> 19); }
  let a = h >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function pick(next, items, weight) {
  const ws = items.map((item) => Math.max(0, weight(item)));
  const total = ws.reduce((a, b) => a + b, 0);
  if (!total) return items[Math.floor(next() * items.length)];
  let r = next() * total;
  for (let i = 0; i < items.length; i++) { r -= ws[i]; if (r <= 0) return items[i]; }
  return items[items.length - 1];
}

export function paths(opts = {}) {
  const home = opts.home || process.env.SAUCE_HOME || path.join(os.homedir(), '.sauce');
  const project = path.join(opts.project || process.cwd(), '.sauce');
  return { home, project, global: path.join(home, 'history.json'), local: path.join(project, 'history.json'), taste: path.join(home, 'taste.json'), build: path.join(project, 'build.json') };
}

function readJson(file, fallback) {
  try { return JSON.parse(fs.readFileSync(file, 'utf8')); } catch { return fallback; }
}

function writeJson(file, value) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, JSON.stringify(value, null, 1) + '\n');
}

export function historyOn(opts = {}) {
  return !opts.noHistory && String(process.env.SAUCE_HISTORY || '').toLowerCase() !== 'off';
}

export function readHistory(opts = {}) {
  if (!historyOn(opts)) return [];
  const p = paths(opts);
  const seen = new Map();
  for (const entry of [...readJson(p.local, []), ...readJson(p.global, [])]) seen.set(`${entry.seed}@${entry.at}`, entry);
  return [...seen.values()].sort((a, b) => String(b.at).localeCompare(String(a.at)));
}

function record(hand, opts) {
  const p = paths(opts);
  const entry = { at: new Date().toISOString(), seed: hand.seed, ...Object.fromEntries(KEYS.map((k) => [k, hand[k]])), project: path.basename(opts.project || process.cwd()), dir: path.resolve(opts.project || process.cwd()) };
  for (const file of [p.global, p.local]) writeJson(file, [entry, ...readJson(file, []).filter((e) => !(hand.changed && e.seed === hand.seed))].slice(0, KEEP));
}

export function readTaste(opts = {}) {
  return readJson(paths(opts).taste, { likes: {}, dislikes: {} });
}

function taste(value, t) {
  return 1.5 ** (t.likes?.[value] || 0) * 0.35 ** (t.dislikes?.[value] || 0);
}

function recency(key, value, history) {
  const steps = key === 'style' ? RECENT.style : RECENT.other;
  let w = 1;
  history.slice(0, steps.length).forEach((entry, i) => { if (entry[key] === value) w *= steps[i]; });
  return w;
}

export function hueOf(mood) {
  const m = MOODS[mood];
  return m ? ((m.hues[0] + m.hues[1]) / 2) % 360 : null;
}

export function sameHueFamily(a, b) {
  const x = hueOf(a);
  const y = hueOf(b);
  if (x === null || y === null) return false;
  const d = Math.abs(x - y) % 360;
  return Math.min(d, 360 - d) < HUE_FAMILY;
}

function hueMemory(mood, history) {
  return history.slice(0, HUE_RECENT.length).reduce((w, entry, i) => (sameHueFamily(mood, entry.mood) ? w * HUE_RECENT[i] : w), 1);
}

export function styles() {
  return JSON.parse(fs.readFileSync(path.join(STYLES, 'index.json'), 'utf8')).map((s) => ({ ...s, kit: readJson(path.join(STYLES, s.id, 'kit.json'), null) }));
}

export function nearRepeat(hand, history, limit = 8) {
  const last = history[0];
  if (last && sameHueFamily(hand.mood, last.mood)) return { past: last, same: ['hue'] };
  for (const past of history.slice(0, limit)) {
    const same = KEYS.filter((k) => hand[k] && hand[k] === past[k]);
    const all = (...keys) => keys.every((k) => same.includes(k));
    if (same.length >= 5 || all('style', 'hero', 'ground') || all('style', 'station')) return { past, same };
  }
  const twin = history.slice(0, PAIR_MEMORY).find((past) => hand.plating && hand.plating === past.plating && hand.hero === past.hero);
  return twin ? { past: twin, same: ['hero', 'plating'] } : null;
}

const inOrder = (ids, id, best, floor) => { const at = ids?.indexOf(id) ?? -1; return at < 0 ? floor : best - at * (best / (ids.length + 3)); };

function dealFront(next, { w, kind, noArt, set, trade, history }, style, ground) {
  const suits = style.kit?.heroes;
  const wanted = set.plating && POOLS.platings.find((p) => p.id === set.plating);
  const heroes = POOLS.heroes.filter((h) => h.kinds.includes(kind) && !(noArt && h.art) && (wanted ? wanted.heroes.includes(h.id) : !suits || suits.includes(h.id)));
  const hero = set.hero ? POOLS.heroes.find((h) => h.id === set.hero) : pick(next, heroes.length ? heroes : POOLS.heroes.filter((h) => !h.art), (h) => w('hero', h.id) * inOrder(trade?.heroes, h.id, 2, 0.5) * (h.id === 'view' ? (ground === 'photo' ? 3 : 0.3) : 1));
  const nav = set.nav ? POOLS.navs.site.find((n) => n.id === set.nav) || { id: set.nav, says: '' } : pick(next, POOLS.navs.site.filter((n) => !wanted?.notNav?.includes(n.id)), (n) => w('nav', n.id));
  const paired = (id) => history.slice(0, PAIR_MEMORY).some((past) => past.plating === id && past.hero === hero.id);
  const platings = POOLS.platings.filter((p) => p.heroes.includes(hero.id) && !p.notNav?.includes(nav.id));
  const plating = set.plating ? POOLS.platings.find((p) => p.id === set.plating) : pick(next, platings, (p) => w('plating', p.id) * (p.odds || 1) * (paired(p.id) ? 0.01 : 1));
  const bite = set.bite ? POOLS.bites.find((b) => b.id === set.bite) : pick(next, POOLS.bites, (b) => w('bite', b.id) * (b.odds || 1) * inOrder(trade?.bites, b.id, 3, trade ? 0.03 : 1));
  const aftertaste = set.aftertaste ? POOLS.aftertastes.find((a) => a.id === set.aftertaste) : pick(next, POOLS.aftertastes, (a) => w('aftertaste', a.id) * inOrder(trade?.leaves, a.id, 3, trade ? 0.02 : 1) * (a.id === 'keepsake' ? 0.6 : 1));
  return { hero, nav, plating, bite, aftertaste, then: pick(next, hero.then, () => 1), start: pick(next, POOLS.starts, () => 1) };
}

function dealScreen(next, { w, set, trade, said, kind, held }) {
  const weight = stationWeights(said, trade);
  const station = set.station === 'own' ? OWN_STATION : set.station ? STATIONS.find((s) => s.id === set.station) : pick(next, STATIONS, (s) => w('station', s.id) * weight(s));
  const near = STATIONS.filter((s) => (station.beside.length ? station.beside.includes(s.id) : s.id !== station.id));
  const beside = (held?.station === station.id && STATIONS.find((s) => s.id === held.beside)) || pick(next, near, weight);
  const nav = set.nav ? POOLS.navs.app.find((n) => n.id === set.nav) || { id: set.nav, says: '' } : pick(next, POOLS.navs.app, (n) => w('nav', n.id) * (n.odds?.[kind] ?? 1));
  return { station, beside, nav };
}

function dealOnce(next, ctx) {
  const { all, history, t, reading, kind, set } = ctx;
  const front = kind === 'site';
  const calm = reading.trade?.calm ? CALM : {};
  const w = (key, value) => recency(key, value, history) * taste(value, t) * (calm[key]?.[value] ?? 1);
  const fits = styleWeights(reading, all.map((s) => s.id), front ? null : POOLS.screens);
  const style = set.style ? all.find((s) => s.id === set.style) : pick(next, all, (s) => (fits ? fits[s.id] : front ? 1 : POOLS.screens[s.id] ?? 0.5) * w('style', s.id));
  if (!style) throw new Error(`no style called "${set.style}" in ${path.join(STYLES, 'index.json')}`);
  const own = style.ground || 'light';
  const ground = set.ground || (own === 'photo' && front ? 'photo' : pick(next, POOLS.grounds.filter((g) => g !== 'photo'), (g) => (g === own ? 1.6 : 1) * w('ground', g)));
  const fitting = (style.kit?.moods || []).filter((m) => MOODS[m]);
  const mood = set.mood || (ground === 'photo' ? null : pick(next, fitting.length ? fitting : Object.keys(MOODS), (m) => w('mood', m) * hueMemory(m, history)));
  const layout = front ? dealFront(next, { ...ctx, w, trade: reading.trade }, style, ground) : dealScreen(next, { ...ctx, w, trade: reading.trade });
  const tempo = set.tempo ? POOLS.tempos.find((x) => x.id === set.tempo) : pick(next, POOLS.tempos, (x) => w('tempo', x.id));
  const voices = POOLS.voices.filter((v) => v.kinds.includes(kind));
  const voice = set.voice ? POOLS.voices.find((v) => v.id === set.voice) : pick(next, voices, (v) => w('voice', v.id) * (!reading.trade || !v.suits || v.suits.includes(reading.trade.id) ? 1 : 0.1));
  const parts = Object.fromEntries(Object.entries((front && style.kit?.parts) || {}).map(([slot, options]) => [slot, pick(next, options, (o) => taste(o, t))]));
  const lenses = [];
  const pool = [...POOLS.lenses];
  while (lenses.length < Math.min(ctx.ideas, pool.length)) lenses.push(pool.splice(Math.floor(next() * pool.length), 1)[0]);
  const dealt = { reading, style, ground, mood, ...layout, tempo, voice, parts, lenses };
  return ctx.held ? sameAsHeld(dealt, ctx.held) : dealt;
}

function partsFor(kind) {
  const ids = (list) => list.map((x) => x.id);
  const shared = { style: ids(styles()), ground: POOLS.grounds, mood: Object.keys(MOODS), tempo: ids(POOLS.tempos), voice: ids(POOLS.voices), nav: ids(kind === 'site' ? POOLS.navs.site : POOLS.navs.app) };
  return kind === 'site' ? { ...shared, hero: ids(POOLS.heroes), plating: ids(POOLS.platings), bite: ids(POOLS.bites), aftertaste: ids(POOLS.aftertastes) } : { ...shared, station: [...ids(STATIONS), 'own'] };
}

export function deal(opts = {}) {
  const past = readJson(paths(opts).build, null);
  const made = opts.kind ? { kind: opts.kind, word: null, mixed: false } : opts.brief || !past?.kind ? readKind(opts.brief) : { kind: past.kind, word: null, mixed: false };
  const { kind } = made;
  if (!KINDS.includes(kind)) throw new Error(`no kind called "${kind}": it is ${KINDS.join(', ')}`);
  checkSet(opts.set || {}, partsFor(kind));
  const held = heldHand(past, { seed: opts.seed, kind, set: opts.set });
  const seed = String(held?.seed || opts.seed || crypto.randomBytes(4).toString('hex'));
  const history = readHistory(opts).filter((e) => e.seed !== held?.seed);
  const said = opts.brief || held?.said;
  const ctx = {
    all: styles(), history, t: readTaste(opts), reading: readTrade(said, { trade: opts.trade || (held && !opts.brief ? held.trade : undefined), kind }), said, kind, held,
    noArt: !!(opts.noArt || held?.noArt), set: held ? keepRest(held, opts.set, KEYS, POOLS) : opts.set || {}, ideas: Number(opts.ideas || 3),
  };
  const next = rng(seed);
  let d;
  let repeat = null;
  for (let tries = 0; tries < 24; tries++) {
    d = dealOnce(next, ctx);
    repeat = nearRepeat(flat(d, seed), history);
    if (!repeat) break;
  }
  const hand = { ...flat(d, seed), kind, made, changed: held ? Object.keys(opts.set).filter((k) => held[k] !== opts.set[k]) : null, detail: d, repeat, recent: history.slice(0, 3) };
  const rel = path.relative(process.cwd(), RECOLOR);
  hand.colours = hand.ground === 'photo' ? null : `${process.platform === 'win32' ? 'python' : 'python3'} ${rel.startsWith('../..') ? RECOLOR : rel} ${hand.style} --generate --mood ${hand.mood} --ground ${hand.ground} --seed ${seed} --out brand.css`;
  if (!opts.dry) {
    writeJson(paths(opts).build, { seed, at: new Date().toISOString(), kind, said, noArt: ctx.noArt, trade: hand.trade, ...Object.fromEntries(KEYS.map((k) => [k, hand[k]])), then: d.then, start: d.start, beside: d.beside?.id, parts: d.parts, lenses: d.lenses, rounds: 0 });
    if (historyOn(opts)) record(hand, opts);
  }
  return hand;
}

function flat(d, seed) {
  const id = (part) => d[part]?.id ?? null;
  return {
    seed, trade: d.reading.trade?.id ?? null, style: d.style.id, ground: d.ground, mood: d.mood, hero: id('hero'), plating: id('plating'), nav: d.nav.id, tempo: d.tempo.id,
    voice: d.voice.id, bite: id('bite'), aftertaste: id('aftertaste'), station: id('station'), parts: d.parts, lenses: d.lenses,
  };
}

export function roll(n, seed, struck = []) {
  const s = String(seed || crypto.randomBytes(4).toString('hex'));
  const standing = Array.from({ length: n }, (_, i) => i + 1).filter((c) => !struck.includes(c));
  if (!standing.length) return { seed: s, n, struck, pick: null };
  return { seed: s, n, struck, pick: standing[Math.floor(rng(`${s}:roll`)() * standing.length)] };
}

export function check(opts = {}) {
  const build = readJson(paths(opts).build, null);
  if (!build) return { ok: true, note: 'no .sauce/build.json: nothing was dealt for this project' };
  const here = path.resolve(opts.project || process.cwd());
  const history = readHistory(opts).filter((e) => e.seed !== build.seed && e.dir !== here);
  const repeat = nearRepeat(build, history);
  return repeat ? { ok: false, level: 'WARN', same: repeat.same, past: repeat.past } : { ok: true };
}

export function remember(kind, values, opts = {}) {
  const p = paths(opts);
  const t = readTaste(opts);
  const bucket = kind === 'like' ? 'likes' : 'dislikes';
  const other = kind === 'like' ? 'dislikes' : 'likes';
  t[bucket] ||= {};
  t[other] ||= {};
  for (const v of values) { t[bucket][v] = (t[bucket][v] || 0) + 1; if (t[other][v]) t[other][v] -= 1; }
  writeJson(p.taste, t);
  return t;
}

export function reset(opts = {}) {
  const p = paths(opts);
  const gone = [];
  const files = opts.scope === 'global' ? [p.global] : opts.scope === 'project' ? [p.local] : [p.global, p.local];
  if (opts.taste) files.push(p.taste);
  for (const f of files) if (fs.existsSync(f)) { fs.rmSync(f); gone.push(f); }
  return gone;
}

function args(argv) {
  const o = { set: {}, _: [] };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    const val = () => argv[++i];
    if (a === '--brief') o.brief = val();
    else if (a === '--kind') o.kind = val();
    else if (a === '--trade') o.trade = val();
    else if (a === '--claims') o.claims = val().split(',').map((c) => c.trim()).filter(Boolean);
    else if (a === '--seed') o.seed = val();
    else if (a === '--ideas') o.ideas = val();
    else if (a === '--strike') o.strike = val().split(',').map(Number);
    else if (a === '--set') { const [k, ...v] = val().split('='); o.set[k] = v.join('='); }
    else if (a === '--no-art') o.noArt = true;
    else if (a === '--dry') o.dry = true;
    else if (a === '--json') o.json = true;
    else if (a === '--no-history') o.noHistory = true;
    else if (a === '--global') o.scope = 'global';
    else if (a === '--project') o.scope = 'project';
    else if (a === '--taste') o.taste = true;
    else if (a === '--liked') o.liked = val().split(',');
    else if (a === '--disliked') o.disliked = val().split(',');
    else if (a === '--help' || a === '-h') o.help = true;
    else o._.push(a);
  }
  return o;
}

const row = (name, value, note = '') => (note ? `  ${name.padEnd(10)} ${String(value).padEnd(15)} ${note}` : `  ${name.padEnd(10)} ${value}`);

function showTrade({ trade, words, next, named }, front, changed) {
  if (!trade) return [row('trade', 'not read', 'the brief names no trade it knows: pick one with "deal.mjs trades" and deal again with --trade <id>, or judge the style yourself')];
  const how = changed && named ? 'as before' : named ? 'as you named it' : `read from ${words.map((x) => `"${x}"`).join(', ')}${next ? `, with some of ${next.id}` : ''}; if that is wrong, deal again with --trade <id>`;
  if (!front) return [row('trade', trade.id, how), row('person', 'write one line first: who opens this, at what hour, and what they decide with it; if the station below does not answer that, take another from "deal.mjs stations" with --set station=<id>')];
  return [row('trade', trade.id, how), row('visitor', `${trade.ask}?`), row('proof', `${trade.proof.join('; ')} (the ones this client can back; list what is missing, never make it up)`)];
}

function showFront(d) {
  return [
    row('hero', d.hero.id, d.hero.says), row('plating', d.plating.id, d.plating.says), row('on phones', d.plating.phone),
    ...(d.hero.art ? [row('in the art', `leave calm: ${d.plating.calm}`)] : []),
    row('then', `the second screen: ${d.then}`), row('nav', d.nav.id, d.nav.says), row('first bite', d.bite.id, d.bite.says),
    row('starts on', `${d.start}: what a slider, a picker, a list or a sample shows before anyone touches it`), row('aftertaste', d.aftertaste.id, d.aftertaste.says),
  ];
}

function showScreen({ station, beside, nav }) {
  return [
    row('station', station.id, `${station.name}: ${station.asks}`), row('leads with', station.lead), row('desktop', station.desk), row('on phones', station.phone),
    row('first act', station.act), row('charts', station.charts.join('; ')), row('states', station.states), row('beside it', beside.id, `${beside.asks} ${beside.lead}`), row('nav', nav.id, nav.says),
  ];
}

function show(hand) {
  const d = hand.detail;
  const { kind, made } = hand;
  const how = made.word ? `read from "${made.word}"; if that is wrong, deal again with --kind ${kind === 'site' ? 'dashboard' : 'site'}` : '';
  const read = kind === 'site' && !made.mixed ? [] : [row('making', kind, how)];
  const out = [`Sauce deal ${hand.seed}`, ...(hand.changed ? [row('changed', `${hand.changed.join(', ') || 'nothing'}; the rest is the hand dealt before`)] : []), ...read, ...showTrade(d.reading, !d.station, hand.changed)];
  out.push(row('style', hand.style, d.style.concept));
  out.push(row('ground', hand.ground, hand.ground === (d.style.ground || 'light') ? "(the style's own)" : `(the style's own is ${d.style.ground})`));
  if (hand.colours) out.push(row('colours', hand.mood, `brand colours first; without them: ${hand.colours}`));
  out.push(...(d.station ? showScreen(d) : showFront(d)));
  out.push(row('tempo', hand.tempo, d.tempo.says), row('voice', hand.voice, d.voice.says));
  if (Object.keys(d.parts).length) out.push(row('kit', `${Object.entries(d.parts).map(([slot, part]) => `${slot}: ${part}`).join('; ')} (swap any this trade would never own)`));
  out.push(row('ideas', `write one candidate from each: ${d.lenses.map((l, i) => `${i + 1} ${l}`).join(', ')}; strike any that fail a test, then "deal.mjs roll ${d.lenses.length} --strike <numbers>"`));
  if (!d.station) out.push(row('courses', 'once the claims are written: "deal.mjs courses --claims <what proves each, in order>"'));
  if (d.station) out.push(row('as', 'a reference: take its ground, its inks and its type; the drawing comes from the work, never from the style'), row('not this', 'a row of number cards over two charts, with a sidebar and a greeting'));
  else {
    out.push(row('as', 'a reference: take its idea and whatever serves this brief; the colours, type, scrollbar and layout are yours to make'));
    if (d.style.kit?.signals) out.push(row('borrow', d.style.kit.signals.join('; ')));
    if (d.style.kit?.cliche) out.push(row('not this', d.style.kit.cliche));
  }
  if (hand.recent.length) out.push(row('recent', hand.recent.map((e) => [e.style, e.ground, e.hero || e.station, e.plating].filter(Boolean).join('/')).join(', ')));
  if (hand.repeat) out.push(row('WARN', `still close to the build of ${hand.repeat.past.at}: same ${hand.repeat.same.join(', ')}`));
  return out.join('\n');
}

function serve(o) {
  const files = paths(o);
  const build = readJson(files.build, null);
  const past = readHistory(o).filter((e) => e.seed !== build?.seed);
  const menu = courses({ claims: o.claims, noArt: o.noArt || build?.noArt, next: rng(`${o.seed || build?.seed || crypto.randomBytes(4).toString('hex')}:courses`), past: past.slice(0, 3).flatMap((e) => e.courses || []) });
  const served = menu.courses.map((c) => `${c.claim}/${c.plate}`);
  if (build && !o.dry) {
    writeJson(files.build, { ...build, courses: served });
    if (historyOn(o)) for (const file of [files.global, files.local]) if (fs.existsSync(file)) writeJson(file, readJson(file, []).map((e) => (e.seed === build.seed ? { ...e, courses: served } : e)));
  }
  return menu;
}

function main() {
  const o = args(process.argv.slice(2));
  const cmd = o._[0] || 'deal';
  if (o.help) return console.log(USAGE);
  if (o.liked) remember('like', o.liked, o);
  if (o.disliked) remember('dislike', o.disliked, o);
  if (cmd === 'roll') {
    const n = Number(o._[1]);
    if (!(n >= 1)) { console.error('roll needs a number of candidates: deal.mjs roll 3'); process.exit(2); }
    const r = roll(n, o.seed, o.strike);
    if (r.pick === null) { console.error(`every candidate is struck; write a new one and roll again`); process.exit(2); }
    return console.log(o.json ? JSON.stringify(r) : `Roll ${r.seed}: build candidate ${r.pick}${r.struck.length ? ` (struck: ${r.struck.join(', ')})` : ''}`);
  }
  if (cmd === 'trades') return console.log(o.json ? JSON.stringify(TRADES, null, 1) : TRADES.map((x) => `${x.id.padEnd(16)} ${x.name}`).join('\n'));
  if (cmd === 'stations' && o._[1]) {
    const one = STATIONS.find((x) => x.id === o._[1]);
    if (!one) { console.error(`no opening called "${o._[1]}": it is ${STATIONS.map((x) => x.id).join(', ')}`); process.exit(2); }
    const near = STATIONS.filter((x) => one.beside.includes(x.id));
    return console.log(o.json ? JSON.stringify(one, null, 1) : showScreen({ station: one, beside: near[0], nav: { id: '', says: '' } }).slice(0, -1).join('\n'));
  }
  if (cmd === 'stations') return console.log(o.json ? JSON.stringify(STATIONS, null, 1) : STATIONS.map((x) => `${x.id.padEnd(12)} ${x.asks.padEnd(44)} ${x.name}`).join('\n'));
  if (cmd === 'courses') {
    const menu = serve(o);
    return console.log(o.json ? JSON.stringify(menu, null, 1) : menu.says);
  }
  if (cmd === 'check') {
    const r = check(o);
    console.log(o.json ? JSON.stringify(r) : r.ok ? (r.note || 'This build is not a near repeat of the recent ones.') : `WARN near-repeat: same ${r.same.join(', ')} as the build of ${r.past.at} (${r.past.project}). Change two of them.`);
    return;
  }
  if (cmd === 'history') {
    const h = readHistory(o);
    return console.log(o.json ? JSON.stringify(h, null, 1) : h.length ? h.map((e) => `${e.at.slice(0, 10)}  ${KEYS.map((k) => e[k]).filter(Boolean).join(' / ')}  ${e.project || ''}`).join('\n') : historyOn(o) ? 'No builds yet.' : 'History is off.');
  }
  if (cmd === 'like' || cmd === 'dislike') {
    const values = o._.slice(1);
    if (!values.length) { console.error(`${cmd} needs a value: deal.mjs ${cmd} ledger`); process.exit(2); }
    remember(cmd, values, o);
    return console.log(`Noted: ${cmd}s ${values.join(', ')}.`);
  }
  if (cmd === 'reset') {
    const gone = reset(o);
    return console.log(gone.length ? `Forgot ${gone.join(', ')}` : 'Nothing to forget.');
  }
  if (cmd !== 'deal') { console.error(USAGE); process.exit(2); }
  const hand = deal(o);
  const { reading, style, parts, lenses, ground, mood, ...dealt } = hand.detail;
  console.log(o.json ? JSON.stringify({ ...hand, detail: undefined, ...dealt, trade: reading.trade, concept: style.concept }, null, 1) : show(hand));
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try { main(); } catch (error) { console.error(error.message); process.exitCode = 2; }
}
