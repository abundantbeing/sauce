import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { drawName, settle, viewOf } from '../scripts/letters.mjs';
import { contrast } from '../scripts/lettering/colour.mjs';
import { markup, pathData } from '../scripts/lettering/svg.mjs';

const SIGNS = [
  { id: 'moth', name: 'Moth & Lamp', phone: 'Moth &|Lamp', tool: 'neon', seed: 'moth-lamp-ghent', as: 'typed', cut: 'o:moon', span: 7, tall: 3, ground: '#1d102c', ink: '#ff5d7d', accent: '#ffd98a', who: 'Late bar, Ghent', why: 'The moth finds the moon in the o.' },
  { id: 'marzipan', name: 'Marzipan', tool: 'icing', seed: 'marzipan-lyon', as: 'typed', cut: 'i:flame', span: 7, tall: 2, ground: '#4b2129', ink: '#ffd7da', accent: '#ee7f6a', who: 'Cake shop, Lyon', why: 'Birthday cakes are half the orders, so the i is lit.' },
  { id: 'kilnyard', name: 'KILNYARD', phone: 'KILN|YARD', tool: 'brick', seed: 'kilnyard-stoke', as: 'upper', cut: 'I:candle', span: 5, tall: 2, ground: '#cfe1dc', ink: '#b2452b', accent: '#76291a', who: 'Brickworks, Stoke', why: 'The I is the kiln chimney, burning.' },
  { id: 'hora', name: 'HORA', tool: 'inlay', seed: 'hora-basel', as: 'upper', cut: 'O:hands', span: 5, tall: 2, ground: '#d9d2ec', ink: '#8a6420', accent: '#0d5c62', third: '#a3213a', fourth: '#1a2650', who: 'Clock mender, Basel', why: 'The O has stopped at three. They can fix that.' },
  { id: 'ruiz', name: 'Casa Ruiz', tool: 'brush', seed: 'ruiz-cadiz', as: 'typed', cut: 'i:fish', span: 7, tall: 2, ground: '#1c5fa6', ink: '#fff3da', accent: '#f6c344', who: 'Fish counter, Cádiz', why: 'The dot over the i is the catch of the day.' },
  { id: 'kranby', name: 'KRANBY', tool: 'truss', seed: 'kranby-bergen', as: 'upper', cut: 'A:high', span: 7, tall: 2, ground: '#e4e8ea', ink: '#d43a1a', accent: '#d43a1a', who: 'Crane hire, Bergen', why: 'One letter is always in the air.' },
  { id: 'omlob', name: 'Omløb', tool: 'wire', seed: 'omlob-aarhus', as: 'typed', cut: 'O:spokes', span: 5, tall: 2, ground: '#dbe5c4', ink: '#1e3a33', accent: '#d9552c', who: 'Wheelbuilder, Aarhus', why: 'The O is laced like the wheels are.' },
  { id: 'doca', name: 'DOCA|NOVE', tool: 'stencil', seed: 'doca-nove-porto', as: 'upper', span: 4, tall: 3, ground: '#d2592c', ink: '#23130d', who: 'Coffee roaster, Porto', why: 'Sprayed on the sacks at dock nine, so nothing extra.' },
  { id: 'azulina', name: 'AZULINA', tool: 'tile', seed: 'azulina-lisbon', as: 'upper', cut: 'Z:low', span: 8, tall: 3, ground: '#f9e08a', ink: '#1b74a3', accent: '#dbe9e6', third: '#0d4a72', who: 'Pool tiler, Lisbon', why: 'The Z is standing in the deep end.' },
  { id: 'quarry', name: 'Quarry Row', phone: 'Quarry|Row', tool: 'carve', seed: 'quarry-row-kendal', as: 'upper', span: 8, tall: 2, ground: '#dcd7cb', ink: '#2c3a38', accent: '#97a79d', who: 'Letter cutter, Kendal', why: 'No cut here. A mason’s name does not joke.' },
  { id: 'boyle', name: 'BOYLE', tool: 'pipe', seed: 'boyle-cork', as: 'upper', cut: 'O:droplet', span: 4, tall: 2, ground: '#92c3d5', ink: '#a34d25', accent: '#4c2212', who: 'Plumber, Cork', why: 'The last drip, kept in the O.' },
  { id: 'bobbin', name: 'Bobbin', tool: 'stitch', seed: 'bobbin-leeds', as: 'typed', cut: 'n:low', span: 5, tall: 2, ground: '#22384f', ink: '#f2ab3c', accent: '#8a4a17', who: 'Workwear repairs, Leeds', why: 'The n is a dropped stitch.' },
  { id: 'runout', name: 'runout', tool: 'groove', seed: 'runout-berlin', as: 'lower', cut: 'o:ball', span: 7, tall: 2, ground: '#e24a30', ink: '#fff0db', who: 'Record shop, Berlin', why: 'The o has its spindle hole.' },
  { id: 'odette', name: 'ODETTE', tool: 'ribbon', seed: 'odette-nantes', as: 'upper', cut: 'T:join', span: 7, tall: 2, ground: '#fbe4da', ink: '#d1295a', accent: '#7c1137', who: 'Gift wrapping, Nantes', why: 'Two sisters run it, so the two Ts are tied.' },
  { id: 'matinee', name: 'matinée', tool: 'punch', seed: 'matinee-turin', as: 'lower', span: 5, tall: 2, ground: '#241c49', ink: '#ffcf42', accent: '#e2572f', who: 'Picture house, Turin', why: 'The accent is one more bulb on the sign.' },
  { id: 'tidemark', name: 'TIDEMARK', phone: 'TIDE|MARK', tool: 'engrave', seed: 'tidemark-lloyd', as: 'upper', cut: 'A:low-bar', span: 8, tall: 2, ground: '#ecf1df', ink: '#17503d', who: 'Marine insurers, Hull', why: 'Ruled like a policy, with the bar of the A at low water.' },
  { id: 'gust', name: 'Gust', tool: 'cut', seed: 'gust-brighton', as: 'typed', span: 4, tall: 2, ground: '#86c8ba', ink: '#e8432a', accent: '#5f1032', who: 'Kite maker, Brighton', why: 'Laps where the sailcloth is sewn.' },
  { id: 'kretsen', name: 'Kretsen', tool: 'circuit', seed: 'kretsen-oslo', as: 'typed', span: 6, tall: 2, ground: '#0d4a3a', ink: '#e6bf57', accent: '#f6f0da', who: 'Synth repairs, Oslo', why: 'Every loose end gets its pad.' },
  { id: 'boxroom', name: 'boxroom', tool: 'tape', seed: 'boxroom-bristol', as: 'lower', cut: 'r:low', span: 6, tall: 2, ground: '#4d5f70', ink: '#f3b838', accent: '#c67f14', who: 'House moves, Bristol', why: 'One letter has slipped down the box.' },
  { id: 'bowline', name: 'Bowline', tool: 'rope', seed: 'bowline-chamonix', as: 'typed', span: 5, tall: 2, ground: '#7b1f2d', ink: '#e8c585', accent: '#f6efe0', who: 'Climbing school, Chamonix', why: 'Whipped at every end, the way they teach it.' },
  { id: 'asgard', name: 'Åse Sauna', phone: 'Åse|Sauna', tool: 'plank', seed: 'ase-sauna-umea', as: 'upper', span: 7, tall: 2, ground: '#29382b', ink: '#d29d5f', accent: '#6b3d1a', who: 'Sauna builder, Umeå', why: 'The ring over the Å is coopered like a bucket.' },
];

const CLIENTS = [['ragnar-bergen', 'Bergen'], ['ragnar-visby', 'Visby'], ['ragnar-arles', 'Arles'], ['ragnar-jaca', 'Jaca'], ['ragnar-cork', 'Cork'], ['ragnar-porto', 'Porto']];

const escape = (text) => String(text).replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[ch]);
const plain = (name) => name.replaceAll('|', ' ');

function drawn(sign, { name = sign.name, small = false, mono = null, bones = true, id, cls = '' }) {
  const colours = mono ? { ink: mono.ink, ground: mono.ground } : Object.fromEntries(['ink', 'accent', 'ground', 'third', 'fourth'].filter((k) => sign[k]).map((k) => [k, sign[k]]));
  const options = { text: name, tool: sign.tool, seed: sign.seed, colours, as: sign.as, cut: sign.cut };
  const settled = settle(options);
  if (settled.problems.length) throw new Error(`${name}: ${JSON.stringify(settled.problems)}`);
  const drawing = drawName({ ...options, as: settled.casing, fixed: settled.fixed, extra: settled.extra, small }), view = viewOf(drawing);
  const lines = bones ? `<path class="bones" pathLength="1" d="${pathData(drawing.bones)}"/>` : '';
  return { ratio: view[2] / view[3], svg: `<svg class="${cls}" viewBox="${view.join(' ')}" width="${Math.round((view[2] / view[3]) * 100)}" height="100" aria-hidden="true" focusable="false"><g class="made">${markup(drawing.layers, drawing.colours, { id })}</g>${lines}</svg>` };
}

const wordsOn = (sign) => (contrast('#fffaf0', sign.ground) > contrast('#17130f', sign.ground) ? '#fffaf0' : '#17130f');

function signMarkup(sign) {
  const wide = drawn(sign, { id: `${sign.id}w`, cls: sign.phone ? 'at-wide' : '' }), tall = sign.phone ? drawn(sign, { name: sign.phone, id: `${sign.id}t`, cls: 'at-narrow' }) : null;
  return `<button class="sign" type="button" id="${sign.id}" aria-pressed="false" style="--span:${sign.span};--tall:${sign.tall};--ratio:${wide.ratio.toFixed(2)};${tall ? `--narrow:${tall.ratio.toFixed(2)};` : ''}--ground:${sign.ground};--words:${wordsOn(sign)}">
<span class="stage"><span class="unseen">${escape(plain(sign.name))}</span>${wide.svg}${tall ? tall.svg : ''}</span>
<span class="tag"><b>${escape(sign.who)}</b> ${escape(sign.why)}</span></button>`;
}

const heading = (name, ink, ground, id) => drawn({ tool: 'brush', seed: 'sauce title', as: 'typed', ink, ground }, { name, bones: false, id }).svg;
const title = heading('Drawn,|not typed', '#1a2745', '#f4c22f', 'title');
const heads = {
  hands: heading('Six clients picked|the same stencil', '#1c1a17', '#e7b94a', 'hands'),
  roster: heading('The same names|in a header', '#1c1a17', '#cfe0ee', 'roster'),
  end: heading('Now draw|your client’s', '#fff3da', '#1a2745', 'end'),
};

const roster = SIGNS.map((sign) => {
  const one = drawn(sign, { name: plain(sign.name), small: true, mono: { ink: '#1c1a17', ground: '#cfe0ee' }, bones: false, id: `${sign.id}s` });
  return `<li><a href="#${sign.id}"><span class="name"><span class="unseen">${escape(plain(sign.name))}</span>${one.svg}</span><span class="trade">${escape(sign.who)}</span><span class="tool">${sign.tool}</span></a></li>`;
}).join('\n');

const same = CLIENTS.map(([seed, town], i) => {
  const one = drawn({ tool: 'stencil', seed, as: 'typed', ink: '#1c1a17', ground: '#e7b94a' }, { name: 'Ragnas', bones: false, id: `same${i}` });
  return { town, ...one };
});
const widest = Math.max(...same.map((one) => one.ratio));
const towns = same.map((one) => `<li style="--share:${Math.round((one.ratio / widest) * 100)}%"><span class="unseen">Ragnas, ${escape(one.town)}</span>${one.svg}<span aria-hidden="true">${escape(one.town)}</span></li>`).join('\n');

const page = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Drawn, not typed: twenty-one names from sauce-lettering</title>
<meta name="description" content="A street of signs, each name drawn by a tool from its own trade: neon, brick, icing, rope, tile and sixteen more.">
<meta name="theme-color" content="#f4c22f">
<link rel="icon" href="../../../docs/brand/favicon.svg" type="image/svg+xml">
<link rel="icon" href="../../../docs/brand/icon-32.png" type="image/png" sizes="32x32">
<link rel="apple-touch-icon" href="../../../docs/brand/icon-180.png">
<meta property="og:title" content="Drawn, not typed">
<meta property="og:image" content="https://abundantbeing.github.io/sauce/docs/brand/social-preview.png">
<meta name="twitter:card" content="summary_large_image">
<link rel="preload" href="../../../showcase/volume-1/sites/forma/type/familjen.woff2" as="font" type="font/woff2" crossorigin>
<style>
@font-face { font-family: "Familjen Grotesk"; src: url("../../../showcase/volume-1/sites/forma/type/familjen.woff2") format("woff2"); font-weight: 400 700; font-display: swap; }
:root { --ink: #1c1a17; --paper: #cfe0ee; --yellow: #f4c22f; --navy: #1a2745; --edge: clamp(20px, 4.2vw, 64px); color-scheme: light; scrollbar-color: var(--navy) var(--yellow); }
* { box-sizing: border-box; }
html { scroll-behavior: smooth; }
html::-webkit-scrollbar { width: 14px; }
html::-webkit-scrollbar-track { background: var(--yellow); }
html::-webkit-scrollbar-thumb { background: var(--navy); border: 3px solid var(--yellow); border-radius: 0; }
body { margin: 0; background: var(--paper); color: var(--ink); font: 400 17px/1.5 "Familjen Grotesk", "Trebuchet MS", sans-serif; }
::selection { background: var(--navy); color: var(--yellow); }
:focus-visible { outline: 3px solid var(--words, var(--navy)); outline-offset: -7px; }
a { color: inherit; }
svg { display: block; }
.unseen { position: absolute; inset: 0 auto auto 0; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }
.wall { display: grid; grid-template-columns: minmax(0, 1fr); }
.first { background: var(--yellow); color: var(--navy); padding: 20px var(--edge) 34px; display: flex; flex-direction: column; gap: 30px; }
.first nav { display: flex; justify-content: space-between; margin: 0 -8px; }
.first nav a { display: inline-flex; align-items: center; min-height: 44px; padding: 0 8px; font-weight: 600; text-decoration: none; }
.first nav a:hover { text-decoration: underline; text-underline-offset: 4px; text-decoration-thickness: 2px; }
h1 { position: relative; margin: auto 0 0; }
h1 svg { width: 100%; max-width: 560px; height: auto; }
.first p { margin: 0; max-width: 36ch; }
.sign { position: relative; display: flex; flex-direction: column; min-height: 58vw; width: 100%; margin: 0; padding: 30px var(--edge) 18px; border: 0; border-radius: 0; background: var(--ground); color: var(--words); font: inherit; text-align: left; cursor: pointer; scroll-margin: 12px; }
.stage { flex: 1 1 auto; display: flex; align-items: center; justify-content: center; }
.sign svg { flex: none; width: min(100%, calc(34vw * var(--ratio))); height: auto; overflow: visible; }
.sign .at-narrow { width: min(100%, calc(56vw * var(--narrow))); }
.sign .at-wide { display: none; }
.tag { padding-top: 20px; font-size: 15px; line-height: 1.4; max-width: 60ch; text-wrap: pretty; }
.tag b { font-weight: 700; margin-right: .35em; }
.made { transition: opacity .28s ease; }
.bones { fill: none; stroke: var(--words); stroke-width: 15; stroke-linecap: round; stroke-linejoin: round; stroke-dasharray: 1; stroke-dashoffset: 1; opacity: 0; transition: stroke-dashoffset .5s ease, opacity .2s linear .3s; }
.sign[aria-pressed="true"] .made { opacity: .16; }
.sign[aria-pressed="true"] .bones { stroke-dashoffset: 0; opacity: 1; transition: stroke-dashoffset 1.1s cubic-bezier(.4, 0, .2, 1), opacity .1s linear; }
.hands, .roster { padding: clamp(56px, 8vw, 120px) var(--edge); }
.hands { background: #e7b94a; }
h2 { position: relative; margin: 0; }
h2 svg { width: min(100%, 520px); height: auto; }
.lead { margin: 0; max-width: 54ch; }
.head { display: grid; gap: 18px; }
.hands ul, .roster ul { list-style: none; margin: clamp(32px, 5vw, 64px) 0 0; padding: 0; }
.hands ul { display: grid; gap: 34px; }
.hands li { position: relative; }
.hands li svg { width: var(--share); height: auto; }
.hands li span:last-child { display: block; margin-top: 10px; font-size: 15px; }
.roster li { border-top: 1.5px solid var(--ink); }
.roster li:last-child { border-bottom: 1.5px solid var(--ink); }
.roster a { position: relative; display: grid; grid-template-columns: minmax(0, 1fr) auto; align-items: center; gap: 0 18px; min-height: 60px; padding: 10px 0; text-decoration: none; }
.name { position: relative; min-width: 0; }
.roster li svg { height: 26px; width: auto; max-width: 100%; }
.roster .trade { display: none; }
.roster a:hover { background: var(--ink); color: var(--paper); }
.roster a:hover svg { filter: invert(1); }
.end { background: var(--navy); color: #fff3da; padding: clamp(48px, 7vw, 100px) var(--edge) clamp(28px, 3vw, 44px); }
.end h2 svg { width: min(100%, 360px); }
.end code { display: block; margin: 26px 0 0; padding: 18px 0; border-top: 1.5px solid #fff3da; border-bottom: 1.5px solid #fff3da; font: 500 16px/1.5 ui-monospace, "Cascadia Mono", Menlo, monospace; overflow-wrap: anywhere; }
.end p { margin: 26px 0 0; }
.end a { display: inline-flex; align-items: center; min-height: 44px; text-underline-offset: 4px; }
@media (min-width: 700px) {
.sign { min-height: 40vw; }
.sign svg { width: min(100%, calc(24vw * var(--ratio))); }
.sign .at-wide { display: block; }
.sign .at-narrow { display: none; }
.hands ul { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 44px 56px; }
.roster a { grid-template-columns: minmax(0, 5fr) minmax(0, 4fr) 90px; }
.roster .trade { display: block; }
}
@media (min-width: 1000px) {
.wall { grid-template-columns: repeat(12, minmax(0, 1fr)); grid-auto-rows: clamp(148px, 12.4vw, 230px); }
.first { grid-column: span 5; grid-row: span 3; }
.sign { grid-column: span var(--span); grid-row: span var(--tall); min-height: 0; padding: 26px clamp(24px, 2.4vw, 44px) 18px; }
.sign svg { width: min(94%, calc((var(--tall) * 6.6vw + 1vw) * var(--ratio))); }
.head { grid-template-columns: minmax(0, 7fr) minmax(0, 5fr); gap: 56px; align-items: end; }
.hands ul { grid-template-columns: repeat(3, minmax(0, 1fr)); }
}
@media (hover: hover) {
.sign:hover .tag { text-decoration: underline; text-underline-offset: 4px; text-decoration-thickness: 1.5px; }
}
@media (prefers-reduced-motion: reduce) {
html { scroll-behavior: auto; }
.made, .bones, .sign[aria-pressed="true"] .bones { transition: none; }
}
</style>
</head>
<body>
<main>
<div class="wall">
<header class="first">
<nav aria-label="Page"><a href="../../../index.html">Sauce</a><a href="#roster">All the names</a></nav>
<h1><span class="unseen">Drawn, not typed</span>${title}</h1>
<p>Twenty-one shops, all invented. Each name is drawn with a tool from its trade, in an alphabet nobody else has. Press a sign to see the strokes under it.</p>
</header>
${SIGNS.map(signMarkup).join('\n')}
</div>
<section class="hands" aria-labelledby="hands-title">
<div class="head"><h2 id="hands-title"><span class="unseen">Six clients picked the same stencil</span>${heads.hands}</h2>
<p class="lead">The tool is shared. The alphabet is not. Look at the R, the g and how far the a opens: each town was dealt its own proportions, waist and openings.</p></div>
<ul>
${towns}
</ul>
</section>
<section class="roster" id="roster" aria-labelledby="roster-title">
<div class="head"><h2 id="roster-title"><span class="unseen">The same names in a header</span>${heads.roster}</h2>
<p class="lead">At 26 pixels the brick, the thread and the lattice would turn to mud, so every tool draws a plainer version for small sizes. One ink, no detail that cannot survive.</p></div>
<ul>
${roster}
</ul>
</section>
</main>
<footer class="end">
<h2><span class="unseen">Now draw your client’s</span>${heads.end}</h2>
<code>node scripts/letters.mjs proof "Your name" --brief "what they do" --out brand/name.svg</code>
<p><a href="https://github.com/abundantbeing/sauce/blob/main/skills/sauce-lettering/SKILL.md">Read the lettering skill</a></p>
</footer>
<script>
document.querySelector('.wall').addEventListener('click', (event) => {
  const sign = event.target.closest('.sign');
  if (sign) sign.setAttribute('aria-pressed', String(sign.getAttribute('aria-pressed') !== 'true'));
});
</script>
</body>
</html>
`;

const out = path.join(path.dirname(fileURLToPath(import.meta.url)), 'names.html');
fs.writeFileSync(out, page);
console.log(`${out}: ${SIGNS.length} signs, ${Math.round(page.length / 1024)} KB`);
