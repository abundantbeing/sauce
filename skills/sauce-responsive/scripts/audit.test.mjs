import { test } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const SWEEP = path.join(path.dirname(fileURLToPath(import.meta.url)), 'sweep.mjs');
const page = (scrim) => `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Scrim</title>
<style>body{margin:0;background:#fff;color:#111;font:16px system-ui}header{position:fixed;inset:0 0 auto;height:64px;display:flex;align-items:center;gap:24px;padding:0 24px;z-index:5}header::before{content:"";position:absolute;inset:0;background:${scrim};z-index:-1}header a{color:#fff;text-decoration:none}main{padding:96px 24px}section{min-height:120vh}</style></head>
<body><header data-nav><a href="#a">Work</a><a href="#b">Studio</a></header><main><section id="a"><h1>Page</h1></section><section id="b"><p>More.</p></section></main></body></html>`;

function sweep(scrim, html = page(scrim), extra = []) {
  const server = http.createServer((q, r) => { r.setHeader('content-type', 'text/html'); r.end(html); });
  return new Promise((done) => server.listen(0, '127.0.0.1', () => {
    const out = fs.mkdtempSync(path.join(os.tmpdir(), 'sauce-scrim-'));
    const url = `http://127.0.0.1:${server.address().port}/`;
    const child = spawn(process.execPath, [SWEEP, url, '--widths', '1280', '--themes', 'light', '--out', out, ...extra]);
    let text = '';
    child.stdout.on('data', (d) => { text += d; });
    child.stderr.on('data', (d) => { text += d; });
    child.on('close', () => { server.close(); done(text); });
  }));
}

const chrome = !!process.env.CHROME_PATH;

test('a header whose ground is painted by a ::before scrim is read against that scrim', { skip: !chrome && 'set CHROME_PATH to run' }, async () => {
  assert.doesNotMatch(await sweep('#111'), /nav-contrast/);
  assert.match(await sweep('#f4f4f4'), /nav-contrast/);
});

const strip = (cut) => `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Strip</title>
<style>body{margin:0;background:#fff;color:#111;font:16px system-ui}main{padding:96px 24px}section{overflow-x:clip}ul{display:flex;gap:24px;margin:0;padding:0;list-style:none;overflow-x:auto;overflow-y:hidden}li{flex:0 0 488px;font-size:28px;white-space:nowrap}.cut{overflow:hidden;height:${cut}px;font-size:48px;line-height:1}</style></head>
<body><main><section><ul><li>Ethiopia, Hora Lume, washed</li><li>Colombia, La Golondrina</li><li>Brazil, Tres Pombas</li><li>Kenya, Mukami Hill</li></ul></section><div class="cut">Graca</div></main></body></html>`;

test('a card peeking out of a scrolling strip is not clipped ink, but a short box is', { skip: !chrome && 'set CHROME_PATH to run' }, async () => {
  assert.doesNotMatch(await sweep(null, strip(60)), /ink-clipped/);
  assert.match(await sweep(null, strip(30)), /ink-clipped/);
});

const hidden = (sr) => `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Hidden</title>
<style>body{margin:0;font:18px system-ui}main{padding:24px}fieldset{display:flex;gap:8px;border:0;padding:0}${sr}</style></head>
<body><main><h1>Tickets</h1><fieldset><legend class="sr-only"><span>Pick</span> a round</legend><button>4 Jun</button><button>18 Jun</button></fieldset></main></body></html>`;

test('text hidden for screen readers in a 1px box is not clipped ink', { skip: !chrome && 'set CHROME_PATH to run' }, async () => {
  assert.doesNotMatch(await sweep(null, hidden('.sr-only{position:absolute;top:0;left:0;width:1px;height:1px;margin:-1px;padding:0;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap;border:0}')), /ink-clipped/);
  assert.match(await sweep(null, hidden('.sr-only{display:block;height:9px;overflow:hidden}')), /ink-clipped/);
});

const selection = (fixed) => `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Selection</title>
<style>:root{--bg:#a7d0ea;--ink:#0b1d2a;--accent-ink:#7a1020}body{margin:0;background:var(--bg);color:var(--ink);font:18px system-ui}main{padding:24px}.big{font-size:72px;line-height:.88;max-width:6ch;margin:0}
.dark{${fixed ? '--bg:#0b1d2a;--ink:#cfe3b0;--accent-ink:#ffd23f;background:var(--bg);color:var(--ink)' : 'background:#0b1d2a;color:#cfe3b0'};padding:24px}
::selection{background:var(--ink);color:var(--bg)}[data-tight]::selection{background:transparent;color:var(--accent-ink)}</style></head>
<body><main><p class="big"${fixed ? ' data-tight' : ''}>Six seats set hours</p></main><section class="dark"><p>Customers who bring an empty tin back pay less.</p></section></body></html>`;

test('a selection that covers tight lines or vanishes into its section fails, and one that follows the section passes', { skip: !chrome && 'set CHROME_PATH to run' }, async () => {
  const bad = await sweep(null, selection(false));
  assert.match(bad, /selection-overlap/);
  assert.match(bad, /selection-ground/);
  assert.doesNotMatch(await sweep(null, selection(true)), /selection-/);
});

const cover = (top) => `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Cover</title>
<style>body{margin:0;background:#f3c27a;color:#211;font:18px system-ui}.hero{position:relative;height:100svh}h1{position:absolute;top:120px;left:0;right:0;margin:0;text-align:center;font-size:200px;line-height:1}
.tin{position:absolute;left:460px;top:${top}px;width:360px;height:520px;background:#c77d1a;z-index:2}</style></head>
<body><section class="hero"><h1>andorinha</h1><div class="tin" data-hero-subject></div></section></body></html>`;

test('a hero subject standing in front of the name fails, and one below it passes', { skip: !chrome && 'set CHROME_PATH to run' }, async () => {
  assert.match(await sweep(null, cover(180)), /mark-covered/);
  assert.doesNotMatch(await sweep(null, cover(340)), /mark-covered/);
});

const peek = (top, h) => `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Rounds</title>
<style>body{margin:0;background:#fff;color:#111;font:18px system-ui}main{padding:96px 24px}h1{margin:0;font-size:96px}svg{position:absolute;left:24px;top:${top}px;width:600px;height:${h}px}</style></head>
<body><main><h1>Races</h1><svg viewBox="0 0 400 260" role="img" aria-label="Circuit"><rect width="400" height="260" fill="#333"/></svg></main></body></html>`;

test('the next item peeking in at the foot of the first screen is not judged as a hero, but a small hero is', { skip: !chrome && 'set CHROME_PATH to run' }, async () => {
  const report = (text) => fs.readFileSync(text.match(/Report: (\S+)/)[1], 'utf8');
  assert.doesNotMatch(report(await sweep(null, peek(600, 390))), /hero-framing/);
  assert.match(report(await sweep(null, peek(240, 200))), /hero-framing/);
});

const loupe = (px) => `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Loupe</title>
<style>body{margin:0;background:#fff;color:#111;font:16px system-ui}main{padding:96px 24px}canvas{width:400px;height:266px;display:block}</style></head>
<body><main><h1>Contact sheet</h1><figure data-zoom="3"><canvas width="${px}" height="${Math.round(px / 1.5)}" role="img" aria-label="Cabin"></canvas></figure></main></body></html>`;

test('a loupe over a small source fails and one over a large source passes', { skip: !chrome && 'set CHROME_PATH to run' }, async () => {
  assert.match(await sweep(null, loupe(600)), /zoom-res/);
  assert.doesNotMatch(await sweep(null, loupe(1800)), /zoom-res/);
});

const pointed = '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Pointer</title><style>html{overscroll-behavior-y:none}body{margin:0;padding:16px}</style></head><body><main><h1>Pointer</h1></main><script>setTimeout(() => { document.body.dataset.hand = matchMedia("(pointer: fine) and (hover: hover)").matches ? "mouse" : "finger"; }, 600)</script></body></html>';

test('the sweep points at a desktop page with a mouse and waits for --wait-for', { skip: !chrome && 'set CHROME_PATH to run' }, async () => {
  const text = await sweep(null, pointed, ['--wait-for', 'document.body.dataset.hand === "mouse"']);
  assert.doesNotMatch(text, /wait-for/, text);
});

test('a --wait-for that never comes true fails the run', { skip: !chrome && 'set CHROME_PATH to run' }, async () => {
  const text = await sweep(null, pointed, ['--wait-for', 'document.body.dataset.hand === "finger"']);
  assert.match(text, /\[wait-for\]/, text);
});

const rails = (fixedLeft) => `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Rails</title>
<style>body{margin:0;font:18px system-ui}main{padding:24px}.card{position:relative;width:300px;padding:16px}.card .rail{position:absolute;top:8px;bottom:8px;right:8px;width:20px;background:#888}body>.rail{position:fixed;top:0;bottom:0;right:0;width:${fixedLeft}px;background:#444}</style></head>
<body><main><h1>Board</h1><div class="card"><p>A sample card whose words run past its own sample rail on purpose.</p><div class="rail"></div></div></main><div class="rail"></div></body></html>`;

test('a sample rail inside a card is not the page rail, but the fixed page rail is', { skip: !chrome && 'set CHROME_PATH to run' }, async () => {
  assert.doesNotMatch(await sweep(null, rails(10)), /under-rail/);
  assert.match(await sweep(null, rails(1240)), /under-rail/);
});

const narrowed = (scale) => `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Narrowed</title>
<style>body{margin:0;font:16px system-ui}main{padding:24px}.box{width:200px;overflow:hidden;font-size:40px;line-height:1.4}.box span{display:inline-block;white-space:nowrap;transform:scaleX(${scale});transform-origin:left}</style></head>
<body><main><h1>Names</h1><div class="box"><span>BROADSHEET</span></div></main></body></html>`;

test('letters drawn narrower than the canvas measures them, as a width axis does, are read at their drawn width', { skip: !chrome && 'set CHROME_PATH to run' }, async () => {
  assert.doesNotMatch(await sweep(null, narrowed(0.5)), /ink-clipped/);
  assert.match(await sweep(null, narrowed(1)), /ink-clipped/);
});

const stuck = (follows) => `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Stuck</title>
<style>:root{--nav-now:64px}:root[data-nav-hidden]{--nav-now:0px}body{margin:0;background:#fff;color:#111;font:18px system-ui}[data-nav]{position:fixed;inset:0 0 auto;height:64px;background:#111;color:#fff;z-index:5;transition:transform .3s}[data-nav][data-hidden]{transform:translateY(-100%)}
main{padding:96px 16px}.bar{position:sticky;top:${follows ? 'var(--nav-now)' : '64px'};background:#fff;padding:12px 0;border-bottom:2px solid #111}section{min-height:200vh}</style></head>
<body><header data-nav><p>Site</p></header><main><section><div class="bar">00:00 on the clock</div><p>Hours.</p></section></main></body></html>`;

test('a stuck bar that stays under a header that has slid away fails, and one that rises with it passes', { skip: !chrome && 'set CHROME_PATH to run' }, async () => {
  assert.match(await sweep(null, stuck(false), ['--widths', '390']), /sticky-gap/);
  assert.doesNotMatch(await sweep(null, stuck(true), ['--widths', '390']), /sticky-gap/);
});

const heading = (wrap) => `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Heading</title>
<style>body{margin:0;font:18px system-ui}main{padding:24px 16px}h1{font-size:${wrap ? '64px' : '36px'};overflow-wrap:anywhere;margin:0}</style></head>
<body><main><h1>Kaffeerösterei</h1><p>Text.</p></main></body></html>`;

test('a heading that splits a word across lines fails, and one that fits the word passes', { skip: !chrome && 'set CHROME_PATH to run' }, async () => {
  assert.match(await sweep(null, heading(true), ['--widths', '390']), /word-split/);
  assert.doesNotMatch(await sweep(null, heading(false), ['--widths', '390']), /word-split/);
});

const labels = (x) => `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Labels</title>
<style>body{margin:0;font:18px system-ui}canvas{display:block;width:100%;height:200px}main{padding:24px 16px}</style></head>
<body><canvas></canvas><main><h1>Race</h1></main><script>
const cv = document.querySelector('canvas'); cv.width = cv.clientWidth * devicePixelRatio; cv.height = 200 * devicePixelRatio;
const ctx = cv.getContext('2d'); ctx.scale(devicePixelRatio, devicePixelRatio); ctx.font = '600 14px monospace'; ctx.textAlign = 'center';
ctx.fillRect(${x} - 10, 90, 20, 20); ctx.fillStyle = '#fff'; ctx.fillText('35', ${x}, 104);
</script></body></html>`;

test('a label drawn on a canvas past the screen edge fails, and one inside the gutter passes', { skip: !chrome && 'set CHROME_PATH to run' }, async () => {
  assert.match(await sweep(null, labels(4), ['--widths', '390']), /mark-off-screen/);
  assert.doesNotMatch(await sweep(null, labels(40), ['--widths', '390']), /mark-off-screen/);
});

const phoneBar = (kind) => `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Bar</title>
<style>body{margin:0;font:18px system-ui}main{padding:24px 24px}section{min-height:300vh}${kind === 'native' ? '' : 'html{scrollbar-width:none}'}
.rail{position:fixed;top:0;right:0;bottom:0;width:${kind === 'wide' ? 22 : 10}px}.rail span{position:absolute;inset:0 4px;background:#111}</style></head>
<body><main><section><h1>Long page</h1></section></main>${kind === 'native' ? '' : '<div class="rail" aria-hidden="true"><span></span></div>'}</body></html>`;

test('on a phone the system scrollbar or a wide page bar fails, and a slim drawn line passes', { skip: !chrome && 'set CHROME_PATH to run' }, async () => {
  assert.match(await sweep(null, phoneBar('native'), ['--widths', '390']), /phone-scrollbar/);
  assert.match(await sweep(null, phoneBar('wide'), ['--widths', '390']), /phone-scrollbar/);
  assert.doesNotMatch(await sweep(null, phoneBar('slim'), ['--widths', '390']), /phone-scrollbar/);
});

const phoneNav = (extra) => `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Bar</title>
<style>html{scrollbar-width:none}body{margin:0;font:18px system-ui;background:#fff;color:#111}header{position:fixed;inset:0 0 auto;height:64px;display:flex;align-items:center;gap:12px;padding:0 16px;background:#fff}
header>a:first-child{margin-right:auto}header button{min-height:44px;font:inherit}.tag{height:72px;align-self:start;margin-top:-4px}main{padding:96px 16px}</style></head>
<body><header data-nav><a href="#top">Mark</a>${extra}<button type="button" data-nav-open aria-expanded="false">Menu</button></header><main><h1>Page</h1></main></body></html>`;

test('a phone bar holds the mark and the menu, with room for one small action at most', { skip: !chrome && 'set CHROME_PATH to run' }, async () => {
  assert.doesNotMatch(await sweep(null, phoneNav(''), ['--widths', '390']), /phone-bar/);
  assert.doesNotMatch(await sweep(null, phoneNav('<a href="#bag">Bag</a>'), ['--widths', '390']), /phone-bar/);
  assert.match(await sweep(null, phoneNav('<button type="button" class="tag">Timor €13,50 Add</button>'), ['--widths', '390']), /phone-bar/);
  assert.match(await sweep(null, phoneNav('<a href="#a">Work</a><a href="#b">Shop</a>'), ['--widths', '390']), /phone-bar/);
});

const drift = (clip) => `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Drift</title>
<style>html{scrollbar-width:none}body{margin:0;font:18px system-ui}section{min-height:120vh;padding:24px 16px;${clip ? 'overflow-x:clip;' : ''}}.card{width:200px;height:120px;background:#123}</style></head>
<body><main><section><h1>Top</h1></section><section><div class="card"></div></section><section><p>End.</p></section></main>
<script>const c=document.querySelector('.card');addEventListener('scroll',()=>{c.style.transform='translateX('+Math.min(400,scrollY/3)+'px)';},{passive:true});</script></body></html>`;

test('a piece that moves on scroll and drags the page wider fails, and a clipped section passes', { skip: !chrome && 'set CHROME_PATH to run' }, async () => {
  assert.match(await sweep(null, drift(false), ['--widths', '390']), /scroll-wide/);
  assert.doesNotMatch(await sweep(null, drift(true), ['--widths', '390']), /scroll-wide/);
});

const pour = ({ early, away }) => `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Pour</title>
<style>html{scrollbar-width:none}body{margin:0;font:18px system-ui}section{min-height:150vh;padding:24px 16px;overflow-x:clip}.tin{position:relative;width:200px;height:300px;margin:60vh auto 0;background:#36c}
.lid{position:absolute;left:30px;top:40px;width:140px;height:30px;background:#123}.mouth{position:absolute;left:40px;top:70px;width:120px;height:4px}.b{position:absolute;left:0;top:0;width:12px;height:12px;border-radius:50%;background:#421;opacity:0}</style></head>
<body><main><section><h1>Refills</h1><div class="tin" data-pour><div class="mouth" data-pour-mouth></div>${'<div class="b" data-pour-item></div>'.repeat(6)}<div class="lid" data-pour-lid></div></div></section><section><p>End.</p></section></main>
<script>
const tin=document.querySelector('.tin'),lid=document.querySelector('.lid'),bs=[...document.querySelectorAll('.b')],c=v=>Math.max(0,Math.min(1,v));
function f(){const r=tin.getBoundingClientRect(),H=innerHeight;
const p=${early ? 'c((H-r.top)/H)' : 'c((H-8-r.bottom)/Math.max(160,H-r.height-16))'};
const lift=c(p/0.2)*(1-c((p-0.8)/0.15));
lid.style.transform=${away ? "'translate('+lift*110+'px,'+(-lift*130)+'px)'" : "'translate(0,'+(-lift*70)+'px)'"};
const pour=c((p-0.25)/0.45);bs.forEach((b,k)=>{const t=c((pour-k*0.08)/0.5);b.style.transform='translate('+(60+k*3)+'px,'+(-110+t*t*190)+'px)';b.style.opacity=t>0&&t<1?1:0;});}
addEventListener('scroll',f,{passive:true});f();
</script></body></html>`;

test('a pour must wait for the whole container, fall into the open mouth and never cross the lid', { skip: !chrome && 'set CHROME_PATH to run' }, async () => {
  const good = await sweep(null, pour({ early: false, away: true }), ['--widths', '390']);
  assert.doesNotMatch(good, /pour/);
  assert.match(await sweep(null, pour({ early: true, away: true }), ['--widths', '390']), /pour/);
  assert.match(await sweep(null, pour({ early: false, away: false }), ['--widths', '390']), /pour/);
});

const rail = (right) => `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Rail</title>
<style>html{scrollbar-width:none}body{margin:0;font:18px system-ui}main{padding:96px 16px}section{min-height:300vh}
.rail{position:fixed;top:0;right:0;bottom:0;width:10px}.rail-track{position:absolute;inset:0}.rail-track::before{content:"";position:absolute;top:0;bottom:0;right:${right}px;width:2px;background:#888}
.rail-thumb{position:absolute;top:40px;right:0;width:10px;height:24px}.rail-thumb::before{content:"";position:absolute;top:5px;left:2px;width:6px;height:14px;border-radius:3px;background:#111}</style></head>
<body><main><section><h1>Long page</h1></section></main><div class="rail" aria-hidden="true"><div class="rail-track"></div><div class="rail-thumb"></div></div></body></html>`;

test('a scroll thumb drawn off the line it rides on fails', { skip: !chrome && 'set CHROME_PATH to run' }, async () => {
  assert.doesNotMatch(await sweep(null, rail(4), ['--widths', '390']), /thumb-centre/);
  assert.match(await sweep(null, rail(10), ['--widths', '390']), /thumb-centre/);
});

const hero = (css, attr = '') => `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Hero</title>
<style>html{scrollbar-width:none}body{margin:0;font:18px system-ui}.hero{display:flex;flex-direction:column;gap:16px;padding:24px 16px;${css}}.hero h1{margin:0;font-size:40px}.hero a{display:inline-block;padding:12px 16px;background:#123;color:#fff}.next{min-height:100vh;padding:24px 16px}</style></head>
<body><main><section class="hero"${attr}><h1>Holdline</h1><p>Answers the phone for vet clinics.</p><a href="#start">Start a free month</a><div class="object"></div></section><section class="next"><h2>What it does</h2></section></main></body></html>`;

test('a hero that stops halfway down the first screen fails, and one that fills it passes', { skip: !chrome && 'set CHROME_PATH to run' }, async () => {
  assert.match(await sweep(null, hero('min-height:50svh')), /hero-height/);
  assert.doesNotMatch(await sweep(null, hero('min-height:100svh;box-sizing:border-box')), /hero-height/);
  assert.doesNotMatch(await sweep(null, hero('min-height:50svh', ' data-hero-short')), /hero-height/, 'a short intro on purpose says so');
});

test('on a phone the whole hero fits the screen it lands on', { skip: !chrome && 'set CHROME_PATH to run' }, async () => {
  assert.doesNotMatch(await sweep(null, hero('min-height:100svh;box-sizing:border-box'), ['--widths', '390']), /hero-height/);
  assert.match(await sweep(null, hero('min-height:100svh;box-sizing:border-box}.object{height:900px;background:#ddd'), ['--widths', '390']), /hero-height/);
});

function serve(routes) {
  const server = http.createServer((q, r) => {
    const body = routes[q.url];
    if (body == null) { r.statusCode = 404; r.end(); return; }
    r.setHeader('content-type', 'text/html'); r.end(body);
  });
  return new Promise((done) => server.listen(0, '127.0.0.1', () => {
    const out = fs.mkdtempSync(path.join(os.tmpdir(), 'sauce-blockers-'));
    const child = spawn(process.execPath, [SWEEP, `http://127.0.0.1:${server.address().port}/`, '--widths', '1280', '--themes', 'light', '--out', out]);
    let text = '';
    child.stdout.on('data', (d) => { text += d; });
    child.stderr.on('data', (d) => { text += d; });
    child.on('close', () => { server.close(); done(text + fs.readFileSync(path.join(out, 'report.md'), 'utf8')); });
  }));
}

const plain = (extra) => `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Plain</title><link rel="icon" href="data:,">
<style>body{margin:0;background:#fff;color:#111;font:16px system-ui}main{padding:96px 24px}</style></head><body><main><h1>Plain</h1><p>Words.</p>${extra}</main></body></html>`;

test('a script that throws and a file that is missing are reported as render blockers', { skip: !chrome && 'set CHROME_PATH to run' }, async () => {
  const bad = await serve({ '/': plain('<img src="/gone.webp" width="40" height="40" alt=""><script>console.error("kit failed"); undefinedHero.start();</script>') });
  assert.match(bad, /page-error/);
  assert.match(bad, /request-failed.*gone\.webp/);
  assert.match(bad, /console-error/);
  const good = await serve({ '/': plain('') });
  assert.doesNotMatch(good, /page-error|request-failed|console-error/);
});

test('text set in a face that never loads is reported as a font fallback', { skip: !chrome && 'set CHROME_PATH to run' }, async () => {
  const face = '<style>@font-face{font-family:"Hull Display";src:url(/hull.woff2) format("woff2")}h1{font-family:"Hull Display",Georgia,serif}</style>';
  const text = await serve({ '/': plain('').replace('</head>', `${face}</head>`) });
  assert.match(text, /font-fallback/);
  assert.match(text, /request-failed.*hull\.woff2/);
});

const folded = (button) => `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Folded</title><link rel="icon" href="data:,">
<style>html{scrollbar-width:none}body{margin:0;font:18px system-ui;background:#fff;color:#111}header{display:flex;gap:24px;align-items:center;min-height:64px;padding:0 16px}header a,header button{min-height:44px;display:inline-flex;align-items:center;font:inherit}header button{display:none;margin-left:auto}
@media (max-width:700px){header nav{display:none}header nav.open{display:block;position:absolute;inset:64px 0 auto;background:#fff}header button{display:inline-flex}}main{padding:24px 16px}</style></head>
<body><header><a href="#top">Mark</a><nav><a href="#shell">The shell</a> <a href="#notes">Cut notes</a></nav>${button}</header><main><h1>Case</h1></main>
<script>document.querySelector('header button')?.addEventListener('click', () => document.querySelector('header nav').classList.toggle('open'));</script></body></html>`;

test('header links that fold away on a phone with no menu button fail, and a button that opens them passes', { skip: !chrome && 'set CHROME_PATH to run' }, async () => {
  assert.match(await sweep(null, folded(''), ['--widths', '1440,390']), /nav-lost/);
  assert.match(await sweep(null, folded(''), ['--widths', '390']), /nav-lost/, 'a phone run alone sees the folded links too');
  assert.doesNotMatch(await sweep(null, folded('<button type="button">Menu</button>'), ['--widths', '1440,390']), /nav-lost/);
});

const ticket = '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Ticket</title><link rel="icon" href="data:,"><style>html{scrollbar-width:none;overscroll-behavior-y:none}body{margin:0;font:1rem/1.5 system-ui;background:#fff;color:#111}main{padding:24px 16px}.ticket{border:2px solid;width:200px;padding:8px}.ticket p{margin:0;white-space:nowrap}@media (min-width:744px) and (max-width:818px){.ticket{width:90px}}.price{width:230px;font:1rem/1.5 Courier New,monospace}</style></head><body><main><h1>Ferry</h1><div class="ticket"><p>Rua da Prata 118</p></div><p class="price">One ticket is € 13,50</p></main></body></html>';

test('the quick pass closes in on a break between two breakpoints and tells it as one range with a fix', { skip: !chrome && 'set CHROME_PATH to run' }, async () => {
  const text = await sweep(null, ticket, ['--quick', '--wait', '100']);
  const broken = text.match(/text-spill {2}from (\d+) to (\d+): "Rua da Prata 118"/);
  assert.ok(broken, text);
  assert.ok(Math.abs(broken[1] - 744) <= 4 && Math.abs(broken[2] - 818) <= 4, broken[0]);
  assert.match(text, /Fix: `div\.ticket > p \{/);
});

test('a price that holds at the usual text size and breaks when the visitor asks for larger text fails', { skip: !chrome && 'set CHROME_PATH to run' }, async () => {
  const text = await sweep(null, ticket, ['--quick', '--wait', '100']);
  assert.match(text, /larger browser text: [1-9]/);
  assert.match(text, /breaks-apart {2}with the browser's text at 2[04]px/);
});

const overPicture = (veil) => `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Lamp</title><link rel="icon" href="data:,">
<style>html{scrollbar-width:none}body{margin:0;font:18px system-ui;background:#fff;color:#111}.hero{height:100svh;background:linear-gradient(90deg,#14181f 0 30%,#ece2cd 30%);position:relative}.hero::after{content:"";position:absolute;inset:0;background:rgba(0,0,0,${veil})}h1{position:absolute;z-index:1;left:20%;top:30%;margin:0;color:#fff;font-size:120px;white-space:nowrap}</style></head><body><section class="hero"><h1>Cove 38</h1></section></body></html>`;

test('words over a picture are read against the pixels behind them, and a veil dark enough passes', { skip: !chrome && 'set CHROME_PATH to run' }, async () => {
  const report = (text) => fs.readFileSync(text.match(/Report: (\S+)/)[1], 'utf8');
  const bare = report(await sweep(null, overPicture(0)));
  assert.match(bare, /picture-contrast.*\d+% of the letters of "Cove 38" fall under 3 to 1/);
  assert.doesNotMatch(report(await sweep(null, overPicture(0.6))), /picture-contrast/);
});

const besidePanel = (column) => `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Desk</title><link rel="icon" href="data:,">
<style>html{scrollbar-width:none;overscroll-behavior-y:none}body{margin:0;font:18px system-ui;background:#fff;color:#111}main{display:grid;grid-template-columns:minmax(0,1fr) ${column}px;padding:0 48px}.when{text-align:right;margin:24px 0 0;white-space:nowrap}aside{position:relative;height:90vh;margin-right:-48px;margin-left:calc(${column}px + 48px - 480px);background:#fdf3ea}</style></head>
<body><main><div><h1>Six repairs</h1><p class="when">Tuesday 22 December, 12:04</p></div><aside><h2>Water</h2></aside></main></body></html>`;

test('a panel pulled over its column hides the end of the words beside it, and a column sized to it does not', { skip: !chrome && 'set CHROME_PATH to run' }, async () => {
  assert.match(await sweep(null, besidePanel(400)), /half-hidden/);
  assert.doesNotMatch(await sweep(null, besidePanel(432)), /half-hidden/);
});
