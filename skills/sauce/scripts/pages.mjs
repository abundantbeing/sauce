#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const HELP = `sauce pages: check a site of many pages as one site. Reads every .html page under a folder (a
file with no <html>, <body> or <title>, like sauce-brand's brand-head.html, is a partial and is skipped)
and checks that the pages hang together: every link lands, every page has its own title and
one h1, every page carries the same header links and a footer, the header marks the page you
are on, every page can be reached from the first, and a long menu is grouped.

  node pages.mjs <folder> [--json] [--sweep <base-url> [sweep options]]

  --sweep  after the check, run the responsive sweep on every page, served under <base-url>,
           one report folder per page under .sauce/sweep/<page>

Exit code 1 when any FAIL is found.`;

const HERE = path.dirname(fileURLToPath(import.meta.url));
const SWEEP = path.join(HERE, '..', '..', 'sauce-responsive', 'scripts', 'sweep.mjs');
const SKIP = /(^|\/)(node_modules|\.sauce|\.git)\//;
export const FLAT_MENU = 8;
const PAGE = /<(html|body|title)\b/i;

function walk(dir, root = dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const full = path.join(dir, e.name);
    const rel = path.relative(root, full).split(path.sep).join('/');
    if (SKIP.test(rel + (e.isDirectory() ? '/' : ''))) return [];
    if (e.isDirectory()) return walk(full, root);
    return /\.html?$/i.test(e.name) ? [rel] : [];
  });
}

const strip = (html) => html.replace(/<!--[\s\S]*?-->/g, '').replace(/<script\b[\s\S]*?<\/script>/gi, '').replace(/<style\b[\s\S]*?<\/style>/gi, '');

function block(html, open) {
  const at = html.search(open);
  if (at < 0) return '';
  const tag = html.slice(at).match(/^<([a-z0-9-]+)/i)[1].toLowerCase();
  const re = new RegExp(`<(/?)${tag}\\b[^>]*>`, 'gi');
  re.lastIndex = at;
  let depth = 0, m;
  while ((m = re.exec(html))) {
    depth += m[1] ? -1 : 1;
    if (!depth) return html.slice(at, re.lastIndex);
  }
  return html.slice(at);
}

const attr = (tag, name) => {
  const m = tag.match(new RegExp(`\\s${name}\\s*=\\s*("([^"]*)"|'([^']*)'|([^\\s>]+))`, 'i'));
  return m ? (m[2] ?? m[3] ?? m[4]) : null;
};

const links = (html) => [...html.matchAll(/<a\b[^>]*>/gi)].map((m) => ({ tag: m[0], href: attr(m[0], 'href') })).filter((l) => l.href != null);

const outside = (href) => /^([a-z][a-z0-9+.-]*:|\/\/)/i.test(href);

function resolve(from, href) {
  const [base, hash = ''] = href.split('#');
  const clean = base.split('?')[0];
  if (!clean) return { file: from, hash };
  let target = clean.startsWith('/') ? clean.slice(1) : path.posix.join(path.posix.dirname(from), clean);
  target = path.posix.normalize(target);
  if (target === '.' || target.endsWith('/')) target = (target === '.' ? '' : target) + 'index.html';
  else if (!/\.[a-z0-9]+$/i.test(target)) target += '/index.html';
  return { file: target.replace(/^\.\//, ''), hash };
}

function sheets(root, file, raw) {
  return [...raw.matchAll(/<link\b[^>]*>/gi)].map((m) => m[0]).filter((t) => /stylesheet/i.test(attr(t, 'rel') || '') && attr(t, 'href') && !outside(attr(t, 'href')))
    .map((t) => path.join(root, resolve(file, attr(t, 'href')).file)).filter((f) => fs.existsSync(f)).map((f) => fs.readFileSync(f, 'utf8')).join('\n');
}

function read(root, file) {
  const raw = fs.readFileSync(path.join(root, file), 'utf8');
  const html = strip(raw);
  const header = block(html, /<header\b/i) || block(html, /<[a-z]+\b[^>]*\bdata-nav\b/i);
  return {
    file,
    raw,
    css: sheets(root, file, raw),
    html,
    title: (raw.match(/<title\b[^>]*>([\s\S]*?)<\/title>/i)?.[1] || '').replace(/\s+/g, ' ').trim(),
    h1: (html.match(/<h1\b/gi) || []).length,
    footer: /<footer\b/i.test(html),
    ids: new Set([...html.matchAll(/\sid\s*=\s*["']?([^"'\s>]+)/gi)].map((m) => m[1])),
    header,
    links: links(html),
    navLinks: links(header),
    menu: block(html, /<[a-z]+\b[^>]*\bdata-(nav-panel|sheet)\b/i),
  };
}

export function checkPages(root) {
  const files = walk(root).filter((f) => PAGE.test(strip(fs.readFileSync(path.join(root, f), 'utf8')))).sort((a, b) => (a === 'index.html' ? -1 : b === 'index.html' ? 1 : a.localeCompare(b)));
  const pages = new Map(files.map((f) => [f, read(root, f)]));
  const fails = [], warns = [];
  const fail = (rule, file, msg) => fails.push({ rule, file, msg });
  const warn = (rule, file, msg) => warns.push({ rule, file, msg });
  if (!files.length) return { pages: [], fails: [{ rule: 'pages-none', file: root, msg: 'no .html pages found' }], warns };

  const titles = new Map();
  for (const p of pages.values()) {
    if (!p.title) fail('page-title', p.file, 'has no <title>');
    else if (titles.has(p.title)) fail('page-title', p.file, `shares its title "${p.title}" with ${titles.get(p.title)}; every page names itself`);
    else titles.set(p.title, p.file);
    if (p.h1 !== 1) fail('page-h1', p.file, `has ${p.h1} h1 elements; a page has exactly one`);
    if (!p.footer) fail('page-footer', p.file, 'has no footer; every page ends on the finale');
    if (!p.header) fail('page-header', p.file, 'has no header; every page carries the same header');
    for (const l of p.links) {
      if (outside(l.href) || l.href === '#' || /^#$|^javascript:/i.test(l.href)) continue;
      const { file, hash } = resolve(p.file, l.href);
      const target = pages.get(file) || (fs.existsSync(path.join(root, file)) ? null : undefined);
      if (target === undefined) fail('page-link', p.file, `links to ${l.href}, which is not a page or file in the site`);
      else if (target && hash && !target.ids.has(decodeURIComponent(hash))) fail('page-anchor', p.file, `links to ${l.href}, but ${file} has no id "${hash}"`);
    }
  }

  const home = pages.get(files[0]);
  const navSet = (p) => [...new Set(p.navLinks.filter((l) => !outside(l.href) && !l.href.startsWith('#')).map((l) => resolve(p.file, l.href).file))].sort().join(' ');
  const homeNav = navSet(home);
  for (const p of pages.values()) {
    if (p === home || !p.header) continue;
    if (navSet(p) !== homeNav) fail('page-nav', p.file, `its header links differ from ${home.file}'s; the header is the same on every page`);
  }
  for (const p of pages.values()) {
    const own = p.navLinks.filter((l) => !outside(l.href) && !l.href.startsWith('#') && resolve(p.file, l.href).file === p.file && !/\bdata-wordmark\b|class\s*=\s*["'][^"']*\b(wordmark|logo|brand)\b/i.test(l.tag));
    if (own.length && !own.some((l) => /aria-current\s*=\s*["']?page/i.test(l.tag))) fail('page-current', p.file, 'links to itself in the header without aria-current="page"; the header marks the page you are on');
  }

  const seen = new Set([home.file]), queue = [home.file];
  while (queue.length) {
    const p = pages.get(queue.shift());
    for (const l of p.links) {
      if (outside(l.href)) continue;
      const { file } = resolve(p.file, l.href);
      if (pages.has(file) && !seen.has(file)) { seen.add(file); queue.push(file); }
    }
  }
  for (const f of files) if (!seen.has(f)) fail('page-orphan', f, `cannot be reached by following links from ${home.file}`);

  if (files.length > 1) {
    for (const p of pages.values()) {
      if (!/view-transition/i.test(p.raw + p.css)) { warn('page-transition', p.file, 'has no view transition; the header should stay put while the page changes under it (sauce-motion transitions.md)'); break; }
    }
    const menuLinks = links(home.menu || home.header).filter((l) => !outside(l.href));
    const grouped = /<(h2|h3|h4)\b|\bdata-nav-group\b|<(ul|ol)\b[\s\S]*<(ul|ol)\b/i.test(home.menu || '');
    if (menuLinks.length > FLAT_MENU && !grouped) warn('menu-flat', home.file, `the menu lists ${menuLinks.length} links in one run; past ${FLAT_MENU}, group them under a few named heads (data-nav-group)`);
  }
  return { pages: files, fails, warns };
}

function main() {
  const argv = process.argv.slice(2);
  if (!argv.length || argv[0] === '-h' || argv[0] === '--help') {
    console.log(HELP);
    process.exit(argv.length ? 0 : 2);
  }
  const root = path.resolve(argv[0]);
  const json = argv.includes('--json');
  const si = argv.indexOf('--sweep');
  const result = checkPages(root);
  if (json) console.log(JSON.stringify(result, null, 1));
  else {
    console.log(`${result.pages.length} pages`);
    for (const f of result.fails) console.log(`FAIL ${f.rule}  ${f.file}: ${f.msg}`);
    for (const w of result.warns) console.log(`WARN ${w.rule}  ${w.file}: ${w.msg}`);
    console.log(`${result.fails.length} FAIL, ${result.warns.length} WARN`);
  }
  let bad = result.fails.length > 0;
  if (si >= 0) {
    const base = argv[si + 1].replace(/\/?$/, '/');
    const rest = argv.slice(si + 2).filter((a) => a !== '--json');
    for (const f of result.pages) {
      const out = path.join('.sauce', 'sweep', f.replace(/\.html?$/i, '').replace(/[\/]/g, '-'));
      console.log(`\nsweep ${f}`);
      const r = spawnSync(process.execPath, [SWEEP, base + f, '--out', out, ...rest], { stdio: 'inherit' });
      if (r.status) bad = true;
    }
  }
  process.exit(bad ? 1 : 0);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main();
