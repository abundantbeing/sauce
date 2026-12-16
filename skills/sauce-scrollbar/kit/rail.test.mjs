import { test } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const KIT = path.dirname(fileURLToPath(import.meta.url));
const chrome = process.env.CHROME_PATH;

function chromeFlags(extra = []) {
  const contained = fs.existsSync('/.dockerenv') || fs.existsSync('/run/.containerenv') || os.userInfo().uid === 0 || Boolean(process.env.CI);
  const sandbox = contained || process.env.SAUCE_NO_SANDBOX ? ['--no-sandbox'] : [];
  return [...sandbox, ...(process.env.SAUCE_CHROME_ARGS ?? '').split(/\s+/).filter(Boolean), ...extra];
}

const page = `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Rail</title><link rel="stylesheet" href="scrollbar.css">
<style>body{margin:0}section{min-height:200vh}#a{--bg:#89C4E3;--ink:#10202A;background:var(--bg)}#b{--bg:#120807;--ink:#F4E9E1;background:var(--bg)}</style></head>
<body><main><section id="a" data-rail-label="One"><h1>One</h1></section><section id="b" data-rail-label="Two"><h2>Two</h2></section></main>
<pre id="out"></pre>
<script type="module">
import { initRail } from './rail.js';
const rail = initRail();
const out = [];
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
await wait(200);
dispatchEvent(new Event('scroll'));
out.push(rail.el.style.getPropertyValue('--bg'));
document.getElementById('a').style.setProperty('--bg', '#E39DB7');
dispatchEvent(new Event('scroll'));
out.push(rail.el.style.getPropertyValue('--bg'));
document.getElementById('a').style.setProperty('--bg', '#B8C687');
rail.tint();
out.push(rail.el.style.getPropertyValue('--bg'));
document.getElementById('out').textContent = 'RA' + 'IL=' + out.join(',');
<\/script></body></html>`;

function run(html = page, size = '1280,800') {
  const server = http.createServer((q, r) => {
    const name = q.url === '/' ? null : path.basename(q.url);
    if (!name) { r.setHeader('content-type', 'text/html'); return r.end(html); }
    if (!fs.existsSync(path.join(KIT, name))) { r.statusCode = 404; return r.end(); }
    r.setHeader('content-type', name.endsWith('.css') ? 'text/css' : 'text/javascript');
    r.end(fs.readFileSync(path.join(KIT, name)));
  });
  return new Promise((done) => server.listen(0, '127.0.0.1', () => {
    const args = chromeFlags(['--headless', `--window-size=${size}`, '--virtual-time-budget=4000', '--dump-dom', `http://127.0.0.1:${server.address().port}/`]);
    const child = spawn(chrome, args);
    let text = '';
    child.stdout.on('data', (d) => { text += d; });
    child.on('close', () => { server.close(); done(text); });
  }));
}

test('the rail re-tints when the section beside it repaints in place, on scroll or when asked', { skip: !chrome && 'set CHROME_PATH to run' }, async () => {
  const dom = await run();
  const [first, onScroll, asked] = (dom.match(/RAIL=([^<]*)/) || [, ''])[1].split(',');
  assert.equal(first, '#89C4E3', dom.slice(-400));
  assert.equal(onScroll, '#E39DB7');
  assert.equal(asked, '#B8C687');
});

const hiddenHeader = `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Rail</title><link rel="stylesheet" href="scrollbar.css">
<style>body{margin:0}section{min-height:200vh}header{position:fixed;top:0;left:0;right:0;height:64px;transform:translateY(-100%)}</style></head>
<body><header data-nav><a href="/">Home</a></header><main><section data-rail-label="One"><h1>One</h1></section></main>
<pre id="out"></pre>
<script type="module">
import { initRail } from './rail.js';
const rail = initRail();
await new Promise((r) => setTimeout(r, 200));
document.getElementById('out').textContent = 'FLO' + 'OR=' + rail.el.style.getPropertyValue('--tag-floor');
<\/script></body></html>`;

test('the rail keeps its tag below the header row while the header is hidden', { skip: !chrome && 'set CHROME_PATH to run' }, async () => {
  const dom = await run(hiddenHeader);
  assert.equal((dom.match(/FLOOR=([^<]*)/) || [, ''])[1], '72px', dom.slice(-400));
});

const phonePage = (opts) => `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Rail</title>
<link rel="stylesheet" href="scrollbar.css"><link rel="stylesheet" href="skins.css">
<style>body{margin:0;--ink:#10202A;--accent:#C8102E}section{min-height:300vh}</style></head>
<body><main><section data-rail-label="One"><h1>One</h1></section><section data-rail-label="Two"><h2>Two</h2></section></main>
<pre id="out"></pre>
<script type="module">
import { initRail } from './rail.js';
const rail = initRail(${opts});
await new Promise((r) => setTimeout(r, 200));
const q = (s) => rail.el.querySelector(s);
const shown = (s) => { const n = q(s); return n ? getComputedStyle(n).display !== 'none' : false; };
const box = (s) => q(s).getBoundingClientRect();
const out = { w: rail.el.offsetWidth, track: shown('.rail-track'), end: shown('.rail-end'), line: shown('.rail-line'), head: shown('.rail-head'),
  marker: shown('.rail-marker'), thumb: rail.el.querySelector('.rail-thumb').offsetHeight, fits: q('.rail-marker svg') ? box('.rail-marker svg').width <= rail.el.offsetWidth + 0.5 : true };
document.getElementById('out').textContent = 'PH' + 'ONE=' + JSON.stringify(out);
<\/script></body></html>`;
const phone = async (opts) => JSON.parse(((await run(phonePage(opts), '390,844')).match(/PHONE=(\{[^<]*\})/) || [, '{}'])[1].replace(/&quot;/g, '"'));

test('on a phone a desktop skin gives way to a slim line with a head, not the skin shrunk', { skip: !chrome && 'set CHROME_PATH to run' }, async () => {
  const r = await phone("{ skin: 'darkroom' }");
  assert.ok(r.w <= 16, `rail is ${r.w}px wide`);
  assert.equal(r.track, false);
  assert.equal(r.end, false);
  assert.equal(r.line, true);
  assert.equal(r.head, true);
  assert.ok(r.thumb <= 32, `thumb is ${r.thumb}px tall`);
});

test('on a phone a site marker rides the line, scaled into the slim rail', { skip: !chrome && 'set CHROME_PATH to run' }, async () => {
  const r = await phone(`{ skin: 'darkroom', marker: '<svg viewBox="0 0 20 28"><rect width="20" height="28"/></svg>' }`);
  assert.equal(r.marker, true);
  assert.equal(r.head, false);
  assert.equal(r.fits, true);
});

test('a style can keep its own head on the phone line instead of the marker', { skip: !chrome && 'set CHROME_PATH to run' }, async () => {
  const r = await phone(`{ skin: 'darkroom', phone: 'line', marker: '<svg viewBox="0 0 20 28"><rect width="20" height="28"/></svg>' }`);
  assert.equal(r.marker, false);
  assert.equal(r.head, true);
});
