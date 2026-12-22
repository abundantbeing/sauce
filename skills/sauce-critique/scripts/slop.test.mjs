import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, writeFileSync, mkdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { settle, blocks } from './source.mjs';

const SCRIPT = join(dirname(fileURLToPath(import.meta.url)), 'slop.mjs');
const ROOM = mkdtempSync(join(tmpdir(), 'slop-'));
after(() => rmSync(ROOM, { recursive: true, force: true }));
const EM = '\u2014';
const EN = '\u2013';

function scan(files, args = []) {
  const dir = mkdtempSync(join(ROOM, 'site-'));
  for (const [name, body] of Object.entries(files)) {
    const p = join(dir, name);
    mkdirSync(dirname(p), { recursive: true });
    writeFileSync(p, body);
  }
  const run = spawnSync(process.execPath, [SCRIPT, dir, '--json', ...args], { encoding: 'utf8' });
  const data = JSON.parse(run.stdout);
  return { ...data, status: run.status, ids: data.findings.map((f) => `${f.level} ${f.id}`) };
}

const has = (r, id) => r.findings.some((f) => f.id === id);

test('em dash, typed or as an entity, is a FAIL; en dash is a WARN', () => {
  const r = scan({ 'a.html': `<p>one ${EM} two</p><p>&mdash; and &#8212;</p><p>3 ${EN} 5</p>` });
  assert.ok(has(r, 'em-dash'));
  assert.equal(r.findings.filter((f) => f.id === 'em-dash').length, 3);
  assert.equal(r.findings.find((f) => f.id === 'en-dash').level, 'WARN');
  assert.equal(r.status, 1);
});

test('emoji is a FAIL; the copyright and registered marks are text', () => {
  const r = scan({ 'a.html': `<p>Hi \u{1F600}</p><footer>\u00A9 2026 Studio \u00AE</footer>` });
  assert.equal(r.findings.filter((f) => f.id === 'emoji').length, 1);
});

test('eyebrow labels and decorative numbering are FAILs', () => {
  const r = scan({ 'a.html': '<p class="eyebrow">Label</p><span>01</span><span>Step 2</span>' });
  assert.ok(has(r, 'eyebrow'));
  assert.equal(r.findings.filter((f) => f.id === 'numbering').length, 2);
});

test('hard offset shadows fail, including calc offsets; rings and soft shadows do not', () => {
  const hard = scan({ 'a.css': '.a{box-shadow:4px 4px 0 #000}\n.b{box-shadow:0 3px 0 var(--ink)}\n.c{box-shadow:0 calc(100vh - 12px) 0 var(--ink)}' });
  assert.equal(hard.findings.filter((f) => f.id === 'shadow-hard').length, 3);
  const clean = scan({ 'a.css': '.r{box-shadow:0 0 0 2px #333}\n.s{box-shadow:0 0 0 1px var(--rule-soft), inset 0 0 0 6px var(--bg)}\n.n{box-shadow:none}' });
  assert.equal(clean.findings.filter((f) => f.id.startsWith('shadow')).length, 0);
});

test('a soft shadow is a WARN and an inset hard edge is a WARN', () => {
  const r = scan({ 'a.css': '.a{box-shadow:0 20px 40px -24px rgba(0,0,0,.4)}\n.b{box-shadow:inset 0 -3px 0 var(--accent)}' });
  assert.equal(r.findings.find((f) => f.id === 'shadow-soft').level, 'WARN');
  assert.equal(r.findings.find((f) => f.id === 'shadow-inset-hard').level, 'WARN');
});

test('gradient text is a FAIL; a gradient mask is not a fill', () => {
  const r = scan({ 'a.css': 'h1{background:linear-gradient(red,blue);-webkit-background-clip:text}\n.fade{mask-image:linear-gradient(#000,transparent)}' });
  assert.ok(has(r, 'gradient-text'));
  assert.equal(r.findings.filter((f) => f.id === 'gradient-fill').length, 1);
});

test('a hairline that stops short of the corners is a broken edge; one that runs the full width is not', () => {
  const r = scan({ 'a.css': '.stage::after{content:"";position:absolute;inset:0 12% auto;height:1px;background:#fff}\n.card::before{content:"";position:absolute;left:24px;right:24px;top:0;height:1px}\n.rule::after{content:"";position:absolute;inset:0 0 auto;height:1px}\n.bar::before{content:"";position:absolute;left:0;right:0;bottom:0;height:1px}' });
  assert.equal(r.findings.filter((f) => f.id === 'edge-gap').length, 2);
});

test('a see-through border over the box\'s own gradient or picture is a mixed edge; an opaque or clipped one is not', () => {
  const r = scan({ 'a.css': [
    '.stage{background:radial-gradient(#fff,#000);border:1px solid color-mix(in oklab, var(--ink) 8%, transparent)}',
    '.photo{background-image:url(a.webp);border:1px solid rgba(255,255,255,.2)}',
    '.solid{background:radial-gradient(#fff,#000);border:1px solid color-mix(in oklab, var(--ink) 14%, var(--bg))}',
    '.clipped{background:linear-gradient(#fff,#000) padding-box;border:1px solid rgb(0 0 0 / .1)}',
    '.flat{background:var(--bg);border:1px solid color-mix(in oklab, var(--ink) 8%, transparent)}',
  ].join('\n') });
  assert.equal(r.findings.filter((f) => f.id === 'edge-mix').length, 2);
});

test('light declared for a stage is not a gradient fill; the same gradient as a plain background is', () => {
  const r = scan({ 'a.css': '.stage{--stage-light:radial-gradient(60% 80% at 10% 0%,#fff,transparent 70%);background:var(--stage-light)}\n.hero{background:radial-gradient(60% 80% at 10% 0%,#fff,transparent 70%)}' });
  assert.equal(r.findings.filter((f) => f.id === 'gradient-fill').length, 1);
});

test('a rail skin from another library style is a FAIL; the build style\'s own skin is not', () => {
  const r = scan({ '.sauce/build.json': '{"style":"field-ready"}', 'a.js': "initRail({ skin: 'riso-broadsheet' })", 'b.js': "initRail({ skin: 'field-ready' })", 'c.html': '<div class="sbar" data-skin="darkroom"></div>' });
  assert.equal(r.findings.filter((f) => f.id === 'borrowed-skin').length, 2);
  const none = scan({ 'a.js': "initRail({ skin: 'riso-broadsheet' })" });
  assert.equal(none.findings.filter((f) => f.id === 'borrowed-skin').length, 0);
  const kit = scan({ '.sauce/build.json': '{"style":"field-ready"}', 'skins.css': '.rail[data-skin="riso-broadsheet"] .rail-thumb { width: 12px; }' });
  assert.equal(kit.findings.filter((f) => f.id === 'borrowed-skin').length, 0, 'a copied skin sheet defines skins; it does not use them');
});

test('images without size or alt are WARNs; placeholder copy is a FAIL', () => {
  const r = scan({ 'a.html': '<img src="a.webp"><p>Lorem ipsum dolor</p>' });
  assert.ok(has(r, 'img-size'));
  assert.ok(has(r, 'img-alt'));
  assert.ok(has(r, 'placeholder'));
});

test('motion tells: ease-in and overshoot warn, ease-out and ease-in-out do not', () => {
  const r = scan({ 'a.css': '.a{transition-timing-function:ease-in}\n.b{transition-timing-function:ease-in-out}\n.c{transition-timing-function:cubic-bezier(.34,1.56,.64,1)}\n.d{transition-timing-function:cubic-bezier(.16,1,.3,1)}' });
  assert.equal(r.findings.filter((f) => f.id === 'ease-in').length, 1);
  assert.equal(r.findings.filter((f) => f.id === 'bounce-curve').length, 1);
});

test('100vh warns; 100svh does not', () => {
  const r = scan({ 'a.css': '.a{height:100vh}\n.b{height:100svh}' });
  assert.equal(r.findings.filter((f) => f.id === 'viewport-vh').length, 1);
});

test('generic labels, genre copy and invented proof are WARNs', () => {
  const r = scan({ 'a.html': '<button>Get started</button><p>Seamless and effortless, trusted by 10,000+ teams.</p>' });
  assert.ok(has(r, 'generic-cta'));
  assert.ok(has(r, 'genre-copy'));
  assert.ok(has(r, 'invented-proof'));
});

test('a style named seamless in a selector, an attribute, a comment or a one-word string is a name, not genre copy', () => {
  const r = scan({ 'a.html': '<div data-skin="seamless" class="a seamless-tin"></div><script>initRail({ skin: "seamless" })</script><style>/* seamless skin */ .rail[data-skin="seamless"] { color: red } .seamless-tin { color: red }</style>' });
  assert.equal(has(r, 'genre-copy'), false, JSON.stringify(r.findings.filter((f) => f.id === 'genre-copy')));
  const copy = scan({ 'a.html': '<h1>A seamless way to unlock your mornings</h1>' });
  assert.equal(copy.findings.filter((f) => f.id === 'genre-copy').length, 2);
});

test('a stylesheet with motion and no reduced-motion rule raises a project WARN', () => {
  const r = scan({ 'a.css': '.a{animation:spin 1s linear infinite}' });
  assert.ok(has(r, 'no-reduced-motion'));
  const ok = scan({ 'a.css': '.a{animation:spin 1s linear infinite}\n@media (prefers-reduced-motion: reduce){.a{animation:none}}' });
  assert.ok(!has(ok, 'no-reduced-motion'));
});

test('a line marked slop-ignore is not scanned', () => {
  const r = scan({ 'a.js': `const rule = /lorem ipsum/; // slop-ignore\n` });
  assert.ok(!has(r, 'placeholder'));
});

test('markdown is skipped in a folder walk but scanned when named', () => {
  const dir = mkdtempSync(join(ROOM, 'md-'));
  writeFileSync(join(dir, 'notes.md'), `Plain ${EM} text\n`);
  writeFileSync(join(dir, 'index.html'), '<h1>Clean</h1>');
  const folder = spawnSync(process.execPath, [SCRIPT, dir, '--json'], { encoding: 'utf8' });
  assert.equal(JSON.parse(folder.stdout).findings.length, 0);
  const named = spawnSync(process.execPath, [SCRIPT, join(dir, 'notes.md'), '--json'], { encoding: 'utf8' });
  assert.equal(JSON.parse(named.stdout).counts.FAIL, 1);
});

test('exit codes: 0 when clean, 1 on a FAIL, 2 on a usage error', () => {
  const dir = mkdtempSync(join(ROOM, 'exit-'));
  writeFileSync(join(dir, 'ok.html'), '<h1>Clean</h1><img src="a.webp" width="10" height="10" alt="">');
  assert.equal(spawnSync(process.execPath, [SCRIPT, dir], { encoding: 'utf8' }).status, 0);
  writeFileSync(join(dir, 'bad.html'), `<p>${EM}</p>`);
  assert.equal(spawnSync(process.execPath, [SCRIPT, dir], { encoding: 'utf8' }).status, 1);
  assert.equal(spawnSync(process.execPath, [SCRIPT], { encoding: 'utf8' }).status, 2);
});

test('--only limits the rules that run', () => {
  const r = scan({ 'a.html': `<p class="eyebrow">x</p><p>${EM}</p>` }, ['--only', 'em-dash']);
  assert.deepEqual([...new Set(r.findings.map((f) => f.id))], ['em-dash']);
});

test('small text set through the font shorthand is caught, and a token fallback is not', () => {
  const r = scan({ 'a.css': '.tag { font: 500 11px/1 serif; } .cap { font: italic 600 10px Georgia; } .ok { font: 500 var(--t--1, 12px)/1 serif; } .body { font: 16px/1.5 serif; }' });
  assert.equal(r.findings.filter((f) => f.id === 'tiny-text').length, 2);
});

test('a hard-stop gradient draws a pattern and passes; a smooth one is a fill', () => {
  const r = scan({ 'a.css': [
    '.ticks { background: repeating-linear-gradient(to bottom, var(--ink-3) 0 1px, transparent 1px 8px) right 0 top 0 / 6px 100% no-repeat; }',
    '.split { background: linear-gradient(90deg, var(--ink) 50%, var(--bg) 50%); }',
    '.dash { background: repeating-linear-gradient(to bottom, #222 0 6px, transparent 6px 11px); }',
    '.wash { background: linear-gradient(135deg, #7c3aed, #db2777); }',
    '.soft { background: linear-gradient(to bottom, var(--bg) 0%, var(--bg-2) 100%); }',
    '.underline { background: linear-gradient(var(--accent), var(--accent)) 0 100% / 100% 2px no-repeat; }',
  ].join('\n') });
  assert.equal(r.findings.filter((f) => f.id === 'gradient-fill').length, 2);
});

test('a 1px hairline drawn as a shadow is a WARN, an offset copy behind a box is a FAIL', () => {
  const r = scan({ 'a.css': '.cell { box-shadow: -1px 0 0 var(--rule), 0 -1px 0 var(--rule); } .card { box-shadow: 4px 4px 0 #111; }' });
  assert.equal(r.findings.filter((f) => f.id === 'shadow-hard').length, 1);
  assert.equal(r.findings.filter((f) => f.id === 'shadow-inset-hard').length, 1);
});

test('a zero-led value in a table cell is data, not decorative numbering', () => {
  const r = scan({ 'a.html': '<table><tr><td class="is-num">04</td><th>05</th></tr></table><span>01</span>' });
  assert.equal(r.findings.filter((f) => f.id === 'numbering').length, 1);
});

test('a headline that clips itself is a WARN; a reveal mask line is not', () => {
  const r = scan({ 'a.css': `.front h1 { font-size: clamp(4rem, 10vw, 11rem); overflow: clip; }\nh2.title { overflow-x: hidden }\n[data-reveal="mask"] .line { overflow: clip; }\n.card { overflow: hidden; }` });
  const hits = r.findings.filter((f) => f.id === 'clipped-headline');
  assert.equal(hits.length, 2);
  assert.equal(hits[0].level, 'WARN');
});

test('an edge tiled at a fixed size is a WARN; a round mask edge is not', () => {
  const r = scan({ 'a.css': `.zig { background: linear-gradient(135deg, red 25%, transparent 25%) -10px 0 / 20px 20px repeat-x; }
.torn { mask: url(torn.svg) bottom / 18px 9px repeat-x; }
.bar { mask: linear-gradient(#000 0 0) top / 100% calc(100% - 9px) no-repeat, url(tooth.svg) bottom / 18px 9px round no-repeat; }
.stripe { background: repeating-linear-gradient(45deg, red 0 4px, blue 4px 8px); }` });
  const hits = r.findings.filter((f) => f.id === 'tiled-edge');
  assert.deepEqual(hits.map((f) => f.match), ['.zig', '.torn']);
});

test('a prop spinning on a loop is a WARN; a single turn is not', () => {
  const r = scan({ 'a.css': `@keyframes spin { to { transform: rotate(360deg); } }
@keyframes wobble { 50% { transform: rotate(4deg); } }
.pepper { animation: spin 8s linear infinite; }
.leaf { animation: wobble 3s ease-in-out infinite; }
.once { animation: spin .6s ease-out 1; }`, 'b.html': '<div class="animate-spin"></div>' });
  const hits = r.findings.filter((f) => f.id === 'idle-spin');
  assert.equal(hits.length, 2);
});

test('a hard shadow under type is a FAIL like one under a box', () => {
  const r = scan({ 'a.css': `.display { text-shadow: 4px 4px 0 #17132b; }
.stacked { text-shadow: 1px 1px 0 #000, 2px 2px 0 #000, 3px 3px 0 #000; }
.soft { text-shadow: 0 2px 12px rgba(0,0,0,.3); }` });
  assert.equal(r.findings.filter((f) => f.id === 'shadow-hard').length, 2);
});

test('the tasteful default is caught: its faces, a cream ground, grain, bento, bracket labels and craft copy', () => {
  const r = scan({
    'a.css': ':root{--bg:#F5F0E8}\nh1{font-family:"Bricolage Grotesque",sans-serif}\nbody::after{background:url(grain.png)}\n.a{grid-column:span 2}.b{grid-row:span 2}.c{grid-column:span 3}',
    'a.html': '<small>[ Work ]</small><h1>Thoughtfully crafted, no fluff</h1><p>Available for new projects</p>',
  });
  for (const id of ['tasteful-font', 'warm-paper', 'grain', 'bento', 'bracket-label', 'tasteful-copy']) assert.ok(has(r, id), `${id} not found`);
  assert.equal(r.findings.find((f) => f.id === 'warm-paper').level, 'WARN');
});

test('the tasteful default spares a Sauce token file, a table cell, a white ground and a mono data face', () => {
  const r = scan({
    'tokens.css': ':root{--f-display:"Literata";--bg:#F5F0E8}',
    'b.css': ':root{--bg:#FFFFFF}\n.code{font-family:"Geist Mono",monospace}\n.a{grid-column:span 2}',
    'b.html': '<table><tr><td>(2)</td></tr></table><p>The 7:15 leaves from platform 4.</p>',
  });
  for (const id of ['tasteful-font', 'warm-paper', 'grain', 'bento', 'bracket-label', 'tasteful-copy']) assert.ok(!has(r, id), `${id} found`);
});

test('a headline may clip its rise on the block axis but never sideways', () => {
  const css = (body) => scan({ 'a.css': `.front h1 { font-size: 9rem; ${body} }` }, ['--only', 'clipped-headline']);
  assert.ok(has(css('overflow: clip;'), 'clipped-headline'));
  assert.ok(has(css('overflow: hidden;'), 'clipped-headline'));
  assert.ok(has(css('overflow-y: hidden;'), 'clipped-headline'));
  assert.ok(has(css('overflow: visible clip; overflow-x: clip;'), 'clipped-headline'));
  assert.equal(has(css('overflow-x: visible; overflow-y: clip;'), 'clipped-headline'), false);
  assert.equal(has(css('overflow: clip; overflow-x: visible;'), 'clipped-headline'), false);
  assert.equal(has(css('overflow-block: clip;'), 'clipped-headline'), false);
});

test('display type that keeps growing after its own column stops is flagged, with where each one stops', () => {
  const run = (css, html = '<main class="wrap"><h1>Forma</h1></main>') => scan({ 'site.css': css, 'index.html': html }, ['--only', 'vw-outgrows-column']).findings;
  const wrap = ':root { --max: 1400px; } .wrap { width: min(100% - 2rem, var(--max)); margin-inline: auto; }';
  const [hit] = run(`${wrap} .front h1 { font-size: clamp(4rem, .6rem + 10vw, 11rem); }`);
  assert.match(hit.match, /stops at 1400px and this grows until 1664px/);
  assert.equal(run('.wrap { max-width: 1280px; margin: 0 auto; } h1 { font-size: clamp(3rem, 9vw, 10rem); }').length, 1);
  assert.equal(run(`${wrap} .front h1 { font-size: clamp(4rem, 2rem + 6vw, 7rem); }`).length, 0, 'it stops before the column does');
  assert.equal(run(`${wrap} h1 { font-size: clamp(3rem, 12cqi, 9rem); }`).length, 0, 'it is sized by its container');
});

test('type that grows with a column that grows too is left alone, and so is running text', () => {
  const run = (files) => scan(files, ['--only', 'vw-outgrows-column']).findings.length;
  const big = 'h1 { font-size: clamp(4rem, 10vw, 14rem); }';
  assert.equal(run({ 'a.css': big, 'index.html': '<h1>Tide</h1>' }), 0, 'nothing caps the page');
  assert.equal(run({ 'a.css': `:root { --max: 1400px; } ${big}`, 'index.html': '<h1>Tide</h1>' }), 0, 'a token nothing uses caps nothing');
  assert.equal(run({ 'a.css': `.wrap { max-width: 1400px; margin: auto; } ${big}`, 'index.html': '<h1>Tide</h1>' }), 0, 'a wrapper no page wears caps nothing');
  assert.equal(run({ 'a.css': '.wrap { max-width: 1400px; margin: auto; } p { font-size: clamp(16px, 1.3vw, 24px); }', 'index.html': '<p class="wrap">Text wraps.</p>' }), 0, 'running text wraps');
});

test('an outline removed where the same selector has its own focus rule is not flagged; one with none still is', () => {
  const r = scan({ 'a.css': '/* chart */ .chart { outline: none }\n.chart:focus-visible { box-shadow: 0 0 0 2px red }\n.bare { outline: 0 }\n' });
  const hits = r.findings.filter((f) => f.id === 'outline-removed');
  assert.equal(hits.length, 1, JSON.stringify(hits));
  assert.equal(hits[0].line, 3);
});

test('a finding on a rule block points at the selector, not at a comment above it', () => {
  const r = scan({ 'a.css': '.x { color: red }\n/* a note\n   on two lines */\n.y { outline: none }\n' });
  assert.equal(r.findings.find((f) => f.id === 'outline-removed').line, 4);
});

test('a left border with a bottom border is a corner, not a side stripe; a left border alone still is', () => {
  const r = scan({ 'a.css': '.end::before { border-left: 2px solid red; border-bottom: 2px solid red; border-bottom-left-radius: 14px }\n.card { border-left: 4px solid red }\n' });
  const hits = r.findings.filter((f) => f.id === 'side-stripe');
  assert.equal(hits.length, 1, JSON.stringify(hits));
  assert.equal(hits[0].line, 2);
});

test('a stripe down the side of a card fails however it is drawn, and a perforation, a rail or a full edge does not', () => {
  const css = [
    '.card { border-left: 4px solid red }',
    '.note { box-shadow: inset 3px 0 0 red }',
    '.row::before { content: ""; position: absolute; left: 0; top: 0; bottom: 0; width: 4px; background: red }',
    '.pick::before { content: ""; position: absolute; inset: 0 auto 0 0; width: 3px; background: red }',
    '.ticket { border-left: 2px dashed #222 }',
    '.rail-track::before { content: ""; position: absolute; left: 0; top: 0; bottom: 0; width: 2px; background: red }',
    '.frame { border: 3px solid red }',
    '.sweep::before { content: ""; position: absolute; inset: 0; background: red }',
  ].join('\n');
  const r = scan({ 'a.css': css, 'b.html': '<div class="p-4 border-l-4 border-red-500">x</div><div class="border border-black">y</div>' });
  const hits = r.findings.filter((f) => f.id === 'side-stripe');
  assert.deepEqual(hits.filter((f) => f.file.endsWith('a.css')).map((f) => f.line).sort(), [1, 2, 3, 4], JSON.stringify(hits));
  assert.equal(hits.filter((f) => f.file.endsWith('b.html')).length, 1);
  assert.ok(hits.every((f) => f.level === 'FAIL'));
});

test('an inset shadow with a computed offset is a fill, not a hard edge; a fixed one still is', () => {
  const r = scan({ 'a.css': '.thumb { box-shadow: inset calc((1 - var(--p)) * 18px) 0 0 0 var(--bg) }\n.card { box-shadow: inset 3px 0 0 red }\n' });
  const hits = r.findings.filter((f) => f.id === 'shadow-inset-hard');
  assert.equal(hits.length, 1, JSON.stringify(hits));
  assert.equal(hits[0].line, 2);
});

test('a pick that repaints the whole page is caught; one that repaints its own section is not', () => {
  const r = scan({ 'a.js': `const root = document.documentElement;
root.style.setProperty('--bg', o.bg);
document.body.style.setProperty("--accent", o.accent);
section.style.setProperty('--bg', o.bg);
root.style.setProperty('--mast-size', '12px');` });
  assert.equal(r.findings.filter((f) => f.id === 'page-recolour').length, 2);
});

test('a print that develops by a brightness fade is caught; other keyframes are not', () => {
  const r = scan({ 'a.css': '@keyframes develop-in { from { filter: brightness(3) contrast(.4) } to { filter: none } }\n@keyframes rise { from { opacity: 0 } to { opacity: 1 } }\n@keyframes developPrint { 0% { opacity: 0 } 100% { opacity: 1 } }\n' });
  assert.deepEqual(r.findings.filter((f) => f.id === 'develop-fade').map((f) => f.line), [1, 3]);
});

test('an endless loop that pauses off screen and stops under reduced motion is not flagged; a bare one is', () => {
  const loop = '.track { animation: m 40s linear infinite }\n';
  assert.equal(scan({ 'a.css': loop }).findings.filter((f) => f.id === 'endless-loop').length, 1);
  const handled = loop + '[data-offscreen] .track { animation-play-state: paused }\n@media (prefers-reduced-motion: reduce) { .track { animation: none } }\n';
  assert.equal(scan({ 'a.css': handled }).findings.filter((f) => f.id === 'endless-loop').length, 0);
});

test('an import map address with no ./ in front is caught; URLs and ./ paths are not', () => {
  const r = scan({ 'a.html': `<script type="importmap">{ "imports": {\n  "three": "vendor/three.module.js",\n  "three/addons/": "./vendor/addons/",\n  "gsap": "https://cdn.jsdelivr.net/npm/gsap@3.12.5/index.js"\n} }</script>` });
  const hits = r.findings.filter((f) => f.id === 'importmap-bare');
  assert.equal(hits.length, 1);
  assert.equal(hits[0].line, 2);
});

test('archived round copies beside the site are not scanned', () => {
  const r = scan({ 'index.html': '<p>Fine.</p>', 'site-r2/index.html': '<p>lorem ipsum</p>', 'archive/old.html': '<p>lorem ipsum</p>' });
  assert.equal(has(r, 'placeholder'), false);
});

test('a served copy of the site beside it is not scanned twice', () => {
  const r = scan({ 'index.html': '<p>Fine.</p>', 'serve/index.html': '<p>lorem ipsum</p>' });
  assert.equal(has(r, 'placeholder'), false);
});

test('a page that links a shared stylesheet with ::selection and :focus-visible is not told it has neither', () => {
  const dir = mkdtempSync(join(ROOM, 'site-'));
  mkdirSync(join(dir, 'site'));
  mkdirSync(join(dir, 'shared'));
  writeFileSync(join(dir, 'shared', 'base.css'), '::selection { background: #222; color: #fff; }\na:focus-visible { outline: 2px solid; }\n@media (prefers-reduced-motion: reduce) { * { animation: none; } }\n');
  const page = (href) => `<!doctype html><html><head><link rel="stylesheet" href="${href}"><style>a { transition: color .2s; }</style></head><body><h1>Saltbox</h1></body></html>`;
  writeFileSync(join(dir, 'site', 'index.html'), page('../shared/base.css'));
  const run = (p) => JSON.parse(spawnSync(process.execPath, [SCRIPT, p, '--json'], { encoding: 'utf8' }).stdout).findings.map((f) => f.id);
  const linked = run(join(dir, 'site'));
  assert.ok(!linked.includes('no-selection-style') && !linked.includes('no-focus-visible') && !linked.includes('no-reduced-motion'));
  writeFileSync(join(dir, 'site', 'index.html'), page('https://example.com/base.css'));
  assert.ok(run(join(dir, 'site')).includes('no-selection-style'));
});

test('a font gate that runs before the font stylesheet is a FAIL; one after it is not', () => {
  const gate = '<script>document.fonts.load("1em Six Caps").then(() => document.documentElement.classList.remove("loading"))</script>';
  const sheet = '<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Six+Caps&display=swap">';
  const page = (head) => `<!doctype html><html><head>${head}</head><body><h1>The Low Note</h1></body></html>`;
  assert.ok(scan({ 'index.html': page(gate + '\n' + sheet) }).ids.includes('FAIL font-gate-early'));
  assert.ok(!scan({ 'index.html': page(sheet + '\n' + gate) }).ids.includes('FAIL font-gate-early'));
});

test('the scan holds the page to the brief: an ask with no place, or one answered only in words, fails', () => {
  const page = '<!doctype html><h1>Holdline</h1><section data-ask="hear-a-call"><p>It answers every call.</p></section>';
  const r = scan({ '.sauce/build.json': JSON.stringify({ style: 'floodlit', asks: ['hear a call', 'book a demo'] }), 'index.html': page }, ['--only', 'ask-unplaced,ask-medium']);
  assert.deepEqual(r.ids.sort(), ['FAIL ask-medium', 'FAIL ask-unplaced']);
  assert.equal(r.status, 1);
  const ok = scan({ '.sauce/build.json': JSON.stringify({ asks: ['hear a call'] }), 'index.html': '<h1>Holdline</h1><div data-ask="hear-a-call"><figure data-moment="call"></figure></div>' }, ['--only', 'ask-unplaced,ask-medium']);
  assert.deepEqual(ok.ids, []);
});

test('a ground painted on body alone warns; on html or :root as well it passes', () => {
  const bodyOnly = scan({ 'a.html': '<h1>A</h1>', 'site.css': 'body { margin: 0; background: #101820; }' });
  assert.ok(has(bodyOnly, 'ground-body-only'));
  assert.equal(bodyOnly.findings.find((f) => f.id === 'ground-body-only').level, 'WARN');
  assert.ok(!has(scan({ 'a.html': '<h1>A</h1>', 'site.css': 'html, body { background: #101820; }' }), 'ground-body-only'));
  assert.ok(!has(scan({ 'a.html': '<h1>A</h1>', 'site.css': ':root { background: var(--bg); }\nbody { background: var(--bg); }' }), 'ground-body-only'));
  assert.ok(!has(scan({ 'a.html': '<h1>A</h1>', 'site.css': 'body { background: transparent; color: red; }' }), 'ground-body-only'));
  assert.ok(!has(scan({ 'a.html': '<h1>A</h1>', 'site.css': 'body .card { background: #fff; }' }), 'ground-body-only'));
});

test('a pure black ink or pure white ground token is a WARN; a tinted one is not', () => {
  assert.ok(has(scan({ 'a.css': ':root { --ink: #000; --bg: #FFFFFF; }' }), 'pure-ink'));
  assert.ok(has(scan({ 'a.css': ':root { --ground: white; }' }), 'pure-ink'));
  assert.ok(!has(scan({ 'a.css': ':root { --ink: #14110f; --bg: #f6f1ea; --ink-2: #000; }' }), 'pure-ink'));
});

test('a filmic tone curve on a 3D scene is a WARN; the neutral curve is not', () => {
  assert.ok(has(scan({ 'a.js': 'renderer.toneMapping = THREE.ACESFilmicToneMapping;' }), 'filmic-wash'));
  assert.ok(!has(scan({ 'a.js': 'renderer.toneMapping = THREE.NeutralToneMapping;' }), 'filmic-wash'));
});

test('input-zoom: a text field under 16px', () => {
  assert.ok(has(scan({ 'a.css': 'input, select { font-size: 14px; }' }), 'input-zoom'));
  assert.ok(has(scan({ 'a.css': '.search input { font-size: .875rem }' }), 'input-zoom'));
  assert.ok(!has(scan({ 'a.css': 'input { font-size: 16px; }' }), 'input-zoom'));
  assert.ok(!has(scan({ 'a.css': 'input::placeholder { font-size: 13px; }' }), 'input-zoom'));
  assert.ok(!has(scan({ 'a.css': '.inputs-list { font-size: 12px; }' }), 'input-zoom'));
});

const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
function picture(length) {
  let seed = 7, out = '';
  while (out.length < length) { seed = (seed * 48271) % 2147483647; out += ALPHABET[seed % 64]; }
  return out;
}

test('a page carrying megabytes of embedded pictures is scanned in seconds, and the copy around them is still read', () => {
  const chunk = picture(65536);
  const oneLine = chunk.repeat(96);
  const manyLines = chunk.match(/.{1,380}/g).join('",\n "');
  const started = performance.now();
  const r = scan({
    'index.html': `<h1>Post</h1>\n<img src="data:image/webp;base64,${oneLine}" alt="" width="4" height="3">\n<p>one ${EM} two</p>`,
    'art/port.js': `plates.port = "data:image/webp;base64," + [\n "${`${manyLines}",\n "`.repeat(48)}"\n].join('');\nconst note = 'three ${EM} four';`,
  });
  const took = performance.now() - started;
  assert.ok(took < 5000, `took ${Math.round(took)}ms`);
  assert.equal(r.findings.find((f) => f.id === 'em-dash' && f.file.endsWith('index.html')).line, 3);
  assert.equal(r.findings.filter((f) => f.id === 'em-dash').length, 2);
});

test('no rule slows down on one long line: minified code, runs of one character, tags that never close', () => {
  const fill = (piece) => piece.repeat(Math.ceil(300_000 / piece.length));
  const started = performance.now();
  scan(Object.fromEntries(['abcdefghij', 'the lamp is on ', ' ', 'a:b,', 'ab-cd-', '<img ', '<script ', '> ', '1,', '/* ', 'url(a b ', 'font-family: a b ', 'background: ', 'body ', 'calc(', 'No. ', 'x=a?b:c;', '.a{color:red}'].flatMap((piece, i) => [[`line-${i}.html`, fill(piece)], [`line-${i}.css`, fill(piece)], [`line-${i}.js`, fill(piece)]])));
  const took = performance.now() - started;
  assert.ok(took < 8000, `took ${Math.round(took)}ms`);
});

test('a stand-in replaces a payload and nothing else: lines keep their numbers, words and paths stay', () => {
  const text = `a\n"${picture(120)}",\n"${picture(120)}"\nassets/originals/very/long/path/to/a/picture/of/the/bench/in/the/workshop/at/night\nz`;
  const settled = settle(text);
  assert.equal(settled.split('\n').length, 5);
  assert.ok(settled.length < 200);
  assert.ok(settled.includes('assets/originals/very/long/path'));
});

test('the block reader gives the innermost rules with their selectors, and skips a comment above one', () => {
  assert.deepEqual(blocks('@media (min-width: 40rem) { .a { color: red } /* x */ .b, .c { color: blue } }').map((b) => [b.selector, b.body.trim()]), [['.a', 'color: red'], ['.b, .c', 'color: blue']]);
  assert.deepEqual(blocks('/* note */\n.y { outline: none }').map((b) => [b.selector, b.index]), [['.y', 11]]);
});

test('a tilted label is a WARN; a turning stage is not a tag', () => {
  const tilted = (css) => has(scan({ 'a.css': css }, ['--only', 'pill-tilt']), 'pill-tilt');
  assert.ok(tilted('.tag { transform: rotate(-3deg) }'));
  assert.ok(tilted('.price-badge { transform: rotate(4deg) }'));
  assert.equal(tilted('.stage { transform: rotate(20deg) }'), false);
});

test('a note beside a form label is not a bracketed section tag', () => {
  const tagged = (html) => has(scan({ 'a.html': html }, ['--only', 'bracket-label']), 'bracket-label');
  assert.equal(tagged('<label>Board name <small>(optional)</small></label>'), false);
  assert.ok(tagged('<small>[ Work ]</small>'));
});

test('a label may be 12px, what is read may not', () => {
  const r = scan({ 'a.css': '.board th { font-size: 12px; } .card .axis{font-size:12px} .note { font-size: 12px; } td.tag { font-size: 11px; }' });
  assert.deepEqual(r.findings.filter((f) => f.id === 'tiny-text').length, 2);
});

test('colours kept as named tokens are no second palette, colours written into rules are', () => {
  const hexes = Array.from({ length: 12 }, (_, i) => `#1${i.toString(16)}2b3c`);
  const named = scan({ 'brand.css': `:root{${hexes.map((h, i) => `--c-${i}: ${h};`).join('')}}` });
  assert.ok(!has(named, 'many-colours'));
  const loose = scan({ 'page.css': hexes.map((h, i) => `.a${i}{color:${h}}`).join('') });
  assert.ok(has(loose, 'many-colours'));
});

test('a warm paper that was dealt is left alone', () => {
  assert.ok(!has(scan({ 'brand.css': ':root{--bg:#F9F4E7;--mat-1:#8C65CA}' }), 'warm-paper'));
  assert.ok(has(scan({ 'page.css': ':root{--bg:#F9F4E7}' }), 'warm-paper'));
});
