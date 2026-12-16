#!/usr/bin/env node
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const STYLES = path.resolve(HERE, '../../sauce-styles/styles');
const RECOLOR = path.resolve(HERE, '../../sauce-styles/scripts/recolor.py');
const POOLS = JSON.parse(fs.readFileSync(path.join(HERE, 'pools.json'), 'utf8'));
const MOODS = JSON.parse(fs.readFileSync(path.resolve(HERE, '../../sauce-styles/scripts/moods.json'), 'utf8')).moods;
const HUE_FAMILY = 50;
const HUE_RECENT = [0.02, 0.12, 0.35, 0.7];
const KEYS = ['style', 'ground', 'mood', 'hero', 'nav', 'tempo', 'voice'];
const RECENT = { style: [0, 0, 0.03, 0.25, 0.6, 0.9], other: [0.25, 0.5, 0.7, 0.85, 0.95, 1] };
const KEEP = 40;

const USAGE = `Sauce dealer: deals the parts of a build so no two sites come out the same.

  node deal.mjs [--brief "words"] [--kind site|app|dashboard] [--no-art] [--set key=value] [--seed s] [--dry] [--json]
  node deal.mjs roll <n> [--strike 2,3]    pick one of the n candidates still standing (--seed s to repeat)
  node deal.mjs check [--json]             is this build a near repeat of a recent one?
  node deal.mjs history [--json]           the recent builds
  node deal.mjs like <value> [...]         remember a taste (a style, hero, ground, mood, nav, tempo or voice)
  node deal.mjs dislike <value> [...]
  node deal.mjs reset [--global|--project] forget the history (and with --taste, the taste)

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

function words(text) {
  return new Set(String(text || '').toLowerCase().match(/[a-z]{4,}/g)?.map((w) => w.replace(/ies$/, 'y').replace(/s$/, '')) || []);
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
  for (const file of [p.global, p.local]) writeJson(file, [entry, ...readJson(file, [])].slice(0, KEEP));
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
    if (same.length >= 4 || (same.includes('style') && same.includes('hero') && same.includes('ground'))) return { past, same };
  }
  return null;
}

function dealOnce(next, ctx) {
  const { all, history, t, brief, kind, noArt, set } = ctx;
  const w = (key, value) => recency(key, value, history) * taste(value, t);
  const texts = new Map(all.map((s) => [s.id, words(`${s.id} ${s.concept} ${s.fits}`)]));
  const spread = (b) => [...texts.values()].filter((text) => text.has(b)).length;
  const style = set.style ? all.find((s) => s.id === set.style) : pick(next, all, (s) => {
    const score = [...brief].filter((b) => texts.get(s.id).has(b)).reduce((sum, b) => sum + 1 / spread(b), 0);
    const fit = !brief.size ? 1 : 0.3 * 12 ** Math.min(3, score);
    return fit * w('style', s.id);
  });
  if (!style) throw new Error(`no style called "${set.style}" in ${path.join(STYLES, 'index.json')}`);
  const own = style.ground || 'light';
  const ground = set.ground || (own === 'photo' ? 'photo' : pick(next, POOLS.grounds.filter((g) => g !== 'photo'), (g) => (g === own ? 1.6 : 1) * w('ground', g)));
  const fitting = (style.kit?.moods || []).filter((m) => MOODS[m]);
  const mood = set.mood || (ground === 'photo' ? null : pick(next, fitting.length ? fitting : Object.keys(MOODS), (m) => w('mood', m) * hueMemory(m, history)));
  const suits = style.kit?.heroes;
  const heroes = POOLS.heroes.filter((h) => h.kinds.includes(kind) && !(noArt && h.art) && (!suits || suits.includes(h.id)));
  const hero = set.hero ? POOLS.heroes.find((h) => h.id === set.hero) : pick(next, heroes.length ? heroes : POOLS.heroes.filter((h) => !h.art), (h) => w('hero', h.id) * (h.id === 'view' ? (ground === 'photo' ? 3 : 0.3) : 1));
  const navs = POOLS.navs[kind === 'site' ? 'site' : 'app'];
  const nav = set.nav ? navs.find((n) => n.id === set.nav) || { id: set.nav, says: '' } : pick(next, navs, (n) => w('nav', n.id));
  const tempo = set.tempo ? POOLS.tempos.find((x) => x.id === set.tempo) : pick(next, POOLS.tempos, (x) => w('tempo', x.id));
  const voices = POOLS.voices.filter((v) => v.kinds.includes(kind));
  const voice = set.voice ? POOLS.voices.find((v) => v.id === set.voice) : pick(next, voices, (v) => w('voice', v.id));
  const parts = Object.fromEntries(Object.entries(style.kit?.parts || {}).map(([slot, options]) => [slot, pick(next, options, (o) => taste(o, t))]));
  const lenses = [];
  const pool = [...POOLS.lenses];
  while (lenses.length < Math.min(ctx.ideas, pool.length)) lenses.push(pool.splice(Math.floor(next() * pool.length), 1)[0]);
  return { style, ground, mood, hero, nav, tempo, voice, parts, lenses };
}

export function deal(opts = {}) {
  const seed = String(opts.seed || crypto.randomBytes(4).toString('hex'));
  const history = readHistory(opts);
  const ctx = {
    all: styles(), history, t: readTaste(opts), brief: words(opts.brief), kind: opts.kind || 'site',
    noArt: !!opts.noArt, set: opts.set || {}, ideas: Number(opts.ideas || 3),
  };
  const next = rng(seed);
  let d;
  let repeat = null;
  for (let tries = 0; tries < 12; tries++) {
    d = dealOnce(next, ctx);
    repeat = nearRepeat(flat(d, seed), history);
    if (!repeat) break;
  }
  const hand = { ...flat(d, seed), detail: d, repeat, recent: history.slice(0, 3) };
  const rel = path.relative(process.cwd(), RECOLOR);
  hand.colours = hand.ground === 'photo' ? null : `python ${rel.startsWith('../..') ? RECOLOR : rel} ${hand.style} --generate --mood ${hand.mood} --ground ${hand.ground} --seed ${seed} --out brand.css`;
  if (!opts.dry) {
    writeJson(paths(opts).build, { seed, at: new Date().toISOString(), ...Object.fromEntries(KEYS.map((k) => [k, hand[k]])), parts: d.parts, lenses: d.lenses, rounds: 0 });
    if (historyOn(opts)) record(hand, opts);
  }
  return hand;
}

function flat(d, seed) {
  return { seed, style: d.style.id, ground: d.ground, mood: d.mood, hero: d.hero.id, nav: d.nav.id, tempo: d.tempo.id, voice: d.voice.id, parts: d.parts, lenses: d.lenses };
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

function show(hand) {
  const d = hand.detail;
  const line = (k, v, note = '') => (note ? `  ${k.padEnd(8)} ${String(v).padEnd(14)} ${note}` : `  ${k.padEnd(8)} ${v}`);
  const out = [`Sauce deal ${hand.seed}`];
  out.push(line('style', hand.style, d.style.concept));
  out.push(line('ground', hand.ground, hand.ground === (d.style.ground || 'light') ? "(the style's own)" : `(the style's own is ${d.style.ground})`));
  if (hand.colours) out.push(line('colours', hand.mood, `brand colours first; without them: ${hand.colours}`));
  out.push(line('hero', hand.hero, d.hero.says));
  out.push(line('nav', hand.nav, d.nav.says));
  out.push(line('tempo', hand.tempo, d.tempo.says));
  out.push(line('voice', hand.voice, d.voice.says));
  for (const [slot, part] of Object.entries(d.parts)) out.push(line(slot, part));
  out.push(`  ideas    write one candidate from each: ${d.lenses.map((l, i) => `${i + 1} ${l}`).join(', ')}; strike any that fail a test, then "deal.mjs roll ${d.lenses.length} --strike <numbers>"`);
  out.push(`  as       a reference: take its idea and whatever serves this brief; the colours, type, scrollbar and layout are yours to make`);
  if (d.style.kit?.signals) out.push(`  borrow   ${d.style.kit.signals.join('; ')}`);
  if (d.style.kit?.cliche) out.push(`  not this ${d.style.kit.cliche}`);
  if (hand.recent.length) out.push(`  recent   ${hand.recent.map((e) => `${e.style}/${e.ground}/${e.hero}`).join(', ')}`);
  if (hand.repeat) out.push(`  WARN     still close to the build of ${hand.repeat.past.at}: same ${hand.repeat.same.join(', ')}`);
  return out.join('\n');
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
  if (cmd === 'check') {
    const r = check(o);
    console.log(o.json ? JSON.stringify(r) : r.ok ? (r.note || 'This build is not a near repeat of the recent ones.') : `WARN near-repeat: same ${r.same.join(', ')} as the build of ${r.past.at} (${r.past.project}). Change two of them.`);
    return;
  }
  if (cmd === 'history') {
    const h = readHistory(o);
    return console.log(o.json ? JSON.stringify(h, null, 1) : h.length ? h.map((e) => `${e.at.slice(0, 10)}  ${KEYS.map((k) => e[k]).join(' / ')}  ${e.project || ''}`).join('\n') : historyOn(o) ? 'No builds yet.' : 'History is off.');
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
  console.log(o.json ? JSON.stringify({ ...hand, detail: undefined, hero: hand.detail.hero, nav: hand.detail.nav, tempo: hand.detail.tempo, voice: hand.detail.voice, concept: hand.detail.style.concept }, null, 1) : show(hand));
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main();
