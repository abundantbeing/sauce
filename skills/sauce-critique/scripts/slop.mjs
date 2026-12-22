#!/usr/bin/env node
import { readFileSync, readdirSync, statSync, existsSync } from 'node:fs';
import { join, extname, resolve, basename, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { fit } from './brief.mjs';
import { readMarkup, passages } from './markup.mjs';
import { numbered, doubtful, counters, counterStyles, attributeNumbers } from './numbering.mjs';
import { DEVICES, device } from './wording.mjs';
import { settle, blocks, cssBlocks, blankComments, lineStarts, lineOf } from './source.mjs';

const STYLE_INDEX = join(dirname(fileURLToPath(import.meta.url)), '..', '..', 'sauce-styles', 'styles', 'index.json');
const LIBRARY_STYLES = new Set(existsSync(STYLE_INDEX) ? JSON.parse(readFileSync(STYLE_INDEX, 'utf8')).map((s) => s.id) : []);
let buildStyle = null;
let buildRecord = null;

const HELP = `sauce-critique slop scan: a static check of site source for the house rules and the tells
of a page that was assembled rather than designed. Zero dependencies, Node 20+.

  node slop.mjs <file or folder>... [--json] [--list] [--only id,id] [--max 200]

FAIL lines break a house rule and must be fixed. WARN lines are tells: fix them, or defend
each one in a sentence. Exit code 1 when any FAIL is found, 2 on a usage error.
It reads source only. Run sweep.mjs and read the screenshots for everything a file cannot show.
A line holding slop-ignore (a rule definition, a quoted example) is not scanned.`;

const EXT = new Set(['.html', '.htm', '.css', '.scss', '.less', '.js', '.mjs', '.cjs', '.jsx', '.ts', '.tsx', '.vue', '.svelte', '.astro', '.md', '.mdx']);
const ARCHIVE = /^(archives?|backups?|old)$|-(r|round|v)\d+$/;
const SKIP_DIRS = new Set(['node_modules', '.git', '.next', '.nuxt', '.svelte-kit', 'dist', 'build', 'out', 'serve', '.vercel', '.sauce', 'coverage', 'vendor']);
const MAX_BYTES = 64_000_000;

const LINE_RULES = [
  ['em-dash', 'FAIL', 'Em dash in copy or code. House rule: none anywhere.', /\u2014|&mdash;|&#8212;|&#x2014;/gi],
  ['en-dash', 'WARN', 'En dash. Check it is not used as a dash (ranges can say "to").', /\u2013|&ndash;|&#8211;|&#x2013;/gi],
  ['eyebrow', 'FAIL', 'Eyebrow or kicker label above a heading (house rule 3).', /class\s*=\s*["'][^"']*\b(eyebrow|kicker|overline|pretitle|suptitle)\b/gi],
  ['eyebrow-css', 'FAIL', 'Eyebrow or kicker class in a stylesheet (house rule 3).', /\.(eyebrow|kicker|overline|pretitle|suptitle)\b\s*[{,.:>+~\s]/gi],
  ['emoji', 'FAIL', 'Emoji. House rule: none, and no emoji-like symbols.', emojiTest],
  ['symbol-glyph', 'WARN', 'Arrow, star or tick glyph. If it is an icon, draw it as inline SVG.', symbolGlyphTest],
  ['icon-font', 'FAIL', 'Icon font. House rule: icons are inline SVG, from one set chosen for this site (sauce-brand/scripts/icons.mjs) or drawn for it.', /class\s*=\s*["'][^"']*\b(fa-(solid|regular|brands|light|thin|duotone)|fa-[a-z]+|material-icons|material-symbols|bi-[a-z]+|ri-[a-z]+)\b|font-family\s*:[^;{}]{0,300}(Font Awesome|Material Icons|Material Symbols)/gi],
  ['glass', 'WARN', 'Backdrop blur (glass). House rule: one plain sticky bar at most.', /backdrop-filter\s*:\s*(?!none)|-webkit-backdrop-filter\s*:\s*(?!none)/gi],
  ['mono-type', 'WARN', 'Monospace type outside code. Keep it only where a style uses it for data, with a reason.', /font-family\s*:[^;{}]{0,300}\b(mono|monospace|Courier|Consolas|Menlo|Plex Mono|JetBrains|Fira Code|Geist Mono|Space Mono|Roboto Mono|DM Mono)\b/gi],
  ['default-font', 'WARN', 'A default face that the sauce-styles library rules out (Inter, Poppins, Playfair and the rest). Use the style\'s faces.', defaultFontTest],
  ['generic-cta', 'WARN', 'Generic button or link label. Name the action or the thing.', />\s*(Learn more|Get started|Click here|Read more|Discover more|Explore now|Submit)\s*</gi],
  ['genre-copy', 'WARN', 'Genre copy (unlock, seamless, elevate, next-gen and the rest). Say the specific thing.', genreCopyTest],
  ['invented-proof', 'WARN', 'Invented proof or social-proof line. Show only real logos, numbers and quotes.', /trusted by|loved by \d|(?<![\d,.])\d[\d,.]*\+?\s+(teams|customers|users|clients|businesses)\b/gi],
  ['placeholder', 'FAIL', 'Placeholder copy or image. Real content only.', /lorem ipsum|image here|placeholder text|\bTBD\b|\bxxx\b/gi],
  ['viewport-vh', 'WARN', '100vh jumps on phones. Use 100svh, or 100dvh for things that track the visible area.', /(?<![\w-])100vh\b|\bh-screen\b/g],
  ['transition-all', 'WARN', 'transition: all. Name the properties.', /transition\s*:\s*all\b|transition-property\s*:\s*all\b/g],
  ['ease-in', 'WARN', 'ease-in on an entrance feels slow. Use an ease-out; ease-in is for exits only.', /(?<![\w-])ease-in(?![\w-])/g],
  ['endless-loop', 'WARN', 'Endless animation. It must pause off screen and stop under reduced motion.', endlessLoopTest],
  ['font-gate-early', 'FAIL', 'A script waits on document.fonts before the font stylesheet is linked. The faces are not registered yet, so it finds nothing to wait for and shows the page in the fallback face, which then shifts. Put the gate after the font <link>.', fontGateEarlyTest],
  ['idle-spin', 'WARN', 'A full turn on a loop (rotate 360deg or 1turn). Decoration turns only when something turns it; a spinning prop reads as a loader and as filler.', idleSpinTest],
  ['pure-ink', 'WARN', 'The ink or the ground is pure black or pure white. Tint each toward the other\'s hue (a warm ground takes a brown-black ink, a cool one a blue-black), so the page reads as one material.', /--(?:ink|bg|paper|ground)\s*:\s*(?:#0{3}(?:0{3})?|#f{3}(?:f{3})?|black|white)(?![\w-])/gi],
  ['filmic-wash', 'WARN', 'A 3D scene is tone-mapped with the filmic curve. It washes bright colours paler and shifts saturated hues, so a brand yellow or blue no longer matches the page. Use NeutralToneMapping, and keep the filmic curve only for a scene that wants a film look, declared with sauce-allow.', /\bACESFilmicToneMapping\b/g],
  ['page-recolour', 'WARN', 'A script repaints the whole page\'s colours (--bg, --ink, --accent on the root or body). A pick recolours the section it was made in (house rule 23); only the visitor\'s own theme control changes the whole site.', /(?:document\.documentElement|document\.body|\broot|\bhtml)\.style\.setProperty\(\s*['"`]--(?:bg|bg-2|bg-3|ink|ink-2|accent|accent-ink|on-accent|paper|ground|rule)['"`]/g],
  ['develop-fade', 'WARN', 'A picture "develops" with a brightness or opacity fade. A real print comes up by its tones, shadows first and highlights last; a fade brings the highlights first and reads as a dissolve. Use sauce-motion/assets/develop.js.', /@keyframes\s+[\w-]*develop[\w-]*\s*\{(?:[^{}]*\{[^{}]*\})*?[^{}]*\{[^{}]*(?:brightness\(|opacity\s*:)/gi],
  ['importmap-bare', 'FAIL', 'An import map address that is neither a full URL nor starts with ./, ../ or /. The browser rejects the whole entry, so the module (often three.js) never loads and everything built on it is missing.', importMapTest],
  ['wheel-listener', 'WARN', 'Wheel listener. Check it never blocks or slows the page\'s own scroll.', /addEventListener\s*\(\s*["']wheel["']/g],
  ['cursor-hidden', 'WARN', 'Hidden or custom cursor. The system cursor stays.', /cursor\s*:\s*none\b/g],
  ['img-size', 'WARN', 'Image without width and height (house rule 6). Nothing may jump while it loads.', /<img\b(?=[^<>]*>)(?![^<>]*\bwidth\s*=)(?![^<>]*\bheight\s*=)[^<>]*>/gi],
  ['img-alt', 'WARN', 'Image without an alt attribute. Use alt="" when the picture is decoration.', /<img\b(?=[^<>]*>)(?![^<>]*\balt\s*=)[^<>]*>/gi],
  ['pill-tilt', 'WARN', 'Tilted pill or label (house rule: headings and labels are never tilted).', tiltTest],
  ['clipped-headline', 'WARN', 'A headline or display box that clips itself sideways (overflow hidden or clip). Large fluid type outgrows its column at some width and the last letter is cut. To mask a rise, clip only the block axis (overflow-x: visible; overflow-y: clip), or prove it with sweep.mjs (rule ink-clipped).', clippedHeadlineTest],
  ['vw-outgrows-column', 'WARN', 'Display type sized by the window keeps growing after the page\'s own column has stopped (its --max, or the width a centred wrapper is held to), so on a wide screen the words outgrow their box. Size display type from its container (cqi, with container-type: inline-size on the column) or with fitText, or lower the clamp\'s top so it is reached by the max width.', vwOutgrowsTest],
  ['tiled-edge', 'WARN', 'A zigzag, scallop or torn edge tiled at a fixed size (diagonal gradients, or a mask that repeats without round). It ends on a half tooth and seams against the box. Make the edge the box\'s own mask with mask-repeat: round (sauce-sections, "Decorative edges").', tiledEdgeTest],
  ['heading-decoration', 'WARN', 'Text decoration on a heading (underline, marker, wave). Keep headings plain.', headingDecoTest],
  ['edge-gap', 'WARN', 'A hairline drawn on ::before or ::after that stops short of the box\'s corners. It reads as a border that does not connect. Draw the edge all the way round: a border, an inset ring on a pseudo-element with inset: 0 and border-radius: inherit, or a gradient border masked to its padding.', edgeGapTest],
  ['edge-mix', 'WARN', 'A see-through border over the box\'s own gradient or picture. It vanishes where the background is bright and shows where it is dark, so the edge looks broken. Mix the border with the ground instead of transparent, or clip the background to padding-box.', edgeMixTest],
  ['side-stripe', 'FAIL', 'Coloured stripe down the side of a card, a row or a callout. It marks a page as made by nobody. Use the ground, a sign, the weight of the words, or a full frame.', sideStripeTest],
  ['gradient-text', 'FAIL', 'Gradient or clipped text. Emphasis comes from size and weight, in one solid ink.', /background-clip\s*:\s*text|-webkit-background-clip\s*:\s*text|\bbg-clip-text\b/gi],
  ['gradient-fill', 'WARN', 'Gradient fill. Flat colour, or a real picture. The exceptions: a neutral scrim over a photograph, and the light on a product moment stage, declared in a property named for it (--stage-light).', gradientFillTest],
  ['shadow-hard', 'FAIL', 'Hard offset shadow: no blur, an offset, a solid colour, on a box or on type (the extruded sticker headline). Never allowed.', shadowTest.bind(null, 'hard')],
  ['shadow-inset-hard', 'WARN', 'Hard edge drawn as a shadow (inset, or a 1px hairline). Use a border or a background so it reads as a rule.', shadowTest.bind(null, 'inset-hard')],
  ['shadow-soft', 'WARN', 'Soft shadow. House rule 15: resting boxes carry none; only a menu, dialog or sticky bar floats.', shadowTest.bind(null, 'soft')],
  ['text-shadow', 'WARN', 'Text shadow. Display type takes no shadow, glow or outline.', textShadowTest],
  ['bounce-curve', 'WARN', 'Overshoot easing (a cubic-bezier with a control point outside 0 to 1). Fine for a spring the visitor pushes; on interface chrome it reads as generated.', bounceTest],
  ['tiny-text', 'WARN', 'Text under 13px, or a label under 12px. Body text is 16px or more on phones.', tinyTextTest],
  ['input-zoom', 'WARN', 'A text field is set under 16px. Phones zoom the whole page in when it takes focus and leave it zoomed. Keep inputs, selects and text areas at 16px or more on touch screens.', inputZoomTest],
  ['tracked-caps', 'WARN', 'Capitals with wide tracking. Keep them to short labels, at a readable size.', trackedCapsTest],
  ['outline-removed', 'WARN', 'Outline removed outside a focus rule. Keep a visible focus state.', outlineTest],
  ['tasteful-font', 'WARN', 'A face from the tasteful default (Bricolage, Manrope, Geist, Satoshi, Newsreader and the rest). Type from the subject\'s world, unless it is the brand\'s real face.', tastefulFontTest],
  ['warm-paper', 'WARN', 'A warm cream ground set by hand: the tasteful default. Take the ground from the world, or deal one (sauce/scripts/deal.mjs).', warmPaperTest],
  ['grain', 'WARN', 'A noise or grain layer over the page. Texture belongs to a material in the picture, not a film over everything.', /<feTurbulence\b|url\([^()]{0,400}\b(?:noise|grain)[\w-]{0,80}\.(?:png|webp|jpe?g|svg|gif)[^)]*\)/gi],
  ['bento', 'WARN', 'A bento grid: tiles spanning two or more cells beside single ones, each a feature. One object from the world holding the items.', bentoTest],
  ['borrowed-skin', 'FAIL', 'A scrollbar skin from another Sauce style. A library skin belongs to its own style; draw this rail from the idea of this site (house rule 8).', borrowedSkinTest],
  ['bracket-label', 'WARN', 'A label in brackets or parentheses ([ Work ], (Services), (04)): a stock section tag. Cut it, or let the heading say it.', />(?<!<t[dh]\b[^<>]*>)\s*[[(]\s*(?!optional\b|required\b|new\b)[A-Za-z0-9][\w ]{0,22}?\s*[\])]\s*</gi],
  ['tasteful-copy', 'WARN', 'Copy from the tasteful default (thoughtfully crafted, no fluff, built for people who, available for work). Say the specific thing.', /\b(?:thoughtfully (?:designed|crafted|made|built)|meticulously (?:crafted|designed)|obsessively (?:crafted|designed)|(?:crafted|made) with (?:care|love|intention)|quietly (?:powerful|confident)|no fluff|without the noise|less,? but better|built for (?:people|teams|those|makers) who|for the curious|feels? like magic|it just works|available for (?:new )?(?:work|projects|commissions)|currently (?:accepting|booking))\b/gi],
];

const PAGE_RULES = [
  ['numbering', 'FAIL', 'Decorative index number: 01, 01 / Work, No. 1, Step 2, Phase 03, F/01, (01), in the words, split across tags or drawn by the stylesheet (house rule 3). Cut it; the heading can stand alone.', (page) => [...numbered(page), ...counterStyles(page)]],
  ['numbering-doubt', 'WARN', 'A number that may be ornament: a trailing "/ 05", "Step 2: ...", numbered headings, a short list padded with zeros. Keep it only where it is the item\'s real position or a real count.', doubtful],
  ['numbering-slash', 'WARN', 'Counter such as "01 / 04" with no control beside it. Keep it only if the sequence carries real information.', counters],
  ...DEVICES.map((rule) => [rule[0], 'WARN', `${rule[1]} ${rule[2]}`, (page) => (page.markup ? device(rule, page) : [])]),
];

const MARKUP = /\.(html?|vue|svelte|astro|jsx|tsx)$/i;

function readPage(file, text) {
  const page = { text, blocks: blocks(text), markup: null, passages: [], holders: new Set(), lang: '' };
  if (!MARKUP.test(file)) return page;
  page.markup = readMarkup(text);
  page.passages = passages(page.markup);
  page.holders = new Set(page.passages.map((p) => p.element));
  page.lang = text.match(/<html\b[^<>]*\blang\s*=\s*["']?([\w-]+)/i)?.[1] || '';
  return page;
}

const PROJECT_RULES = [
  ['no-reduced-motion', 'WARN', 'Motion is present but no prefers-reduced-motion rule exists (house rule 9).'],
  ['no-selection-style', 'WARN', 'Text selection is not themed (::selection). Browser surfaces carry the design (house rule 21).'],
  ['no-focus-visible', 'WARN', 'No :focus-visible style. Every control needs a visible focus state (house rule 21).'],
  ['no-h1', 'WARN', 'A page has no h1. The first screen needs one title that says what this is.'],
  ['many-colours', 'WARN', 'Many colour literals written straight into rules. That is a second palette starting: name them as tokens.'],
  ['ground-body-only', 'WARN', 'The page ground is painted on body and never on html. Before body paints, and past either end of the page, the browser shows its own white or black. Paint the ground on html as well, first thing in the stylesheet.'],
  ['unscanned', 'WARN', 'A file is too large to read, so nothing in it was checked. Ship pictures and data as files of their own.'],
];

const GLYPH_NAMES = new Set(['larr', 'rarr', 'uarr', 'darr', 'harr', 'lArr', 'rArr', 'star', 'starf', 'check', 'checkmark', 'cross']);
function symbolGlyphTest(text) {
  const out = [];
  const re = /[\u2190-\u21FF\u2605\u2606\u2700-\u27BF]|&#x?[0-9a-fA-F]+;|&([a-zA-Z]+);/g;
  let m;
  while ((m = re.exec(text))) {
    const tok = m[0];
    if (tok.length === 1) { out.push({ index: m.index, text: tok }); continue; }
    if (m[1]) { if (GLYPH_NAMES.has(m[1])) out.push({ index: m.index, text: tok }); continue; }
    const code = tok[2] === 'x' || tok[2] === 'X' ? parseInt(tok.slice(3, -1), 16) : parseInt(tok.slice(2, -1), 10);
    if ((code >= 0x2190 && code <= 0x21FF) || code === 0x2605 || code === 0x2606 || (code >= 0x2700 && code <= 0x27BF)) out.push({ index: m.index, text: tok });
  }
  return out;
}

function emojiTest(text) {
  const out = [];
  const re = /\p{Extended_Pictographic}/gu;
  let m;
  while ((m = re.exec(text))) {
    if (m[0] === '\u00A9' || m[0] === '\u00AE' || m[0] === '\u2122') continue;
    out.push({ index: m.index, text: m[0] });
  }
  return out;
}

function defaultFontTest(text) {
  const names = 'Inter|Poppins|Montserrat|Space Grotesk|Instrument Serif|Playfair Display|Fraunces|Syne|Bodoni|Plus Jakarta Sans|Roboto|Open Sans|Lato|Outfit|Sora';
  const out = [];
  const decl = /font-family\s*:([^;{}]*)/gi;
  let m;
  while ((m = decl.exec(text))) {
    const hit = m[1].match(new RegExp(`\\b(${names})\\b`, 'i'));
    if (hit) out.push({ index: m.index, text: hit[1] });
  }
  const url = /family=([A-Za-z+%0-9:@.,;-]+)/g;
  while ((m = url.exec(text))) {
    const hit = m[1].match(new RegExp(`(${names.replace(/ /g, '\\+')})`, 'i'));
    if (hit) out.push({ index: m.index, text: hit[1] });
  }
  return out;
}

function tastefulFontTest(text) {
  const names = 'Bricolage Grotesque|Manrope|Geist(?! Mono)|Satoshi|General Sans|Figtree|Onest|Hanken Grotesk|Instrument Sans|Inter Tight|Urbanist|Newsreader|Gambarino|Clash Display|Cabinet Grotesk';
  const out = [];
  for (const m of text.matchAll(/font-family\s*:([^;{}]*)/gi)) {
    const hit = m[1].match(new RegExp(`\\b(${names})\\b`, 'i'));
    if (hit) out.push({ index: m.index, text: hit[1] });
  }
  for (const m of text.matchAll(/family=([A-Za-z+%0-9:@.,;-]+)/g)) {
    const hit = m[1].match(new RegExp(`(${names.replace(/ /g, '\\+')})`, 'i'));
    if (hit) out.push({ index: m.index, text: hit[1] });
  }
  return out;
}

function warmPaperTest(text) {
  if (/--f-display\s*:|--mat-1\s*:/.test(text)) return [];
  const out = [];
  const seen = new Set();
  for (const m of text.matchAll(/(?:--(?:bg|paper|background|ground|cream|canvas)|(?:html|body|:root)\s*\{[^}]*?background(?:-color)?)\s*:\s*(#[0-9a-f]{6}\b|#[0-9a-f]{3}\b)/gi)) {
    const hex = m[1].toLowerCase();
    if (seen.has(hex)) continue;
    const full = hex.length === 4 ? hex.slice(1).split('').map((c) => c + c).join('') : hex.slice(1);
    const [r, g, b] = [0, 2, 4].map((k) => parseInt(full.slice(k, k + 2), 16) / 255);
    const max = Math.max(r, g, b), min = Math.min(r, g, b), l = (max + min) / 2, d = max - min;
    if (!d) continue;
    const s = d / (1 - Math.abs(2 * l - 1));
    const h = ((max === r ? ((g - b) / d) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4) * 60 + 360) % 360;
    if (h >= 25 && h <= 60 && s >= 0.2 && s <= 0.8 && l >= 0.88 && l <= 0.975) { seen.add(hex); out.push({ index: m.index, text: hex }); }
  }
  return out;
}

function borrowedSkinTest(text) {
  if (!buildStyle) return [];
  const out = [];
  for (const m of text.matchAll(/\bskin\s*:\s*['"]([a-z][a-z-]*)['"]|<[a-z][^<>]*\sdata-skin\s*=\s*["']([a-z][a-z-]*)["']/g)) {
    const skin = m[1] || m[2];
    if (LIBRARY_STYLES.has(skin) && skin !== buildStyle) out.push({ index: m.index, text: m[0] });
  }
  return out;
}

function bentoTest(text) {
  const spans = [...text.matchAll(/\b(?:col|row)-span-[2-6]\b|grid-(?:column|row)(?:-end)?\s*:\s*(?:auto\s*\/\s*)?span\s+[2-6]\b/gi)];
  return spans.length >= 3 ? [{ index: spans[0].index, text: `${spans.length} spanning tiles` }] : [];
}

function tiltTest(text) {
  const out = [];
  for (const b of blocks(text)) {
    if (/rotate\(|rotateZ\(/.test(b.body) && /(?<![a-z])(?:pill|badge|tag|sticker|chip|label|eyebrow|h[1-6])/i.test(b.selector)) {
      out.push({ index: b.index, text: b.selector.slice(0, 60) });
    }
  }
  return out;
}

function clipsSideways(body) {
  let x = 'visible', y = 'visible';
  for (const m of body.matchAll(/(?:^|[;{\s])overflow(-x|-y|-inline|-block)?\s*:\s*([a-z-]+)(?:\s+([a-z-]+))?/gi)) {
    const axis = (m[1] || '').toLowerCase(), a = m[2].toLowerCase(), b = (m[3] || a).toLowerCase();
    if (!axis) { x = a; y = b; } else if (axis === '-x' || axis === '-inline') x = a; else y = a;
  }
  return /^(hidden|clip)$/.test(x) || (x === 'visible' && y === 'hidden');
}

function clippedHeadlineTest(text) {
  const out = [];
  for (const b of blocks(text)) {
    const heading = b.selector.split(',').some((part) => /(^|[\s>+~])h[1-3]\b|\.(display|headline|hero-title|title|wordmark)\b/i.test(part.trim()) && !/\.line\b/.test(part));
    if (heading && clipsSideways(b.body)) out.push({ index: b.index, text: b.selector.slice(0, 60) });
  }
  return out;
}

const GENRE_COPY = /\b(unlock|unleash|supercharge|seamless(?:ly)?|elevate|empower(?:s|ing)?|revolutioni[sz]e|game-changing|cutting-edge|next-gen(?:eration)?|world-class|all-in-one|effortless(?:ly)?|reimagine[ds]?|delve|tapestry|synergy|leverage|streamline|holistic|robust)\b/gi;

function genreCopyTest(text) {
  const prose = blankComments(text);
  const name = (m) => {
    const before = prose[m.index - 1] || '', after = prose[m.index + m[0].length] || '';
    return /[-_.#[/=]/.test(before) || /[-_]/.test(after) || (/["'`]/.test(before) && after === before);
  };
  return [...prose.matchAll(GENRE_COPY)].filter((m) => !name(m)).map((m) => ({ index: m.index, text: m[0] }));
}

function endlessLoopTest(text) {
  const handled = /\[data-offscreen\][^{]*\{[^}]*animation-play-state\s*:\s*paused/i.test(text) && /prefers-reduced-motion\s*:\s*reduce/i.test(text);
  if (handled) return [];
  return [...text.matchAll(/animation\s*:[^;{}]*\binfinite\b|animation-iteration-count\s*:\s*infinite/gi)].map((m) => ({ index: m.index, text: m[0].trim() }));
}

function fontGateEarlyTest(text) {
  const sheet = text.search(/<link\b[^>]*href\s*=\s*["'][^"']*(?:fonts\.googleapis\.com|fonts\.bunny\.net|use\.typekit\.net)[^"']*["'][^>]*>/i);
  if (sheet < 0) return [];
  return [...text.slice(0, sheet).matchAll(/<script\b(?![^>]*\bsrc\s*=)[^>]*>[^<]*document\.fonts\b[^<]*<\/script>/gi)].map((m) => ({ index: m.index, text: m[0] }));
}

function importMapTest(text) {
  const out = [];
  for (const map of text.matchAll(/<script\b[^<>]*type\s*=\s*["']importmap["'][^>]*>([\s\S]*?)<\/script>/gi)) {
    const start = map.index + map[0].indexOf(map[1]);
    for (const m of map[1].matchAll(/"[^"]+"\s*:\s*"([^"]*)"/g)) {
      if (!/^(https?:|\/|\.\.?\/|data:|blob:)/i.test(m[1])) out.push({ index: start + m.index, text: m[0] });
    }
  }
  return out;
}

function idleSpinTest(text) {
  const out = [];
  const spins = new Set();
  for (const m of text.matchAll(/@keyframes\s+([\w-]+)\s*\{((?:[^{}]*\{[^{}]*\})*[^{}]*)\}/g)) {
    if (/rotate[Z]?\(\s*-?(360deg|1turn|6\.28\d*rad)|rotate\s*:\s*-?(360deg|1turn)/i.test(m[2])) spins.add(m[1]);
  }
  for (const m of text.matchAll(/animation(?:-name)?\s*:([^;{}]*)/gi)) {
    const names = m[1].split(/[\s,]+/);
    if (names.some((n) => spins.has(n)) && (/infinite/i.test(m[1]) || /animation-name/i.test(m[0]))) out.push({ index: m.index, text: m[0].trim() });
  }
  for (const m of text.matchAll(/\banimate-spin\b/g)) out.push({ index: m.index, text: m[0] });
  return out;
}

const inPx = (value) => { const m = String(value).trim().match(/^(-?[\d.]+)(rem|px|em)?$/); return m ? parseFloat(m[1]) * (m[2] === 'px' ? 1 : 16) : NaN; };
const NARROWEST_PAGE = 960;
const SMALLEST_DISPLAY = 40;

function columnStops(text, project) {
  const stops = [];
  for (const { selector, body } of blocks(text)) {
    if (!/margin(?:-inline|-left)?\s*:[^;]*\bauto\b/i.test(body)) continue;
    const worn = selector.split(',').some((part) => (part.match(/\.[a-z][\w-]*/gi) || []).every((name) => project.wears(name.slice(1))));
    if (!worn) continue;
    for (const m of body.matchAll(/(?:^|[;\s])(?:max-width|max-inline-size|width|inline-size)\s*:\s*([^;]+)/gi)) {
      for (const [, size, token] of m[1].matchAll(/(?<![\w.-])([\d.]+(?:px|rem))|var\(\s*(--[\w-]+)/g)) stops.push(...(size ? [inPx(size)] : project.tokens.get(token) || []));
    }
  }
  return stops.filter((stop) => stop >= NARROWEST_PAGE);
}

function readColumns(sheets, scripts) {
  const tokens = new Map();
  for (const { text } of sheets) for (const [, name, value] of text.matchAll(/(--[\w-]+)\s*:\s*([\d.]+(?:px|rem))\s*[;}]/g)) tokens.set(name, [...(tokens.get(name) || []), inPx(value)]);
  const pages = [...sheets.filter(({ file }) => !/\.(css|scss|less)$/i.test(file)), ...scripts];
  const worn = new Set();
  for (const { text } of pages) for (const [, quoted] of text.matchAll(/(?:\bclass(?:Name)?\s*=\s*|\bclassList\.(?:add|toggle)\(\s*)\{?\s*(["'`][^"'`<>]*)/g)) for (const name of quoted.slice(1).split(/\s+/)) worn.add(name);
  const wears = (name) => !pages.length || worn.has(name);
  return sheets.map(({ file, text }) => ({ file, stops: columnStops(text, { tokens, wears }) }));
}

function columnStopFor(file) {
  const near = (other) => { const a = dirname(file).split('/'), b = dirname(other).split('/'); let same = 0; while (same < a.length && a[same] === b[same]) same++; return same; };
  const used = columns.filter(({ stops }) => stops.length);
  const best = Math.max(...used.map((entry) => (entry.file === file ? Infinity : near(entry.file))));
  const stops = used.filter((entry) => (entry.file === file ? Infinity : near(entry.file)) === best).flatMap((entry) => entry.stops);
  return stops.length ? Math.max(...stops) : null;
}

function vwOutgrowsTest(text, file) {
  const stop = columnStopFor(file);
  if (!stop) return [];
  const out = [];
  for (const m of text.matchAll(/(?:font-size|--(?:t|size|fs)[\w-]*)\s*:\s*clamp\(\s*([^,]+),\s*(?:([-\d.]+(?:rem|px|em))\s*([+-])\s*)?([\d.]+)vw\s*(?:([+-])\s*([-\d.]+(?:rem|px|em))\s*)?,\s*([^)]+)\)/gi)) {
    const base = m[2] ? inPx(m[2]) * (m[3] === '-' ? -1 : 1) : m[6] ? inPx(m[6]) * (m[5] === '-' ? -1 : 1) : 0;
    const slope = parseFloat(m[4]) / 100, top = inPx(m[7]);
    if (!(slope > 0) || !(top >= SMALLEST_DISPLAY)) continue;
    const reachedAt = (top - base) / slope, growth = (reachedAt - stop) * slope;
    if (growth > top * 0.08) out.push({ index: m.index, text: `${m[0].slice(0, 60)}  the column stops at ${stop}px and this grows until ${Math.round(reachedAt)}px`, whole: true });
  }
  return out;
}

function tiledEdgeTest(text) {
  const out = [];
  for (const b of blocks(text)) {
    const body = b.body.replace(/\s+/g, ' ');
    const diagonal = /(linear|conic)-gradient\(\s*(from\s+)?-?(45|135|225|315)deg/i.test(body) && /repeat-x|background-repeat\s*:\s*repeat\b|\/\s*\d+(\.\d+)?px\s+\d+(\.\d+)?px/i.test(body);
    const mask = /(^|[;\s])(-webkit-)?mask(-image)?\s*:[^;]*url\(/i.test(body) && /repeat-x|mask-repeat\s*:\s*repeat(-x)?\b/i.test(body) && !/\bround\b/i.test(body);
    if (diagonal || mask) out.push({ index: b.index, text: b.selector.slice(0, 60) });
  }
  return out;
}

function headingDecoTest(text) {
  const out = [];
  for (const b of blocks(text)) {
    if (/\bh[1-6]\b/i.test(b.selector) && /text-decoration(-[a-z]+)?\s*:\s*(?!none)/i.test(b.body)) out.push({ index: b.index, text: b.selector.slice(0, 60) });
  }
  return out;
}

function declared(body, prop) {
  return [...body.matchAll(new RegExp(`(?:^|[;\\s])${prop}\\s*:\\s*([^;]+)`, 'gi'))].map((m) => m[1].trim());
}

function edgeGapTest(text) {
  const out = [];
  for (const b of cssBlocks(text)) {
    if (!/::?(before|after)\b/i.test(b.sel)) continue;
    if (!declared(b.body, 'height').some((v) => /^(0?\.5|1|1\.5|2)px$/i.test(v))) continue;
    if (declared(b.body, 'width').length) continue;
    const ys = [...declared(b.body, 'top'), ...declared(b.body, 'bottom'), ...declared(b.body, 'inset').map((v) => v.split(/\s+/)[0])];
    if (!ys.some((v) => /^(0|0px|0%)$/i.test(v))) continue;
    const xs = [];
    for (const v of declared(b.body, 'inset')) { const p = v.split(/\s+/); xs.push(p[1] ?? p[0], p[3] ?? p[1] ?? p[0]); }
    for (const k of ['left', 'right', 'inset-inline', 'inset-inline-start', 'inset-inline-end']) for (const v of declared(b.body, k)) xs.push(...v.split(/\s+/));
    if (xs.some((v) => !/^(0|0px|0%|auto|-.*)$/i.test(v))) out.push({ index: b.index, text: b.sel });
  }
  return out;
}

function edgeMixTest(text) {
  const out = [];
  for (const b of cssBlocks(text)) {
    const borders = [...declared(b.body, 'border'), ...declared(b.body, 'border-color')];
    if (!borders.some((v) => /transparent\s*\)|rgba\(|hsla\(|\/\s*\.?\d*\.?\d+%?\s*\)|#[0-9a-f]{8}\b/i.test(v))) continue;
    const bg = [...declared(b.body, 'background'), ...declared(b.body, 'background-image')].join(' ');
    if (!/gradient\(|url\(|--[\w-]*light/i.test(bg)) continue;
    if (/padding-box/i.test(bg) || declared(b.body, 'background-clip').some((v) => /padding-box/i.test(v))) continue;
    out.push({ index: b.index, text: b.sel });
  }
  return out;
}

function sideStripeTest(text) {
  const out = [];
  const add = (match) => out.push({ index: match.index, text: match[0].trim().slice(0, 80) });
  for (const m of text.matchAll(/border-(left|right|inline-start|inline-end)\s*:\s*(\d+(?:\.\d+)?)px\s+(solid|dashed|dotted|double|groove|ridge)?/gi)) {
    const body = text.slice(text.lastIndexOf('{', m.index) + 1, text.indexOf('}', m.index));
    if (/border-(top|bottom|block-start|block-end)\s*:\s*\d/i.test(body)) continue;
    if (parseFloat(m[2]) >= 2 && !/dashed|dotted/i.test(m[3] || '')) add(m);
  }
  for (const m of text.matchAll(/box-shadow\s*:\s*inset\s+-?[2-9]px\s+0(?:px)?\s+0(?:px)?\s+[^;}]+/gi)) add(m);
  for (const m of text.matchAll(/class(?:Name)?\s*=\s*["'][^"']*\bborder-[lrse]-(?:[248]|\[\d+px\])[^"']*["']/g)) if (!/\bborder-[tb]\b/.test(m[0])) add(m);
  for (const m of text.matchAll(/::?(?:before|after)\s*\{([^{}]{0,1200})\}/gi)) {
    const body = m[1], start = Math.max(text.lastIndexOf('}', m.index), text.lastIndexOf('{', m.index), m.index - 200) + 1;
    if (/rail|scroll|track|thumb|line|spine|axis|cable|wire/i.test(text.slice(start, m.index))) continue;
    if (!/\b(?:left|right|inset-inline-start|inset-inline-end)\s*:\s*0/i.test(body) && !/inset\s*:\s*0(?:px)?\s+(?:auto\s+0(?:px)?\s+-?\d|-?\d[\d.a-z]*\s+0(?:px)?\s+auto)/i.test(body)) continue;
    const full = /inset\s*:/i.test(body) || (/\btop\s*:\s*0/i.test(body) && /\bbottom\s*:\s*0/i.test(body)) || /\bheight\s*:\s*100%/i.test(body);
    const width = body.match(/\bwidth\s*:\s*(\d+(?:\.\d+)?)px/i);
    if (full && width && +width[1] >= 2 && +width[1] <= 8 && /background(?:-color)?\s*:\s*(?!none|transparent)/i.test(body)) add(m);
  }
  return out;
}

function gradientCalls(value) {
  const calls = [];
  const re = /(?:repeating-)?(?:linear|radial|conic)-gradient\(/gi;
  for (const m of value.matchAll(re)) {
    let depth = 0;
    for (let i = m.index + m[0].length - 1; i < value.length; i++) {
      if (value[i] === '(') depth++;
      else if (value[i] === ')' && --depth === 0) { calls.push(value.slice(m.index + m[0].length, i)); break; }
    }
  }
  return calls;
}

function splitTopLevel(list) {
  const parts = [];
  let depth = 0, start = 0;
  for (let i = 0; i < list.length; i++) {
    if (list[i] === '(') depth++;
    else if (list[i] === ')') depth--;
    else if (list[i] === ',' && depth === 0) { parts.push(list.slice(start, i).trim()); start = i + 1; }
  }
  return [...parts, list.slice(start).trim()];
}

const COLOUR = /var\([^()]*(\([^()]*\))?[^()]*\)|(?:rgb|hsl|oklch|oklab|lab|lch|color)a?\([^()]*\)|#[0-9a-f]{3,8}\b|(?<![\w-])(?!to\b|at\b|from\b|in\b|circle\b|ellipse\b|closest|farthest|left\b|right\b|top\b|bottom\b|center\b)[a-z]+(?![\w(-])/gi;

function isPattern(args) {
  const colours = splitTopLevel(args).flatMap((part) => part.match(COLOUR) || []);
  if (colours.length > 1 && new Set(colours.map((c) => c.toLowerCase())).size === 1) return true;
  const stops = splitTopLevel(args).filter((part) => part.match(COLOUR)).map((part) => part.replace(COLOUR, ' ').trim().split(/\s+/).filter(Boolean));
  if (stops.length < 2 || stops.some((stop) => !stop.length)) return false;
  for (let i = 1; i < stops.length; i++) if (stops[i][0] !== stops[i - 1].at(-1)) return false;
  return true;
}

function propertyBefore(text, colon, floor) {
  let end = colon;
  while (end > floor && /\s/.test(text[end - 1])) end--;
  let start = end;
  while (start > floor && /[a-z-]/i.test(text[start - 1])) start--;
  return { start, name: text.slice(start, end) };
}

function gradientFillTest(text) {
  const out = [];
  const breaks = /[;{}]/g;
  let floor = 0;
  for (const m of text.matchAll(/(?:linear|radial|conic)-gradient\(/gi)) {
    if (m.index < floor) continue;
    let from = m.index;
    while (from > floor && !/[;{}]/.test(text[from - 1])) from--;
    breaks.lastIndex = m.index;
    const end = breaks.exec(text)?.index ?? text.length;
    for (let colon = text.indexOf(':', from); colon >= 0 && colon < m.index; colon = text.indexOf(':', colon + 1)) {
      const property = propertyBefore(text, colon, from);
      if (!property.name) continue;
      const value = text.slice(colon + 1, end).trimStart();
      if (!/mask|scrim|overlay|fade|clip|light/i.test(property.name) && !gradientCalls(value).every(isPattern)) out.push({ index: property.start, text: value.slice(0, 60) });
      break;
    }
    floor = end;
  }
  return out;
}

function stripFunctions(v, names, replacement) {
  let out = v;
  for (let guard = 0; guard < 50; guard++) {
    const m = out.match(new RegExp(`\\b(${names})\\(`, 'i'));
    if (!m) break;
    let depth = 0, end = -1;
    for (let i = m.index + m[0].length - 1; i < out.length; i++) {
      if (out[i] === '(') depth++;
      else if (out[i] === ')' && --depth === 0) { end = i; break; }
    }
    if (end < 0) break;
    out = out.slice(0, m.index) + replacement + out.slice(end + 1);
  }
  return out;
}

function parseShadows(value, { split = true } = {}) {
  let v = stripFunctions(value, 'var', 'C');
  v = stripFunctions(v, 'calc|min|max|clamp', '9px');
  v = stripFunctions(v, 'rgba|rgb|hsla|hsl|oklch|oklab|color-mix|color', 'C').replace(/#[0-9a-fA-F]{3,8}\b/g, 'C');
  const parts = split ? v.split(',') : [v];
  const result = [];
  for (const part of parts) {
    const tokens = part.trim().split(/\s+/).filter(Boolean);
    if (!tokens.length || tokens[0] === 'none') continue;
    const inset = tokens.includes('inset');
    const lengths = tokens.filter((t) => /^-?\d*\.?\d+(px|em|rem)?$/.test(t)).map((t) => parseFloat(t));
    if (lengths.length < 2) continue;
    result.push({ inset, x: lengths[0], y: lengths[1], blur: lengths[2] ?? 0, spread: lengths[3] ?? 0 });
  }
  return result;
}

function shadowTest(kind, text) {
  const out = [];
  const decl = kind === 'hard' ? /(box-shadow|text-shadow)\s*:\s*([^;{}]+)/gi : /(box-shadow)\s*:\s*([^;{}]+)/gi;
  let m;
  while ((m = decl.exec(text))) {
    const value = m[2];
    if (/^\s*none\b/i.test(value)) continue;
    if (kind === 'inset-hard' && /\binset\b[^,]*calc\(/i.test(value)) continue;
    const matches = parseShadows(value).some((s) => {
      const offset = s.x !== 0 || s.y !== 0;
      const hairline = Math.max(Math.abs(s.x), Math.abs(s.y)) <= 1 && !s.spread;
      if (/^text/i.test(m[1])) return kind === 'hard' && s.blur === 0 && offset && !hairline;
      if (kind === 'hard') return !s.inset && s.blur === 0 && offset && !hairline;
      if (kind === 'inset-hard') return (s.inset || hairline) && s.blur === 0 && offset;
      return !s.inset && s.blur > 0;
    });
    if (matches) out.push({ index: m.index, text: m[0].slice(0, 80) });
  }
  if (kind === 'hard') {
    const dropDecl = /drop-shadow\(([^()]*)\)/gi;
    while ((m = dropDecl.exec(text))) {
      for (const s of parseShadows(m[1], { split: false })) {
        if (s.blur === 0 && (s.x !== 0 || s.y !== 0)) out.push({ index: m.index, text: m[0].slice(0, 80) });
      }
    }
  }
  return out;
}

function textShadowTest(text) {
  const out = [];
  const re = /text-shadow\s*:\s*(?!none)([^;{}]+)/gi;
  let m;
  while ((m = re.exec(text))) out.push({ index: m.index, text: m[0].slice(0, 80) });
  return out;
}

function bounceTest(text) {
  const out = [];
  const re = /cubic-bezier\(\s*([-\d.]+)\s*,\s*([-\d.]+)\s*,\s*([-\d.]+)\s*,\s*([-\d.]+)\s*\)/gi;
  let m;
  while ((m = re.exec(text))) {
    const y1 = parseFloat(m[2]), y2 = parseFloat(m[4]);
    if (y1 < 0 || y1 > 1 || y2 < 0 || y2 > 1) out.push({ index: m.index, text: m[0] });
  }
  return out;
}

const LABEL = /(?:^|[\s,>+~.-])(?:th|label|legend|axis|tick|unit|key|kbd|badge|tag)\b/i;

function selectorAt(text, index) {
  const open = text.lastIndexOf('{', index);
  return open < 0 ? '' : text.slice(Math.max(text.lastIndexOf('}', open), text.lastIndexOf('{', open - 1), text.lastIndexOf(';', open)) + 1, open);
}

function tinyTextTest(text) {
  const out = [];
  const longhand = /font-size\s*:\s*(\d+(?:\.\d+)?)px/gi;
  const shorthand = /(?<![\w-])font\s*:\s*(?:[a-z-]+\s+|\d{3}\s+)*(\d+(?:\.\d+)?)px\s*(?:\/|\s)/gi;
  for (const re of [longhand, shorthand]) {
    for (const m of text.matchAll(re)) if (parseFloat(m[1]) < (LABEL.test(selectorAt(text, m.index)) ? 12 : 13)) out.push({ index: m.index, text: m[0].trim() });
  }
  return out;
}

function inputZoomTest(text) {
  const out = [];
  for (const b of cssBlocks(text)) {
    if (!/(^|[\s,>+~(])(input|select|textarea)\b/i.test(b.sel) || /::?placeholder/i.test(b.sel)) continue;
    for (const v of declared(b.body, 'font-size')) {
      const m = v.match(/^(\d*\.?\d+)(px|rem)\b/i);
      if (m && parseFloat(m[1]) < (m[2].toLowerCase() === 'px' ? 16 : 1)) out.push({ index: b.index, text: `${b.sel.slice(0, 50)} font-size: ${v}` });
    }
  }
  return out;
}

function trackedCapsTest(text) {
  const out = [];
  for (const b of blocks(text)) {
    if (!/text-transform\s*:\s*uppercase/i.test(b.body)) continue;
    const ls = b.body.match(/letter-spacing\s*:\s*(\d*\.?\d+)em/i);
    if (ls && parseFloat(ls[1]) >= 0.08) out.push({ index: b.index, text: b.selector.slice(0, 60) });
  }
  return out;
}

function outlineTest(text) {
  const out = [];
  const all = blocks(text);
  const focused = all.filter((b) => /:focus/i.test(b.selector)).flatMap((b) => b.selector.split(',').map((x) => x.trim().replace(/:focus(-visible|-within)?.*$/i, '')));
  for (const b of all) {
    if (!/outline\s*:\s*(none|0)(?![\w-])/i.test(b.body) || /focus/i.test(b.selector)) continue;
    if (b.selector.split(',').every((x) => focused.includes(x.trim()))) continue;
    out.push({ index: b.index, text: b.selector.slice(0, 60) });
  }
  return out;
}

function clip(s, n = 90) {
  const one = s.replace(/\s+/g, ' ').trim();
  return one.length > n ? one.slice(0, n - 1) + '...' : one;
}

function walk(p, files, explicit = true) {
  let st;
  try { st = statSync(p); } catch { return; }
  if (st.isDirectory()) {
    for (const f of readdirSync(p)) if (!SKIP_DIRS.has(f) && !f.startsWith('.') && !ARCHIVE.test(f)) walk(join(p, f), files, false);
  } else if (EXT.has(extname(p)) && !/\.min\./.test(basename(p))) {
    if (!explicit && (/\.mdx?$/i.test(p) || /\.test\.[cm]?[jt]sx?$/i.test(p))) return;
    if (st.size <= MAX_BYTES) files.push(p); else unscanned.push(p);
  }
}

function usage(code) {
  if (code) process.stderr.write('usage: node slop.mjs <file or folder>... [--json] [--list] [--only id,id] [--max 200]   (--help for more)\n');
  else console.log(HELP);
  process.exit(code);
}

const argv = process.argv.slice(2);
if (argv.includes('-h') || argv.includes('--help')) usage(0);
if (argv.includes('--list')) {
  for (const [id, level, desc] of LINE_RULES) console.log(`${level}  ${id.padEnd(20)} ${desc}`);
  for (const [id, level, desc] of [...PAGE_RULES, ...PROJECT_RULES]) console.log(`${level}  ${id.padEnd(20)} ${desc}`);
  process.exit(0);
}
const asJson = argv.includes('--json');
const onlyIdx = argv.indexOf('--only');
const only = onlyIdx >= 0 ? new Set((argv[onlyIdx + 1] || '').split(',').filter(Boolean)) : null;
const maxIdx = argv.indexOf('--max');
const maxShow = maxIdx >= 0 ? parseInt(argv[maxIdx + 1], 10) : 200;
const skipValues = new Set([onlyIdx, maxIdx].filter((i) => i >= 0).map((i) => i + 1));
const roots = argv.filter((a, i) => !a.startsWith('--') && !skipValues.has(i));
if (!roots.length) usage(2);
for (const r of roots) {
  let dir = resolve(r);
  if (existsSync(dir) && !statSync(dir).isDirectory()) dir = dirname(dir);
  for (let up = 0; up < 4 && !buildRecord; up++, dir = dirname(dir)) {
    const record = join(dir, '.sauce', 'build.json');
    if (existsSync(record)) { try { buildRecord = JSON.parse(readFileSync(record, 'utf8')); buildStyle = buildRecord.style || null; } catch {} }
  }
}

const files = [], unscanned = [];
for (const r of roots) {
  try { statSync(resolve(r)); } catch { process.stderr.write(`not found: ${r}\n`); process.exit(2); }
  walk(resolve(r), files);
}
if (!files.length && !unscanned.length) { process.stderr.write('no source files found\n'); process.exit(2); }

const GROUND_RULE = /(?:^|[}\s,;])((?:html|:root|body)\b[^{}]{0,400})\{([^{}]*)\}/g;

function noteGrounds(css) {
  for (const [, selector, body] of css.matchAll(GROUND_RULE)) {
    if (!/\bbackground(?:-color)?\s*:(?!\s*(?:transparent|none)\s*(?:[;!]|$))/i.test(body)) continue;
    const parts = selector.split(',').map((part) => part.trim());
    if (parts.some((part) => /^body(?:[.#:[][^\s>+~]*)?$/i.test(part))) hasBodyGround = true;
    if (parts.some((part) => /^(?:html|:root)(?:[.#:[][^\s>+~]*)?$/i.test(part))) hasHtmlGround = true;
  }
}

const findings = [];
const reading = (wanted) => files.filter((file) => wanted.test(file)).map((file) => ({ file, text: settle(readFileSync(file, 'utf8')) }));
const columns = !only || only.has('vw-outgrows-column') ? readColumns(reading(/\.(css|scss|less|html?|vue|svelte|astro)$/i), reading(/\.(js|mjs|jsx|ts|tsx)$/i)) : [];
const hexLiterals = new Set(), drawnAttributes = new Set(), attributeHits = [];
let hasBodyGround = false, hasHtmlGround = false;
let hasMotion = false, hasReduced = false, hasSelection = false, hasFocusVisible = false, hasH1 = false, hasHtml = false, hasCss = false;

for (const file of files) {
  const text = settle(readFileSync(file, 'utf8'));
  const starts = lineStarts(text);
  const rel = file.replace(process.cwd() + '/', '');
  const note = (id, level, h) => findings.push({ id, level, file: rel, line: lineOf(starts, h.index), match: h.whole ? h.text : clip(h.text) });
  const ext = extname(file);
  const isTokenFile = /tokens?\.(css|scss|less)$/i.test(file);
  const isCss = /\.(css|scss|less)$/i.test(file) || /<style[\s>]/i.test(text);
  const isHtml = /\.(html?|astro|svelte|vue|jsx|tsx)$/i.test(ext);
  if (isCss) hasCss = true;
  if (isHtml) hasHtml = true;
  if (/<h1[\s>]|<h1\b/i.test(text)) hasH1 = true;
  if (/@keyframes|\btransition\s*:|\banimation\s*:|\.animate\(|requestAnimationFrame|data-reveal/i.test(text)) hasMotion = true;
  if (/prefers-reduced-motion/i.test(text)) hasReduced = true;
  if (/::selection/i.test(text)) hasSelection = true;
  if (/:focus-visible/i.test(text)) hasFocusVisible = true;
  if (isCss) noteGrounds(text);
  if (isCss && !isTokenFile) for (const m of text.replace(/--[\w-]+\s*:\s*#[0-9a-f]{3,8}\b/gi, '').matchAll(/#[0-9a-fA-F]{6}\b|#[0-9a-fA-F]{3}\b/g)) hexLiterals.add(m[0].toLowerCase());

  for (const [id, level, , test] of LINE_RULES) {
    if (only && !only.has(id)) continue;
    let hits;
    if (test instanceof RegExp) {
      hits = [];
      for (const m of text.matchAll(test)) hits.push({ index: m.index, text: m[0] });
    } else {
      hits = test(text, file);
    }
    for (const h of hits) note(id, level, h);
  }
  const page = readPage(file, text);
  for (const [id, level, , test] of PAGE_RULES) if (!only || only.has(id)) for (const h of test(page)) note(id, level, h);
  for (const [, name] of text.matchAll(/\battr\(\s*(data-[\w-]+)/gi)) drawnAttributes.add(name.toLowerCase());
  for (const h of attributeNumbers(page)) attributeHits.push({ ...h, file: rel, line: lineOf(starts, h.index) });
}
if (!only || only.has('numbering')) for (const h of attributeHits) if (drawnAttributes.has(h.name)) findings.push({ id: 'numbering', level: 'FAIL', file: h.file, line: h.line, match: h.text });

const linkedSheets = new Set();
for (const file of files) {
  if (!/\.html?$/i.test(file)) continue;
  for (const m of readFileSync(file, 'utf8').matchAll(/<link\b[^>]*\brel\s*=\s*["']?stylesheet[^>]*>/gi)) {
    const href = m[0].match(/\bhref\s*=\s*["']([^"'#?]+)/i)?.[1];
    if (!href || /^[a-z][a-z0-9+.-]*:|^\/\//i.test(href)) continue;
    const sheet = resolve(dirname(file), href);
    if (!files.includes(sheet) && existsSync(sheet) && statSync(sheet).size <= MAX_BYTES) linkedSheets.add(sheet);
  }
}
for (const sheet of linkedSheets) {
  const css = readFileSync(sheet, 'utf8');
  if (/::selection/i.test(css)) hasSelection = true;
  if (/:focus-visible/i.test(css)) hasFocusVisible = true;
  if (/prefers-reduced-motion/i.test(css)) hasReduced = true;
  noteGrounds(css);
}

const projectHits = {
  'no-reduced-motion': hasMotion && !hasReduced,
  'no-selection-style': hasCss && !hasSelection,
  'no-focus-visible': hasCss && !hasFocusVisible,
  'no-h1': hasHtml && !hasH1,
  'many-colours': hexLiterals.size > 8,
  'ground-body-only': hasBodyGround && !hasHtmlGround,
  unscanned: unscanned.length > 0,
};
for (const [id, level, desc] of PROJECT_RULES) {
  if (only && !only.has(id)) continue;
  if (projectHits[id]) {
    const detail = id === 'many-colours' ? `${hexLiterals.size} distinct hex colours written straight into rules` : id === 'unscanned' ? unscanned.map((f) => basename(f)).join(', ') : '';
    findings.push({ id, level, file: '(project)', line: 0, match: detail || desc, desc });
  }
}

const ASK_RULES = {
  'ask-unplaced': 'An ask in the brief has no place on the page (data-ask).',
  'ask-medium': 'An ask to hear, see, try, book or compare is answered only in words.',
  'ask-unexplained': 'An ask marked as not met has no reason.',
  'ask-unknown': 'A data-ask on the page names no ask in .sauce/build.json.',
};
if (buildRecord?.asks && hasHtml) {
  const pages = files.filter((f) => /\.html?$/i.test(f)).map((f) => ({ file: f.replace(process.cwd() + '/', ''), html: settle(readFileSync(f, 'utf8')) }));
  for (const f of fit(buildRecord.asks, pages)) {
    if (only && !only.has(f.id)) continue;
    findings.push({ id: f.id, level: f.level, file: f.file || '(brief)', line: f.line || 0, match: f.msg });
  }
}

const counts = { FAIL: 0, WARN: 0 };
for (const f of findings) counts[f.level]++;
const shown = findings.slice(0, maxShow);

if (asJson) {
  process.stdout.write(JSON.stringify({ files: files.length, counts, findings }, null, 2) + '\n');
} else {
  const desc = { ...Object.fromEntries([...LINE_RULES, ...PAGE_RULES, ...PROJECT_RULES].map((r) => [r[0], r[2]])), ...ASK_RULES };
  for (const f of shown) {
    const where = f.line ? `${f.file}:${f.line}` : f.file;
    process.stdout.write(`${f.level}  ${where}  [${f.id}]  ${f.match}\n`);
  }
  if (findings.length > shown.length) process.stdout.write(`... ${findings.length - shown.length} more (raise --max)\n`);
  const byId = {};
  for (const f of findings) byId[f.id] = (byId[f.id] || 0) + 1;
  if (findings.length) {
    process.stdout.write('\nBy rule:\n');
    for (const [id, n] of Object.entries(byId).sort((a, b) => b[1] - a[1])) process.stdout.write(`  ${n.toString().padStart(4)}  ${id}  ${desc[id] || ''}\n`);
  }
  process.stdout.write(`\n${files.length} files, ${counts.FAIL} FAIL, ${counts.WARN} WARN\n`);
}
process.exit(counts.FAIL ? 1 : 0);
