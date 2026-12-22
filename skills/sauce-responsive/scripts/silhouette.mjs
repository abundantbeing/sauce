#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { historyOn, paths, readHistory } from '../../sauce/scripts/deal.mjs';

export const SCREENS = { wide: { width: 1440, height: 900, cols: 12, rows: 8 }, phone: { width: 390, height: 844, cols: 6, rows: 12 } };
const MARK = { menu: 'm', action: 'a', words: 'w', subject: 's' };
const COVERS = { menu: 0.12, action: 0.2, words: 0.1, subject: 0.35 };
const WEIGHTS = { words: 0.4, subject: 0.4, action: 0.12, menu: 0.08 };
const ALIKE = 0.9, SAME_PLAN = 0.62;
const LOOK_BACK = 6;

const USAGE = `sauce-responsive silhouette: the first screen as a coarse grid of words (w), subject (s), action (a),
menu (m) and empty ground (.), kept so a build can be told from the ones before it.

  node sweep.mjs <url> --silhouette     take it from the page at 1440 and 390, and compare it
  node silhouette.mjs [show]            print the grid kept in .sauce/silhouette.json
  node silhouette.mjs check [--json]    is this first screen laid out like the recent builds?

It is written to .sauce/silhouette.json and beside the build in the dealer's history (SAUCE_HISTORY=off
keeps it out of the history). A likeness is a WARN (look-alike), never a FAIL: a series for one client may
match on purpose, and is waived in .sauce/waivers.json.`;

export function collect() {
  const W = innerWidth, H = innerHeight, boxes = [];
  const add = (kind, r) => { if (r.width > 2 && r.height > 2 && r.bottom > 0 && r.top < H && r.right > 0 && r.left < W) boxes.push({ kind, x: Math.round(r.left), y: Math.round(r.top), w: Math.round(r.width), h: Math.round(r.height) }); };
  const seen = (el) => {
    if (el.checkVisibility && !el.checkVisibility({ opacityProperty: true, visibilityProperty: true })) return false;
    const cs = getComputedStyle(el);
    return cs.display !== 'none' && cs.visibility !== 'hidden' && +cs.opacity !== 0;
  };
  const menu = [...document.querySelectorAll('[data-nav], header, nav')].filter((el) => !el.closest('footer, article') && el.getBoundingClientRect().top + scrollY < 200 && !el.querySelector('h1'));
  const inMenu = (el) => menu.some((m) => m.contains(el));
  const controls = [...document.querySelectorAll('a[href], button, [role="button"], input, select, textarea, summary')].filter(seen);
  const drawn = (el) => { const cs = getComputedStyle(el); return el.tagName !== 'A' || parseFloat(cs.borderTopWidth) > 0 || !/^(transparent|rgba\(0, 0, 0, 0\))$/.test(cs.backgroundColor) || cs.backgroundImage !== 'none'; };
  const actions = controls.filter((el) => !inMenu(el) && drawn(el));
  for (const el of controls) if (inMenu(el)) add('menu', el.getBoundingClientRect());
  for (const el of actions) add('action', el.getBoundingClientRect());
  const range = document.createRange(), walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let t = walker.nextNode(); t; t = walker.nextNode()) {
    const p = t.parentElement;
    if (!t.data.trim() || p.closest('script, style, noscript, svg, template') || inMenu(p) || actions.some((a) => a.contains(p)) || !seen(p)) continue;
    range.selectNodeContents(t);
    for (const r of range.getClientRects()) add('words', r);
  }
  for (const el of document.querySelectorAll('h1 img, h1 svg')) if (seen(el)) add('words', el.getBoundingClientRect());
  const marked = [...document.querySelectorAll('[data-hero-subject]')].filter(seen);
  const drawings = [...document.querySelectorAll('img, video, canvas, svg')].filter((el) => !el.closest('h1') && !el.parentElement.closest('svg'));
  const backed = [...document.querySelectorAll('body *')].filter((el) => /url\(/.test(getComputedStyle(el).backgroundImage));
  for (const el of marked.length ? marked : [...drawings, ...backed].filter((el) => !inMenu(el) && !actions.some((a) => a.contains(el)) && seen(el))) {
    const r = el.getBoundingClientRect();
    if (r.width * r.height > W * H * 0.03) add('subject', r);
  }
  return { width: W, height: H, boxes };
}

export function gridOf({ width, height, boxes }, { cols, rows }) {
  const cw = width / cols, ch = height / rows, FINE = 6;
  const out = [];
  for (let row = 0; row < rows; row++) {
    let line = '';
    for (let col = 0; col < cols; col++) {
      const share = { menu: 0, action: 0, words: 0, subject: 0 };
      for (let i = 0; i < FINE * FINE; i++) {
        const x = (col + ((i % FINE) + 0.5) / FINE) * cw, y = (row + (Math.floor(i / FINE) + 0.5) / FINE) * ch;
        const kinds = new Set(boxes.filter((b) => x >= b.x && x < b.x + b.w && y >= b.y && y < b.y + b.h).map((b) => b.kind));
        for (const kind of kinds) share[kind] += 1 / (FINE * FINE);
      }
      const kind = Object.keys(MARK).find((k) => share[k] >= COVERS[k]);
      line += kind ? MARK[kind] : '.';
    }
    out.push(line);
  }
  return out;
}

export const silhouette = (layouts) => Object.fromEntries(Object.entries(SCREENS).filter(([name]) => layouts[name]).map(([name, screen]) => [name, gridOf(layouts[name], screen)]));

const cells = (grid, kind) => grid.flatMap((line, y) => [...line].flatMap((mark, x) => (mark === MARK[kind] ? [[x, y]] : [])));

function middle(grid, kind) {
  const found = cells(grid, kind);
  if (!found.length) return null;
  const mean = (axis, size) => (found.reduce((sum, cell) => sum + cell[axis], 0) / found.length + 0.5) / size;
  return { x: mean(0, grid[0].length), y: mean(1, grid.length), share: found.length / (grid.length * grid[0].length) };
}

function ringed(grid) {
  const words = cells(grid, 'words'), cols = grid[0].length;
  const from = Math.min(...words.map(([x]) => x)), to = Math.max(...words.map(([x]) => x)), rows = [...new Set(words.map(([, y]) => y))];
  const beside = (a, b) => rows.filter((y) => [...grid[y].slice(a, b)].filter((mark) => mark === MARK.subject).length * 2 > b - a).length / rows.length;
  return from >= cols / 6 && cols - 1 - to >= cols / 6 && beside(0, from) > 0.5 && beside(to + 1, cols) > 0.5;
}

function flanked(grid) {
  const words = cells(grid, 'words').map(([x]) => x), subject = cells(grid, 'subject').map(([x]) => x);
  const before = words.filter((x) => x < Math.min(...subject)).length, after = words.filter((x) => x > Math.max(...subject)).length;
  return before && after && (before + after) / words.length >= 0.6;
}

export function plan(grid) {
  const words = middle(grid, 'words'), subject = middle(grid, 'subject');
  if (!words && !subject) return 'an empty first screen';
  if (!subject) return `words alone, ${words.x < 0.42 ? 'to the left' : words.x > 0.58 ? 'to the right' : 'across the middle'}`;
  if (!words) return 'the subject alone';
  if (ringed(grid)) return 'words in the middle of the subject';
  const dx = subject.x - words.x, dy = subject.y - words.y;
  if (Math.abs(dx) >= 0.16 && Math.abs(dx) >= Math.abs(dy) * 0.8) return dx > 0 ? 'words left, subject right' : 'subject left, words right';
  if (Math.abs(dy) >= 0.12) return dy > 0 ? 'words on top, subject below' : 'subject on top, words below';
  return flanked(grid) ? 'words on both sides of the subject' : 'words over the subject';
}

const near = (list) => { const set = new Set(); for (const [x, y] of list) for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) set.add(`${x + dx},${y + dy}`); return set; };

function match(a, b) {
  if (!a.length && !b.length) return null;
  if (!a.length || !b.length) return 0;
  const byA = near(a), byB = near(b);
  return (a.filter(([x, y]) => byB.has(`${x},${y}`)).length + b.filter(([x, y]) => byA.has(`${x},${y}`)).length) / (a.length + b.length);
}

export function likeness(a, b) {
  let score = 0, weight = 0;
  for (const [kind, w] of Object.entries(WEIGHTS)) {
    const m = match(cells(a, kind), cells(b, kind));
    if (m === null) continue;
    score += m * w;
    weight += w;
  }
  return weight ? score / weight : 1;
}

export function compare(a, b) {
  const wide = likeness(a.wide, b.wide);
  const phone = a.phone && b.phone ? likeness(a.phone, b.phone) : null;
  const score = phone === null ? wide : wide * 0.75 + phone * 0.25;
  const samePlan = plan(a.wide) === plan(b.wide);
  return { score, wide, phone, plan: plan(a.wide), alike: score >= ALIKE || (samePlan && wide >= SAME_PLAN) };
}

const COUNT = ['no', 'one', 'two', 'three', 'four', 'five', 'six'];

export function family(now, past) {
  const looks = past.slice(0, LOOK_BACK).map((entry) => compare(now, entry.silhouette));
  const run = looks.findIndex((l) => !l.alike) < 0 ? looks.length : looks.findIndex((l) => !l.alike);
  const all = looks.filter((l) => l.alike).length;
  if (!run && all < 2) return null;
  const like = all > run ? `${COUNT[all]} of your last ${COUNT[looks.length]} builds` : run === 1 ? 'your last build' : `your last ${COUNT[run]} builds`;
  return { run, all, of: looks.length, plan: plan(now.wide), says: `${plan(now.wide)}, same as ${like}` };
}

const readJson = (file, fallback) => { try { return JSON.parse(fs.readFileSync(file, 'utf8')); } catch { return fallback; } };

function writeJson(file, value) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, JSON.stringify(value, null, 1) + '\n');
}

const fileFor = (opts) => path.join(paths(opts).project, 'silhouette.json');
const here = (opts) => path.resolve(opts.project || process.cwd());

export function keep(grids, opts = {}) {
  writeJson(fileFor(opts), { at: new Date().toISOString(), plan: plan(grids.wide), ...grids });
  if (!historyOn(opts)) return 0;
  let kept = 0;
  for (const file of [paths(opts).global, paths(opts).local]) {
    const list = readJson(file, null);
    if (!Array.isArray(list)) continue;
    const mine = list.filter((entry) => entry?.dir === here(opts)).sort((a, b) => String(b.at).localeCompare(String(a.at)))[0];
    if (!mine) continue;
    mine.silhouette = grids;
    writeJson(file, list);
    kept += 1;
  }
  return kept;
}

export function past(opts = {}) {
  const dirs = new Set([here(opts)]);
  return readHistory(opts).filter((entry) => {
    if (!entry.silhouette?.wide || dirs.has(entry.dir)) return false;
    dirs.add(entry.dir);
    return true;
  });
}

export function lookAlike(opts = {}) {
  const now = readJson(fileFor(opts), null);
  return now?.wide ? family(now, past(opts)) : null;
}

export const advice = (found) => `The first screen reads as ${found.says}. Change the plan, not the paint: move the words, let the subject lead or crop it, turn the page on its other axis; or waive look-alike in .sauce/waivers.json when a series matches on purpose.`;

function main() {
  const args = process.argv.slice(2);
  if (args.includes('--help') || args.includes('-h')) return console.log(USAGE);
  const now = readJson(fileFor({}), null);
  if (!now?.wide) { console.error('no .sauce/silhouette.json here: run sweep.mjs <url> --silhouette first'); process.exit(2); }
  if (args[0] === 'check') {
    const found = lookAlike();
    return console.log(args.includes('--json') ? JSON.stringify(found) : found ? `WARN look-alike: ${advice(found)}` : `This first screen (${plan(now.wide)}) is not laid out like the recent ones.`);
  }
  console.log([plan(now.wide), '', ...now.wide, ...(now.phone ? ['', ...now.phone] : [])].join('\n'));
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main();
