#!/usr/bin/env node
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';

export const SETS = {
  phosphor: {
    pkg: '@phosphor-icons/core', version: '2.1.1', licence: 'MIT',
    feel: 'rounded and friendly, with six weights from hairline to a tinted duotone',
    looks: {
      thin: (n) => `assets/thin/${n}-thin.svg`,
      light: (n) => `assets/light/${n}-light.svg`,
      regular: (n) => `assets/regular/${n}.svg`,
      bold: (n) => `assets/bold/${n}-bold.svg`,
      fill: (n) => `assets/fill/${n}-fill.svg`,
      duotone: (n) => `assets/duotone/${n}-duotone.svg`,
    },
  },
  tabler: {
    pkg: '@tabler/icons', version: '3.54.0', licence: 'MIT',
    feel: 'even 2px lines on a strict grid: technical, instrument-like, precise',
    looks: {
      outline: (n) => `icons/outline/${n}.svg`,
      filled: (n) => `icons/filled/${n}.svg`,
    },
  },
  iconoir: {
    pkg: 'iconoir', version: '7.12.2', licence: 'MIT',
    feel: 'fine 1.5px geometric lines with open ends: editorial, calm, architectural',
    looks: {
      regular: (n) => `icons/regular/${n}.svg`,
      solid: (n) => `icons/solid/${n}.svg`,
    },
  },
  pixel: {
    pkg: 'pixelarticons', version: '2.4.2', licence: 'MIT',
    feel: 'square pixels on a 24 grid: arcade, games, zines, anything retro or digital-raw',
    looks: {
      pixel: (n) => `svg/${n}.svg`,
    },
  },
};

export const VIBES = [
  { words: ['pixel', 'retro', 'arcade', 'game', 'games', 'gaming', '8bit', 'zine', 'glitch', 'terminal', 'crt'], pick: ['pixel', 'pixel'] },
  { words: ['technical', 'precise', 'engineering', 'instrument', 'data', 'lab', 'spec', 'machine', 'industrial', 'developer', 'dev'], pick: ['tabler', 'outline'] },
  { words: ['solid', 'utility', 'workwear', 'hivis', 'rugged', 'trade', 'tradesperson'], pick: ['tabler', 'filled'] },
  { words: ['editorial', 'calm', 'architect', 'architecture', 'gallery', 'minimal', 'quiet', 'luxury', 'fashion', 'fine'], pick: ['iconoir', 'regular'] },
  { words: ['delicate', 'hairline', 'elegant', 'botanical', 'almanac', 'wine', 'menu'], pick: ['phosphor', 'light'] },
  { words: ['darkroom', 'film', 'silver', 'night', 'moody'], pick: ['phosphor', 'thin'] },
  { words: ['bold', 'loud', 'poster', 'civic', 'sign', 'signage', 'sport', 'kids'], pick: ['phosphor', 'bold'] },
  { words: ['gig', 'flyer', 'punk', 'sticker', 'neon', 'club'], pick: ['phosphor', 'fill'] },
  { words: ['friendly', 'warm', 'playful', 'soft', 'travel', 'outdoor', 'packaging', 'food', 'cafe', 'family', 'software', 'app', 'saas'], pick: ['phosphor', 'duotone'] },
];

export const STYLE_LEANS = {
  datasheet: ['tabler', 'outline'], 'exploded-view': ['tabler', 'outline'], ledger: ['iconoir', 'regular'],
  'field-ready': ['tabler', 'filled'], civic: ['phosphor', 'bold'], 'riso-broadsheet': ['phosphor', 'bold'],
  'flyer-wall': ['phosphor', 'fill'], gallery: ['iconoir', 'regular'], 'menu-card': ['phosphor', 'light'],
  almanac: ['phosphor', 'light'], darkroom: ['phosphor', 'thin'], seamless: ['phosphor', 'duotone'],
  'field-guide': ['phosphor', 'duotone'], 'window-seat': ['phosphor', 'duotone'], floodlit: ['phosphor', 'duotone'],
};

const USAGE = `Sauce icons: interface icons with character, from a few pinned open sets, each with its own feel.
The site picks one set and one look that suit its idea, and the icons go into the site as one local
sprite, so no page calls a CDN and nothing extra ships with the site.

  node icons.mjs sets                                         every set, its looks and its feel
  node icons.mjs pick [--vibe "words about the site"] [--style <style id>]   sets ranked for this site
  node icons.mjs search <word> [--set tabler]                 names that contain the word
  node icons.mjs get <name> [<name>...] --set <set> --look <look> [--out icons]
  node icons.mjs scan <site folder> --set <set> --look <look> [--out <site>/icons]

The vibe leads and a style only leans: a datasheet site that is warm and for families can wear a
duotone. One set and one look per site: the choice is kept in .sauce/icons.json beside the build,
and a later run in another look stops unless --replace is given, which redraws every icon.
Sets come from the npm registry and are cached in ${'$'}SAUCE_CACHE or ~/.cache/sauce.
Writes <out>/sprite.svg (symbols with id "i-<name>"). In the page:
  <svg class="icon" aria-hidden="true"><use href="icons/sprite.svg#i-phone"/></svg>`;

export function fileFor(set, look, name) {
  const draw = SETS[set]?.looks[look];
  if (!draw) throw new Error(`unknown look ${set}/${look}; run: node icons.mjs sets`);
  return draw(name);
}

const PAINT = ['fill', 'stroke', 'stroke-width', 'stroke-linecap', 'stroke-linejoin'];

export function symbol(name, svgText) {
  const root = svgText.match(/<svg\b[^>]*>/)?.[0] || '<svg>';
  const attr = (key) => root.match(new RegExp(`\\s${key}="([^"]*)"`))?.[1];
  const view = attr('viewBox') || '0 0 24 24';
  const paint = { fill: 'currentColor', ...Object.fromEntries(PAINT.map((key) => [key, attr(key)]).filter(([, value]) => value)) };
  const inner = svgText.replace(/^[\s\S]*?<svg\b[^>]*>/, '').replace(/<\/svg>\s*$/, '').replace(/<path stroke="none" d="M0 0h24v24H0z" fill="none"\s*\/>/, '').replace(/\s*\n\s*/g, ' ').replace(/>\s+</g, '><').trim();
  return `<symbol id="i-${name}" viewBox="${view}"${Object.entries(paint).map(([key, value]) => ` ${key}="${value}"`).join('')}>${inner}</symbol>`;
}

export function sprite(symbols) {
  return `<svg xmlns="http://www.w3.org/2000/svg" style="display:none">\n${symbols.join('\n')}\n</svg>\n`;
}

export function namesIn(html) {
  return [...new Set([...html.matchAll(/data-icon\s*=\s*["']([a-z0-9-]+)["']/g)].map((m) => m[1]))];
}

export function words(text) {
  return new Set(String(text || '').toLowerCase().replace(/-/g, '').split(/[^a-z0-9]+/).filter(Boolean));
}

export function rank({ vibe = '', style = '' } = {}) {
  const said = words(vibe);
  const scores = new Map();
  const add = ([set, look], n) => { const key = `${set}/${look}`; scores.set(key, (scores.get(key) || 0) + n); };
  for (const v of VIBES) add(v.pick, v.words.filter((w) => said.has(w)).length * 2);
  if (STYLE_LEANS[style]) add(STYLE_LEANS[style], 1);
  for (const [set, def] of Object.entries(SETS)) for (const look of Object.keys(def.looks)) add([set, look], 0);
  return [...scores].sort((a, b) => b[1] - a[1]).map(([key, score]) => { const [set, look] = key.split('/'); return { set, look, score }; });
}

export function untar(buffer) {
  const files = new Map();
  for (let at = 0; at + 512 <= buffer.length;) {
    const head = buffer.subarray(at, at + 512);
    if (head.every((b) => b === 0)) break;
    const field = (start, length) => head.subarray(start, start + length).toString('utf8').replace(/\0.*$/s, '');
    const prefix = field(345, 155);
    const name = (prefix ? `${prefix}/` : '') + field(0, 100);
    const size = parseInt(field(124, 12).trim() || '0', 8);
    const type = field(156, 1);
    if (type === '0' || type === '') files.set(name.replace(/^package\//, ''), buffer.subarray(at + 512, at + 512 + size));
    at += 512 + Math.ceil(size / 512) * 512;
  }
  return files;
}

const cacheDir = () => process.env.SAUCE_CACHE || path.join(os.homedir(), '.cache', 'sauce');

async function load(set) {
  const def = SETS[set];
  if (!def) throw new Error(`unknown set ${set}; use ${Object.keys(SETS).join(', ')}`);
  const file = path.join(cacheDir(), `${def.pkg.replace('/', '+')}@${def.version}.tgz`);
  if (!fs.existsSync(file)) {
    const base = def.pkg.split('/').pop();
    const res = await fetch(`https://registry.npmjs.org/${def.pkg}/-/${base}-${def.version}.tgz`);
    if (!res.ok) throw new Error(`could not fetch ${def.pkg}@${def.version}: HTTP ${res.status}`);
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, Buffer.from(await res.arrayBuffer()));
  }
  return untar(zlib.gunzipSync(fs.readFileSync(file)));
}

export function choice(recordPath, set, look, replace) {
  const before = fs.existsSync(recordPath) ? JSON.parse(fs.readFileSync(recordPath, 'utf8')) : null;
  if (before && (before.set !== set || before.look !== look) && !replace) {
    throw new Error(`this site wears ${before.set}/${before.look} (${recordPath}); one set and one look per site. Use that, or --replace to redraw every icon in ${set}/${look}`);
  }
  return before;
}

async function get(list, { set, look, out, record, replace }) {
  fileFor(set, look, 'x');
  const before = choice(record, set, look, replace);
  const files = await load(set);
  const spritePath = path.join(out, 'sprite.svg');
  const kept = !replace && fs.existsSync(spritePath) ? [...fs.readFileSync(spritePath, 'utf8').matchAll(/<symbol id="i-([a-z0-9-]+)"[\s\S]*?<\/symbol>/g)].map((m) => m[1]) : [];
  const names = [...new Set([...(replace && before ? before.icons || [] : kept), ...list])];
  const symbols = [], missing = [];
  for (const name of names) {
    const svg = files.get(fileFor(set, look, name));
    if (svg) symbols.push(symbol(name, svg.toString('utf8'))); else missing.push(name);
  }
  fs.mkdirSync(out, { recursive: true });
  fs.writeFileSync(spritePath, sprite(symbols));
  fs.mkdirSync(path.dirname(record), { recursive: true });
  const def = SETS[set];
  fs.writeFileSync(record, JSON.stringify({ set, look, package: `${def.pkg}@${def.version}`, licence: def.licence, icons: names.filter((n) => !missing.includes(n)) }, null, 1) + '\n');
  console.log(`${symbols.length} icons in ${set}/${look} -> ${spritePath}`);
  if (missing.length) console.log(`not in ${set}: ${missing.join(', ')} (try: node icons.mjs search <word> --set ${set})`);
  return missing.length ? 1 : 0;
}

function args(argv) {
  const o = { _: [] };
  for (let i = 0; i < argv.length; i++) {
    if (argv[i].startsWith('--')) o[argv[i].slice(2)] = argv[i + 1] && !argv[i + 1].startsWith('--') ? argv[++i] : true;
    else o._.push(argv[i]);
  }
  return o;
}

function walk(dir, out = []) {
  for (const f of fs.readdirSync(dir)) {
    if (f.startsWith('.') || f === 'node_modules') continue;
    const p = path.join(dir, f);
    if (fs.statSync(p).isDirectory()) walk(p, out); else if (/\.html?$/i.test(f)) out.push(p);
  }
  return out;
}

async function main() {
  const o = args(process.argv.slice(2));
  const [cmd, ...rest] = o._;
  const record = path.resolve(o.record || path.join('.sauce', 'icons.json'));
  if (cmd === 'sets') {
    for (const [id, def] of Object.entries(SETS)) console.log(`${id.padEnd(9)} ${Object.keys(def.looks).join(', ').padEnd(42)} ${def.feel}`);
    return 0;
  }
  if (cmd === 'pick') {
    const ranked = rank({ vibe: o.vibe, style: o.style }).slice(0, 4);
    for (const r of ranked) console.log(`${`${r.set}/${r.look}`.padEnd(18)} ${SETS[r.set].feel}`);
    console.log(`Draw a few of the site's own icons in the top two and keep the one that reads as this site.`);
    return 0;
  }
  if (cmd === 'search' && rest[0]) {
    const set = o.set || 'phosphor';
    const look = Object.keys(SETS[set]?.looks || {})[0];
    if (!look) throw new Error(`unknown set ${set}; use ${Object.keys(SETS).join(', ')}`);
    const folder = path.dirname(fileFor(set, look, 'x'));
    const hits = [...(await load(set)).keys()].filter((f) => f.startsWith(`${folder}/`)).map((f) => path.basename(f, '.svg').replace(new RegExp(`-${look}$`), '')).filter((n) => n.includes(rest[0].toLowerCase())).sort();
    console.log(hits.length ? hits.join('\n') : `nothing in ${set} contains "${rest[0]}"`);
    return 0;
  }
  const need = () => { if (!o.set || !o.look) throw new Error('give --set and --look; run: node icons.mjs pick --vibe "..."'); };
  if (cmd === 'get' && rest.length) { need(); return get(rest, { set: o.set, look: o.look, out: path.resolve(o.out || 'icons'), record, replace: Boolean(o.replace) }); }
  if (cmd === 'scan' && rest[0]) {
    need();
    const list = [...new Set(walk(path.resolve(rest[0])).flatMap((f) => namesIn(fs.readFileSync(f, 'utf8'))))];
    if (!list.length) { console.log('no data-icon="name" found'); return 0; }
    return get(list, { set: o.set, look: o.look, out: path.resolve(o.out || path.join(rest[0], 'icons')), record, replace: Boolean(o.replace) });
  }
  console.log(USAGE);
  return cmd ? 2 : 0;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main().then((code) => { process.exitCode = code || 0; }, (e) => { console.error(e.message); process.exitCode = 2; });
