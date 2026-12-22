#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { hash } from './lettering/geometry.mjs';
import { drawName, settle, toSvg } from './lettering/draw.mjs';
import { MOVES } from './lettering/moves.mjs';
import { readBack, sheet } from './lettering/proof.mjs';
import { rgb } from './lettering/colour.mjs';
import { TOOLS } from './lettering/tools.mjs';

export { drawName, settle, toSvg, viewOf } from './lettering/draw.mjs';
export { TOOLS } from './lettering/tools.mjs';
export { MOVES } from './lettering/moves.mjs';

const USAGE = `Sauce letters: draw a client's name instead of typing it. The alphabet is dealt from the client,
the strokes are made by a tool from the client's trade, and every letter is checked against the
rest of its alphabet before the name is written.

  node letters.mjs pick "<the trade in a few words>"
  node letters.mjs "Gust" --tool cut --seed gust-bakery --out brand/name.svg
  node letters.mjs proof "Gust" --tool cut --seed gust-bakery --out brand/name.svg
  node letters.mjs read "<the letters you read>" --proof brand/name.proof.json
  node letters.mjs tools

  --tool     the tool (see tools). Left out, --brief "<trade>" chooses it.
  --seed     the client. The same seed always deals the same alphabet; another seed, another one.
  --ink --accent --ground --third --fourth   the page's colours, as hex. No --ink writes currentColor.
  --vars     write the colours as var(--ink), var(--accent) and so on, with the hex as the fallback.
  --cut      the one drawn move, as letter:move ("A:wave", "i:flame", "o2:hands", "R:sweep").
  --case     upper, lower or typed. Left out, the client's seed chooses among those the tool suits.
  --form     swap a letter's shape, as "g=single,A=point,R=swing".
  --set      pin a trait of the hand from 0 to 1 or as its own number, as "width=1.1,round=1,open=0.8".
  --html     print the accessible markup too: the drawing hidden from screen readers, the name kept as text.
  --force    write the name even when the check still finds two letters too close.

A name on two lines takes a bar where it breaks: "Rivers|House". Each run writes the name and a
small version for the header (name.small.svg). proof writes a picture sheet (name.proof.png) and
a key; read the last row of the sheet back with the read command before the name ships.`;

function args(argv) {
  const o = { _: [] };
  for (let i = 0; i < argv.length; i++) {
    if (!argv[i].startsWith('--')) { o._.push(argv[i]); continue; }
    const key = argv[i].slice(2), flag = ['html', 'vars', 'force', 'help'].includes(key);
    o[key] = flag ? true : argv[++i];
  }
  return o;
}

export function pick(brief, seed = brief) {
  const said = String(brief).toLowerCase().split(/[^\p{L}\d]+/u).filter(Boolean), text = ` ${said.join(' ')} `;
  const hit = (word) => (word.includes(' ') ? text.includes(` ${word}`) : said.some((w) => w === word || (word.length > 3 && w.startsWith(word))));
  const scored = Object.entries(TOOLS).map(([id, tool]) => ({ id, score: tool.trades.filter(hit).length, does: tool.does })).sort((a, b) => b.score - a.score || (hash(`${seed}|${a.id}`) - hash(`${seed}|${b.id}`)));
  return scored.filter((t) => t.score > 0).concat(scored.filter((t) => !t.score).slice(0, 3)).slice(0, 5);
}

const pairs = (text, number) => Object.fromEntries(String(text || '').split(',').filter(Boolean).map((item) => { const [k, v] = item.split('=').map((x) => x.trim()); return [k === '&' ? 'and' : k, number ? Number(v) : v]; }));

function options(o, text) {
  const colours = {};
  for (const key of ['ink', 'accent', 'ground', 'third', 'fourth']) if (o[key]) { if (!rgb(o[key])) throw new Error(`--${key} takes a hex colour, not "${o[key]}"`); colours[key] = o[key]; }
  const tool = o.tool || (o.brief ? pick(o.brief, o.seed || text)[0].id : null);
  if (!tool) throw new Error('choose a --tool (node letters.mjs pick "<the trade>" ranks them), or give --brief');
  if (!TOOLS[tool]) throw new Error(`unknown tool "${tool}"; use ${Object.keys(TOOLS).join(', ')}`);
  if (o.case && !['upper', 'lower', 'typed'].includes(o.case)) throw new Error('--case takes upper, lower or typed');
  return { text, tool, seed: o.seed ?? text, colours, cut: o.cut, as: o.case, fixed: { ...pairs(o.set, true), ...(o.form ? { forms: pairs(o.form) } : {}) } };
}

const escape = (text) => String(text).replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[ch]);
const say = (f) => (f.kind === 'close' ? `${f.a} and ${f.b} are too close at ${f.cap}px` : `${f.a} reads as ${f.b} at ${f.cap}px`);

export const htmlFor = (svg, name) => `<span class="wordmark">${svg.trim()}<span class="wordmark-text">${escape(name)}</span></span>
<style>.wordmark{position:relative;display:inline-block}.wordmark svg{display:block;height:var(--wordmark-height,1em);width:auto}.wordmark-text{position:absolute;inset:0 auto auto 0;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}</style>`;

export function make(o, text) {
  const opts = options(o, text), settled = settle(opts), common = { ...opts, as: settled.casing, fixed: settled.fixed, extra: settled.extra }, title = text.replace(/\s*\|\s*/g, ' ');
  const big = drawName(common), small = drawName({ ...common, small: true }), id = `n${hash(`${text}|${opts.tool}|${opts.seed}`).toString(36)}`;
  return { opts, settled, title, big, small, svg: toSvg(big, { title, live: o.vars, id }), smallSvg: toSvg(small, { title, live: o.vars, id: `${id}s` }), hidden: () => toSvg(big, { hidden: true, live: o.vars, id }) };
}

function main(argv) {
  const o = args(argv), [first, second] = o._;
  if (o.help || !first) { console.log(USAGE); return first || o.help ? 0 : 2; }
  if (first === 'tools') {
    for (const [id, tool] of Object.entries(TOOLS)) console.log(`${id.padEnd(9)} ${tool.does}\n${''.padEnd(9)} for: ${tool.trades.slice(0, 9).join(', ')}`);
    console.log(`\nCuts, as letter:move\n${Object.entries(MOVES).map(([id, m]) => `${id.padEnd(9)} ${m.about}`).join('\n')}`);
    return 0;
  }
  if (first === 'pick') {
    if (!second) throw new Error('say what the client does: node letters.mjs pick "cake shop in Lyon"');
    for (const t of pick(second, o.seed)) console.log(`${t.id.padEnd(9)} ${t.score ? '' : '(no trade word matched) '}${t.does}`);
    return 0;
  }
  if (first === 'read') {
    if (!second || !o.proof) throw new Error('node letters.mjs read "<the letters you read>" --proof <name>.proof.json');
    const key = JSON.parse(fs.readFileSync(o.proof, 'utf8')), result = readBack(key, second);
    if (result.wrong.length || result.short) { console.log(`Not yet: ${result.short ? `the line has ${result.count} letters. ` : ''}Misread at ${result.wrong.join(', ')}. Change those letters (--form, --set open=1) or the tool, and proof it again.`); return 1; }
    fs.writeFileSync(o.proof, `${JSON.stringify({ ...key, read: true }, null, 2)}\n`);
    console.log(`Read back clean: ${result.count} of ${result.count}. ${key.name} can ship.`);
    return 0;
  }
  const proofing = first === 'proof', text = proofing ? second : first;
  if (!text) throw new Error('give the name to draw');
  const made = make(o, text), out = path.resolve(o.out || 'brand/name.svg'), base = out.replace(/\.svg$/i, ''), log = o.html ? console.error : console.log;
  for (const c of made.settled.changes) log(`adjusted: ${c}`);
  if (made.settled.problems.length) {
    log([...new Set(made.settled.problems.map(say))].join('\n'));
    if (!o.force && !proofing) { console.error('Nothing written. Try --form or --set open=1, another --seed or another tool; --force writes it anyway.'); return 3; }
  }
  if (made.settled.nearby.length) log(`look twice: ${[...new Set(made.settled.nearby.map((f) => `${f.a} against ${f.b}`))].join(', ')}`);
  fs.mkdirSync(path.dirname(out), { recursive: true });
  fs.writeFileSync(`${base}.svg`, made.svg);
  fs.writeFileSync(`${base}.small.svg`, made.smallSvg);
  const [, , w, h] = made.big.box;
  log(`${made.title}: ${made.opts.tool}, ${made.settled.casing === 'typed' ? 'as typed' : `${made.settled.casing} case`}, ${(w / h).toFixed(2)} to 1`);
  log(`  ${base}.svg (${(made.svg.length / 1024).toFixed(1)} KB) and ${base}.small.svg (${(made.smallSvg.length / 1024).toFixed(1)} KB), for 40px and under`);
  if (proofing) {
    const { png, key } = sheet(made.opts, made.settled);
    fs.writeFileSync(`${base}.proof.png`, png);
    fs.writeFileSync(`${base}.proof.json`, `${JSON.stringify(key, null, 2)}\n`);
    log(`  ${base}.proof.png: look at it, then read its last row back:\n  node letters.mjs read "<${key.marks.length} letters>" --proof ${base}.proof.json`);
  }
  if (o.html) console.log(htmlFor(made.hidden(), made.title));
  return 0;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try { process.exitCode = main(process.argv.slice(2)); } catch (error) { console.error(error.message); process.exitCode = 2; }
}
