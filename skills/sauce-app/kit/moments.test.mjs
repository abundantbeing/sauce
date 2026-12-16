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

const page = `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Moments</title><link rel="stylesheet" href="moments.css"></head>
<body><figure class="sm" data-moment="test" data-hold-end="400">
<span class="sm-call__time">1:00</span>
<p id="a" data-step="1" data-hold="600">One</p>
<p id="b" data-step="2" data-hold="600">Two</p>
<span id="s" class="sm-switch" data-on data-flip-at="2"></span>
<p id="c" data-step="3" data-hold="600"><span id="t" data-type>typed words</span></p>
</figure><pre id="out"></pre>
<script type="module">
import { initMoments } from './moments.js';
const { moments } = initMoments();
const m = moments[0];
const root = document.querySelector('.sm');
const snap = () => ({
  a: document.getElementById('a').classList.contains('is-waiting'),
  b: document.getElementById('b').classList.contains('is-waiting'),
  c: document.getElementById('c').classList.contains('is-waiting'),
  on: document.getElementById('s').hasAttribute('data-on'),
  typed: document.getElementById('t').textContent,
  time: root.querySelector('.sm-call__time').textContent,
});
const shots = {};
m.play();
setTimeout(() => { shots.early = snap(); }, 60);
setTimeout(() => { shots.first = snap(); }, 500);
setTimeout(() => { shots.end = snap(); document.getElementById('out').textContent = 'MO' + 'MENTS=' + JSON.stringify(shots); }, 6000);
<\/script></body></html>`;

function run(extra = []) {
  const server = http.createServer((q, r) => {
    const name = q.url === '/' ? null : path.basename(q.url);
    if (!name) { r.setHeader('content-type', 'text/html'); return r.end(page); }
    if (!fs.existsSync(path.join(KIT, name))) { r.statusCode = 404; return r.end(); }
    r.setHeader('content-type', name.endsWith('.css') ? 'text/css' : 'text/javascript');
    r.end(fs.readFileSync(path.join(KIT, name)));
  });
  return new Promise((done) => server.listen(0, '127.0.0.1', () => {
    const args = chromeFlags(['--headless', '--window-size=1280,800', '--virtual-time-budget=9000', ...extra, '--dump-dom', `http://127.0.0.1:${server.address().port}/`]);
    const child = spawn(chrome, args);
    let text = '';
    child.stdout.on('data', (d) => { text += d; });
    child.on('close', () => { server.close(); done(JSON.parse((text.match(/MOMENTS=([^<]*)/) || [, '{}'])[1].replace(/&quot;/g, '"'))); });
  }));
}

test('a moment plays its steps in order, flips and types on cue, and rests on the finished picture', { skip: !chrome && 'set CHROME_PATH to run' }, async () => {
  const { early, first, end } = await run();
  assert.deepEqual([early.a, early.b, early.c], [true, true, true], 'every step waits at the start');
  assert.equal(early.on, false, 'a switch starts off');
  assert.equal(early.typed, '', 'typed text starts empty');
  assert.equal(early.time, '0:00', 'the call time starts at zero');
  assert.deepEqual([first.a, first.b, first.c], [false, true, true], 'the first step shows before the others');
  assert.deepEqual([end.a, end.b, end.c], [false, false, false], 'every step shows at the end');
  assert.equal(end.on, true, 'the switch is on at the end');
  assert.equal(end.typed, 'typed words', 'the typed text is whole at the end');
  assert.equal(end.time, '1:00', 'the call time ends on its real length');
});

test('under reduced motion a moment never hides or moves anything', { skip: !chrome && 'set CHROME_PATH to run' }, async () => {
  const { early, end } = await run(['--force-prefers-reduced-motion']);
  for (const shot of [early, end]) {
    assert.deepEqual([shot.a, shot.b, shot.c], [false, false, false]);
    assert.equal(shot.on, true);
    assert.equal(shot.typed, 'typed words');
    assert.equal(shot.time, '1:00');
  }
});

const measure = `<script type="module">
setTimeout(() => {
  const box = (el) => el.getBoundingClientRect();
  const meets = (a, b) => a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;
  const out = { escapes: [], covers: [] };
  for (const stage of document.querySelectorAll('.sm-stage')) {
    const s = box(stage);
    for (const m of stage.querySelectorAll(':scope > .sm')) if (box(m).top < s.top - 1) out.escapes.push(m.dataset.moment);
  }
  for (const pause of document.querySelectorAll('.sm-pause')) {
    const p = box(pause), root = pause.closest('.sm');
    for (const el of root.querySelectorAll('*')) {
      if (el === pause || pause.contains(el) || el.contains(pause)) continue;
      const own = [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim());
      if (own && el.checkVisibility() && meets(p, box(el))) out.covers.push(el.textContent.trim().slice(0, 40));
    }
  }
  document.body.insertAdjacentHTML('beforeend', '<pre>MO' + 'MENTS=' + JSON.stringify(out) + '</pre>');
}, 2500);
<\/script>`;

function demo(width) {
  const skills = path.join(KIT, '..', '..');
  const server = http.createServer((q, r) => {
    const file = path.join(skills, decodeURIComponent(q.url.split('?')[0]));
    if (!file.startsWith(skills) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { r.statusCode = 404; return r.end(); }
    const type = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.woff2': 'font/woff2' }[path.extname(file)] || 'application/octet-stream';
    r.setHeader('content-type', type);
    r.end(type === 'text/html' ? fs.readFileSync(file, 'utf8').replace('</body>', `${measure}</body>`) : fs.readFileSync(file));
  });
  return new Promise((done) => server.listen(0, '127.0.0.1', () => {
    const args = chromeFlags(['--headless', `--window-size=${width},844`, '--virtual-time-budget=6000', '--dump-dom', `http://127.0.0.1:${server.address().port}/sauce-app/examples/moments.html`]);
    const child = spawn(chrome, args);
    let text = '';
    child.stdout.on('data', (d) => { text += d; });
    child.on('close', () => { server.close(); done(JSON.parse((text.match(/MOMENTS=([^<]*)/) || [, '{}'])[1].replace(/&quot;/g, '"'))); });
  }));
}

for (const width of [390, 768, 1280]) {
  test(`at ${width}px every moment stays inside its stage and no pause button covers its words`, { skip: !chrome && 'set CHROME_PATH to run' }, async () => {
    const { escapes, covers } = await demo(width);
    assert.deepEqual(escapes, [], 'a moment rises out of the top of its stage');
    assert.deepEqual(covers, [], 'a pause button sits over words');
  });
}

test('a moment starts when it suits it: a looping one as soon as it shows, a one-off once it is wholly in view', async () => {
  const { startOf, ready } = await import('./moments.js');
  const root = (attrs) => ({ dataset: attrs, hasAttribute: (name) => name === 'data-loop' && 'loop' in attrs });
  assert.equal(startOf(root({ loop: '' })), 'enter');
  assert.equal(startOf(root({})), 'view');
  assert.equal(startOf(root({ start: 'enter' })), 'enter');
  assert.equal(startOf(root({ loop: '', start: 'view' })), 'view');
  assert.equal(startOf(root({ start: 'nonsense' })), 'view');
  const seen = (ratio, shown, screen = 800) => ({ isIntersecting: ratio > 0, intersectionRatio: ratio, intersectionRect: { height: shown }, rootBounds: { height: screen } });
  assert.equal(ready('enter', seen(0.1, 40)), true, 'a card that loops plays as soon as part of it shows');
  assert.equal(ready('view', seen(0.35, 140)), false, 'a one-off waits while a third of it is off screen');
  assert.equal(ready('view', seen(1, 400)), true);
  assert.equal(ready('view', seen(0.7, 720)), true, 'a moment taller than the screen starts once it fills the screen');
  assert.equal(ready('enter', seen(0, 0)), false);
});

test('the pause shows on hover wherever it sits, in the window bar as well as on the moment', () => {
  const css = fs.readFileSync(path.join(KIT, 'moments.css'), 'utf8');
  const rule = css.split('\n').find((l) => /\{\s*opacity:\s*1;\s*\}/.test(l) && l.includes('.sm-pause'));
  assert.ok(rule, 'a rule that shows the pause');
  assert.match(rule, /\.sm:hover > \.sm-pause\b/);
  assert.match(rule, /\.sm:hover > \.sm-window__bar > \.sm-pause\b/);
});
