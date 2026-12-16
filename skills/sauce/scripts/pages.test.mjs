import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { checkPages, FLAT_MENU } from './pages.mjs';

const nav = (current, extra = '') => `<header data-nav><a class="wordmark" href="/index.html">Nachtronde</a><nav>
<a href="/races.html"${current === 'races' ? ' aria-current="page"' : ''}>Races</a>
<a href="/riders.html"${current === 'riders' ? ' aria-current="page"' : ''}>Riders</a>${extra}</nav></header>`;

const page = (title, body, current) => `<!doctype html><html><head><title>${title}</title><style>header{view-transition-name:head}</style></head>
<body>${nav(current)}<main><h1>${title}</h1>${body}</main><footer>Rotterdam</footer></body></html>`;

function site(files) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'sauce-pages-'));
  for (const [f, html] of Object.entries(files)) {
    fs.mkdirSync(path.dirname(path.join(root, f)), { recursive: true });
    fs.writeFileSync(path.join(root, f), html);
  }
  return root;
}

const good = () => ({
  'index.html': page('Nachtronde', '<p><a href="races.html#sat">Saturday</a></p>'),
  'races.html': page('Races', '<p id="sat">Saturday</p>', 'races'),
  'riders.html': page('Riders', '<p><a href="index.html">Home</a></p>', 'riders'),
});

test('a site whose pages hang together passes', () => {
  const r = checkPages(site(good()));
  assert.deepEqual(r.fails, []);
  assert.equal(r.pages.length, 3);
});

test('a broken link and a missing anchor fail', () => {
  const s = good();
  s['index.html'] = page('Nachtronde', '<a href="tickets.html">Tickets</a><a href="races.html#sun">Sunday</a>');
  const rules = checkPages(site(s)).fails.map((f) => f.rule);
  assert.ok(rules.includes('page-link'));
  assert.ok(rules.includes('page-anchor'));
});

test('a shared title, a second h1 and a missing footer fail', () => {
  const s = good();
  s['riders.html'] = page('Races', '<h1>Again</h1>', 'riders').replace('<footer>Rotterdam</footer>', '');
  const rules = checkPages(site(s)).fails.map((f) => f.rule);
  assert.ok(rules.includes('page-title'));
  assert.ok(rules.includes('page-h1'));
  assert.ok(rules.includes('page-footer'));
});

test('a header that differs between pages, or does not mark the page you are on, fails', () => {
  const s = good();
  s['races.html'] = page('Races', '<p id="sat">Saturday</p>');
  s['riders.html'] = s['riders.html'].replace(nav('riders'), nav('riders', '<a href="/press.html">Press</a>'));
  s['press.html'] = page('Press', '');
  const fails = checkPages(site(s)).fails;
  assert.ok(fails.some((f) => f.rule === 'page-current' && f.file === 'races.html'));
  assert.ok(fails.some((f) => f.rule === 'page-nav' && f.file === 'riders.html'));
});

test('a page no link reaches is an orphan', () => {
  const s = good();
  s['archive/2019.html'] = page('2019', '');
  assert.ok(checkPages(site(s)).fails.some((f) => f.rule === 'page-orphan' && f.file === 'archive/2019.html'));
});

test('a long menu in one run warns, and the same menu under heads does not', () => {
  const many = Array.from({ length: FLAT_MENU + 4 }, (_, i) => `<a href="/p${i}.html">Page ${i}</a>`).join('');
  const s = good();
  s['index.html'] = page('Nachtronde', `<div data-sheet="side"><div data-nav-panel>${many}</div></div>`);
  for (let i = 0; i < FLAT_MENU + 4; i++) s[`p${i}.html`] = page(`Page ${i}`, '');
  assert.ok(checkPages(site(s)).warns.some((w) => w.rule === 'menu-flat'));
  s['index.html'] = page('Nachtronde', `<div data-sheet="side"><div data-nav-panel><section data-nav-group><h3>Races</h3>${many}</section></div></div>`);
  assert.ok(!checkPages(site(s)).warns.some((w) => w.rule === 'menu-flat'));
});

test('a partial with no html, body or title, like brand-head.html, is not read as a page', () => {
  const root = site({ ...good(), 'brand/brand-head.html': '<link rel="icon" href="brand/favicon.ico">\n<meta property="og:title" content="Nachtronde">' });
  const r = checkPages(root);
  assert.equal(r.pages.length, 3);
  assert.deepEqual(r.fails, []);
});

test('a view transition set in a linked stylesheet counts, and none anywhere warns', () => {
  const bare = (t, c) => page(t, '<p><a href="index.html">Home</a></p>', c).replace('<style>header{view-transition-name:head}</style>', '<link rel="stylesheet" href="style.css">');
  const files = { 'index.html': bare('Nachtronde').replace('<p><a href="index.html">Home</a></p>', '<p><a href="races.html">Races</a> <a href="riders.html">Riders</a></p>'), 'races.html': bare('Races', 'races'), 'riders.html': bare('Riders', 'riders') };
  assert.ok(!checkPages(site({ ...files, 'style.css': '@view-transition { navigation: auto; }' })).warns.some((w) => w.rule === 'page-transition'));
  assert.ok(checkPages(site({ ...files, 'style.css': 'body { margin: 0 }' })).warns.some((w) => w.rule === 'page-transition'));
});
