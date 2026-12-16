#!/usr/bin/env node
import { spawn } from 'node:child_process';
import fs from 'node:fs/promises';
import fss from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { fileURLToPath, pathToFileURL } from 'node:url';

const HELP = `sauce-recipe: taste a reference and write down its recipe, check the Sauce style written
from it, and set the two side by side on a tasting board. Node 22+ (built-in WebSocket); no
packages. Talks to Chrome over the DevTools protocol directly.

  node recipe.mjs taste <url | page.html | picture.png> [--name kiln-log] [--out .sauce/recipe]
                        [--wait 1500] [--chrome PATH] [--chrome-arg FLAG]
      A page: measures it at 1440 x 900 and 390 x 844 (grounds by the area they cover, inks and
      faces by how much text they set, corners, lines, depth, spacing and motion) and saves the
      first screen, a few screens down the page and the phone. A picture: its palette by area.
      Writes <out>/<name>/digest.md, digest.json and the screenshots. Consent banners are hidden,
      never accepted.

  node recipe.mjs check <style folder>
      Checks a style written from the recipe: every file of the template, no WRITE: left, every
      shared role in both themes, the contrast pairs, no default face, and a finished kit.json.
      Exit code 1 when anything fails.

  node recipe.mjs board <style folder> --taste <taste folder> [--out <taste folder>/board.html]
      The tasting board: the reference beside the style drawn with its own tokens, in light and
      dark, and the recipe against the style role by role. Writes board.html and board.tokens.css.`;

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const PICTURE = /\.(png|jpe?g|webp|gif|avif)$/i;
const DEFAULT_FACES = /^(inter|poppins|playfair|playfair display|space grotesk|syne|instrument serif)$/i;
const MONO = /mono|code|courier|consolas|menlo|monaco/i;
const TASTEFUL = /^(bricolage grotesque|manrope|geist|satoshi|general sans|figtree|onest|hanken grotesk|instrument sans|inter tight|urbanist|newsreader|gambarino|clash display|cabinet grotesk)$/i;
const STYLE_FILES = ['STYLE.md', 'tokens.css', 'kit.json', 'assets.json', 'art-style.txt', 'comp-style.txt'];
const PALETTE_ROLES = ['--bg', '--bg-2', '--bg-3', '--ink', '--ink-2', '--ink-3', '--rule', '--rule-soft', '--accent', '--on-accent', '--accent-ink', '--focus',
  '--mat-1', '--mat-2', '--mat-3', '--mat-4', '--mat-5', '--mat-6'];
const SHARED_ROLES = ['--f-display', '--f-text', '--f-data', '--display-settings', '--display-weight', '--display-case', '--display-track',
  '--t--1', '--t-0', '--t-1', '--t-2', '--t-3', '--t-4', '--lh-tight', '--lh-text', '--gutter', '--max', '--section', '--radius', '--rule-w', '--hair',
  '--ease-out', '--ease-in', '--ease-io', '--dur-1', '--dur-2', '--dur-3', '--dur-4'];
const PAIRS = [['--ink', '--bg', 4.5], ['--ink-2', '--bg', 4.5], ['--ink-3', '--bg', 4.5], ['--ink', '--bg-2', 4.5], ['--ink', '--bg-3', 4.5],
  ['--accent-ink', '--bg', 4.5], ['--on-accent', '--accent', 4.5], ['--focus', '--bg', 3], ['--rule', '--bg', 3]];

export function rgbOf(hex) {
  const h = hex.replace('#', '');
  const full = h.length === 3 ? [...h].map((c) => c + c).join('') : h;
  return [0, 2, 4].map((i) => parseInt(full.slice(i, i + 2), 16));
}

const toHex = (rgb) => '#' + rgb.map((v) => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, '0')).join('').toUpperCase();
const linear = (v) => { const c = v / 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; };
const luminance = (hex) => { const [r, g, b] = rgbOf(hex).map(linear); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
const isHex = (v) => /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(String(v ?? '').trim());

export function contrast(a, b) {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

export function oklab(hex) {
  const [r, g, b] = rgbOf(hex).map(linear);
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  return [0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s, 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s];
}

const chroma = (hex) => { const [, a, b] = oklab(hex); return Math.hypot(a, b); };
export const apart = (x, y) => { const p = oklab(x); const q = oklab(y); return Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]); };

export function palette(pixels, k = 8, rounds = 12) {
  if (!pixels.length) return [];
  const light = (p) => 0.299 * p[0] + 0.587 * p[1] + 0.114 * p[2];
  const sorted = [...pixels].sort((p, q) => light(p) - light(q));
  let centres = Array.from({ length: Math.min(k, sorted.length) }, (_, i) => [...sorted[Math.floor(((i + 0.5) * sorted.length) / Math.min(k, sorted.length))]]);
  let sums = [];
  for (let round = 0; round < rounds; round++) {
    sums = centres.map(() => [0, 0, 0, 0]);
    for (const p of pixels) {
      let best = 0;
      let nearest = Infinity;
      centres.forEach((c, i) => {
        const d = (p[0] - c[0]) ** 2 + (p[1] - c[1]) ** 2 + (p[2] - c[2]) ** 2;
        if (d < nearest) { nearest = d; best = i; }
      });
      const s = sums[best];
      s[0] += p[0]; s[1] += p[1]; s[2] += p[2]; s[3] += 1;
    }
    centres = sums.map((s, i) => (s[3] ? [s[0] / s[3], s[1] / s[3], s[2] / s[3]] : centres[i]));
  }
  const groups = centres.map((c, i) => ({ c, n: sums[i][3] })).filter((g) => g.n).sort((a, b) => b.n - a.n);
  const kept = [];
  for (const g of groups) {
    const twin = kept.find((m) => Math.hypot(m.c[0] - g.c[0], m.c[1] - g.c[1], m.c[2] - g.c[2]) < 20);
    if (twin) {
      const n = twin.n + g.n;
      twin.c = twin.c.map((v, i) => (v * twin.n + g.c[i] * g.n) / n);
      twin.n = n;
    } else kept.push({ ...g });
  }
  return kept.sort((a, b) => b.n - a.n).map((g) => ({ color: toHex(g.c), share: +(g.n / pixels.length).toFixed(3) }));
}

const ranked = (pairs, limit, key = 'key') => {
  const total = pairs.reduce((sum, [, n]) => sum + n, 0) || 1;
  return pairs.sort((a, b) => b[1] - a[1]).slice(0, limit).map(([k, n]) => ({ [key]: k, n: Math.round(n), share: +(n / total).toFixed(3) }));
};

const MEASURE = `(() => {
  const cv = document.createElement('canvas'); cv.width = cv.height = 1;
  const cx = cv.getContext('2d', { willReadFrequently: true });
  const memo = new Map();
  const hex = (c) => {
    if (memo.has(c)) return memo.get(c);
    cx.clearRect(0, 0, 1, 1); cx.fillStyle = '#000'; cx.fillStyle = c; cx.fillRect(0, 0, 1, 1);
    const [r, g, b, a] = cx.getImageData(0, 0, 1, 1).data;
    const v = a < 128 ? null : '#' + [r, g, b].map((x) => x.toString(16).padStart(2, '0')).join('').toUpperCase();
    memo.set(c, v); return v;
  };
  const add = (m, k, n = 1) => { if (k !== null && k !== undefined && k !== '') m.set(k, (m.get(k) || 0) + n); };
  const shown = (cs) => cs.display !== 'none' && cs.visibility !== 'hidden' && +cs.opacity > 0.05;
  const faces = new Map(), families = new Map(), inks = new Map(), sizes = new Map();
  const walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let t = walk.nextNode(); t; t = walk.nextNode()) {
    const n = t.textContent.replace(/\\s+/g, '').length;
    const el = t.parentElement;
    if (!n || !el) continue;
    const cs = getComputedStyle(el);
    const r = el.getBoundingClientRect();
    if (!shown(cs) || !r.width || !r.height) continue;
    const size = parseFloat(cs.fontSize);
    const family = cs.fontFamily.split(',')[0].replace(/["']/g, '').trim();
    const lead = cs.lineHeight === 'normal' ? 'normal' : +(parseFloat(cs.lineHeight) / size).toFixed(2);
    const track = cs.letterSpacing === 'normal' ? 0 : +(parseFloat(cs.letterSpacing) / size).toFixed(3);
    add(faces, JSON.stringify({ family, weight: +cs.fontWeight, style: cs.fontStyle, size, lead, track, case: cs.textTransform }), n);
    add(families, family, n);
    add(sizes, size, n);
    add(inks, hex(cs.color), n);
  }
  const radii = new Map(), borders = new Map(), shadows = new Map(), spacing = new Map(), moves = new Map();
  for (const el of document.body.querySelectorAll('*')) {
    const cs = getComputedStyle(el);
    if (!shown(cs)) continue;
    const r = el.getBoundingClientRect();
    if (r.width < 2 || r.height < 2) continue;
    const filled = hex(cs.backgroundColor) || cs.backgroundImage !== 'none' || /^(IMG|VIDEO|CANVAS|PICTURE)$/.test(el.tagName);
    let edged = false;
    for (const side of ['Top', 'Right', 'Bottom', 'Left']) {
      const w = parseFloat(cs['border' + side + 'Width']);
      const c = w > 0 && cs['border' + side + 'Style'] !== 'none' && hex(cs['border' + side + 'Color']);
      if (c) { edged = true; add(borders, w + 'px ' + c, side === 'Top' || side === 'Bottom' ? r.width : r.height); }
    }
    if (filled || edged) {
      const rad = parseFloat(cs.borderTopLeftRadius) || 0;
      add(radii, rad >= Math.min(r.width, r.height) / 2 - 0.5 && rad > 0 ? 'round' : Math.round(rad) + 'px');
    }
    if (cs.boxShadow !== 'none') add(shadows, cs.boxShadow.replace(/rgba?\\([^)]*\\)/g, (c) => hex(c) || 'clear'));
    for (const p of ['paddingTop', 'paddingRight', 'paddingBottom', 'paddingLeft', 'marginTop', 'marginBottom', 'rowGap', 'columnGap']) {
      const v = Math.round(parseFloat(cs[p]));
      if (v > 0) add(spacing, v);
    }
    const durs = cs.transitionDuration.split(',').map((d) => parseFloat(d) * (d.includes('ms') ? 1 : 1000));
    const eases = cs.transitionTimingFunction.split(/,(?![^(]*\\))/).map((e) => e.trim());
    durs.forEach((d, i) => { if (d > 0) add(moves, Math.round(d) + 'ms ' + (eases[i] || eases[0])); });
  }
  const running = document.getAnimations().map((a) => {
    const t = a.effect?.getTiming?.() || {};
    return { name: a.animationName || a.constructor.name, duration: Math.round(+t.duration || 0), easing: t.easing || 'linear', loops: t.iterations === Infinity ? 'forever' : t.iterations };
  });
  const keyframes = new Set();
  let reduced = false;
  for (const sheet of document.styleSheets) {
    try {
      for (const rule of sheet.cssRules) {
        if (rule.type === CSSRule.KEYFRAMES_RULE) keyframes.add(rule.name);
        if (/prefers-reduced-motion/.test(rule.conditionText || '')) reduced = true;
      }
    } catch (e) {}
  }
  const used = new Set(running.map((a) => a.name));
  const screen = innerWidth * innerHeight;
  let heavy = 0;
  for (const el of document.querySelectorAll('canvas, video, iframe')) {
    const r = el.getBoundingClientRect();
    heavy += Math.max(0, Math.min(r.right, innerWidth) - Math.max(r.left, 0)) * Math.max(0, Math.min(r.bottom, innerHeight) - Math.max(r.top, 0));
  }
  const loaded = [...new Set([...document.fonts].filter((f) => f.status === 'loaded').map((f) => f.family.replace(/["']/g, '')))];
  return {
    title: document.title,
    height: document.documentElement.scrollHeight,
    faces: [...faces], families: [...families], inks: [...inks], sizes: [...sizes],
    radii: [...radii], borders: [...borders], shadows: [...shadows], spacing: [...spacing], moves: [...moves],
    running: running.slice(0, 24), keyframes: [...keyframes], unused: [...keyframes].filter((k) => !used.has(k)), reduced,
    heavy: +(Math.min(heavy, screen) / screen).toFixed(3), loaded,
    pictures: [...document.images].filter((i) => i.naturalWidth > 0).length,
  };
})()`;

const GROUNDS = `(() => {
  const cv = document.createElement('canvas'); cv.width = cv.height = 1;
  const cx = cv.getContext('2d', { willReadFrequently: true });
  const hex = (c) => {
    cx.clearRect(0, 0, 1, 1); cx.fillStyle = '#000'; cx.fillStyle = c; cx.fillRect(0, 0, 1, 1);
    const [r, g, b, a] = cx.getImageData(0, 0, 1, 1).data;
    return a < 128 ? null : '#' + [r, g, b].map((x) => x.toString(16).padStart(2, '0')).join('').toUpperCase();
  };
  const seen = new Map();
  for (let y = 0; y < 30; y++) for (let x = 0; x < 48; x++) {
    let el = document.elementFromPoint((x + 0.5) * innerWidth / 48, (y + 0.5) * innerHeight / 30);
    let ground = null;
    while (el && !ground) {
      const cs = getComputedStyle(el);
      if (/^(IMG|VIDEO|CANVAS|PICTURE|svg)$/.test(el.tagName) || /url\\(/.test(cs.backgroundImage)) ground = 'picture';
      else if (/gradient/.test(cs.backgroundImage)) ground = 'gradient';
      else ground = hex(cs.backgroundColor);
      el = el.parentElement;
    }
    ground ||= '#FFFFFF';
    seen.set(ground, (seen.get(ground) || 0) + 1);
  }
  return [...seen];
})()`;

const PHONE = `(() => {
  let top = { size: 0 }, body = new Map();
  const walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let t = walk.nextNode(); t; t = walk.nextNode()) {
    const n = t.textContent.replace(/\\s+/g, '').length;
    const el = t.parentElement;
    if (!n || !el || !el.getClientRects().length) continue;
    const cs = getComputedStyle(el);
    if (cs.display === 'none' || cs.visibility === 'hidden') continue;
    const size = parseFloat(cs.fontSize);
    if (n >= 3 && size > top.size) top = { size, family: cs.fontFamily.split(',')[0].replace(/["']/g, '').trim() };
    body.set(size, (body.get(size) || 0) + n);
  }
  const text = [...body].sort((a, b) => b[1] - a[1])[0]?.[0] ?? 0;
  return { largest: top, text, sideways: document.documentElement.scrollWidth > innerWidth + 1 };
})()`;

const HIDE_CONSENT = `(() => {
  let hidden = 0;
  for (const el of document.querySelectorAll('body *')) {
    const cs = getComputedStyle(el);
    if (!/fixed|sticky/.test(cs.position) && el.getAttribute('role') !== 'dialog') continue;
    if (!/cookie|consent|privacy|gdpr|tracking/i.test(el.textContent || '')) continue;
    if ((el.textContent || '').length > 3000) continue;
    el.style.setProperty('display', 'none', 'important');
    hidden++;
  }
  if (hidden) for (const el of [document.documentElement, document.body]) el.style.setProperty('overflow', 'auto', 'important');
  return hidden;
})()`;

const PIXELS = (data) => `(async () => {
  const img = new Image(); img.src = ${JSON.stringify(data)}; await img.decode();
  const scale = Math.min(1, 160 / Math.max(img.naturalWidth, img.naturalHeight));
  const w = Math.max(1, Math.round(img.naturalWidth * scale)), h = Math.max(1, Math.round(img.naturalHeight * scale));
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
  const cx = cv.getContext('2d'); cx.drawImage(img, 0, 0, w, h);
  const d = cx.getImageData(0, 0, w, h).data, px = [];
  for (let i = 0; i < d.length; i += 4) if (d[i + 3] > 127) px.push([d[i], d[i + 1], d[i + 2]]);
  return { width: img.naturalWidth, height: img.naturalHeight, pixels: px };
})()`;

export function proposeRoles(d) {
  const notes = [];
  const grounds = (d.kind === 'page' ? d.grounds : d.palette).filter((g) => isHex(g.color));
  const inks = d.kind === 'page' ? d.inks.filter((i) => isHex(i.color)) : d.palette;
  const bg = grounds[0]?.color;
  if (!bg) return { roles: {}, notes: ['No flat ground was measured: the reference is a picture or a gradient all the way down. Take the ground from its darkest or lightest field.'] };
  const steps = grounds.slice(1).filter((g) => Math.abs(oklab(g.color)[0] - oklab(bg)[0]) < 0.12 && apart(g.color, bg) > 0.01).map((g) => g.color);
  const readable = inks.filter((i) => i.color !== bg && i.share >= 0.02 && contrast(i.color, bg) >= 4.5);
  const neutral = readable.filter((i) => chroma(i.color) < 0.05);
  const byStrength = (neutral.length ? neutral : readable).sort((x, y) => contrast(y.color, bg) - contrast(x.color, bg));
  const ink = byStrength[0]?.color;
  if (!ink) notes.push('No ink reaches 4.5:1 on the ground. Darken or lighten the main text colour until it does.');
  const quiet = ink ? byStrength.slice(1).filter((i) => apart(i.color, ink) > 0.03).map((i) => i.color) : [];
  const chromatic = [...grounds, ...inks, ...(d.borders ?? []).map((b) => ({ color: b.key?.split(' ')[1], share: b.share }))]
    .filter((c) => isHex(c.color) && chroma(c.color) >= 0.045 && apart(c.color, bg) > 0.08 && (!ink || apart(c.color, ink) > 0.08));
  const accent = chromatic.sort((a, b) => b.share * chroma(b.color) - a.share * chroma(a.color))[0]?.color;
  if (!accent) notes.push('No colour stands apart from the ground and the ink. The accent is yours to take from the world of the subject.');
  const rule = (d.borders ?? []).map((b) => b.key.split(' ')).find(([, c]) => isHex(c));
  const roles = { '--bg': bg, '--bg-2': steps[0] ?? null, '--bg-3': steps[1] ?? null, '--ink': ink ?? null, '--ink-2': quiet[0] ?? null, '--ink-3': quiet[1] ?? null,
    '--rule': rule?.[1] ?? null, '--rule-w': rule?.[0] ?? null, '--accent': accent ?? null };
  if (accent) {
    roles['--on-accent'] = [bg, ink].filter(Boolean).sort((a, b) => contrast(b, accent) - contrast(a, accent))[0];
    roles['--accent-ink'] = contrast(accent, bg) >= 4.5 ? accent : ink ?? null;
  }
  if (d.kind === 'page') {
    const faces = d.faces ?? [];
    const display = [...faces].filter((f) => f.chars >= 3).sort((a, b) => b.size - a.size)[0];
    const text = d.families?.[0]?.key;
    const data = d.families?.find((f) => MONO.test(f.key))?.key;
    Object.assign(roles, { '--f-display': display?.family ?? null, '--f-text': text ?? null, '--f-data': data ?? null,
      '--display-weight': display?.weight ?? null, '--display-case': display?.case ?? null, '--display-track': display ? `${display.track}em` : null,
      '--lh-tight': display?.lead ?? null, '--lh-text': faces.find((f) => f.family === text)?.lead ?? null,
      '--radius': d.radii?.[0]?.key ?? null, '--dur-2': d.moves?.[0]?.key.split(' ')[0] ?? null, '--ease-out': d.moves?.[0]?.key.split(' ').slice(1).join(' ') ?? null });
    for (const face of new Set([roles['--f-display'], roles['--f-text']])) {
      if (face && DEFAULT_FACES.test(face)) notes.push(`${face} is a face Sauce never sets as a default. Take the nearest open face with the same build and the same job.`);
      else if (face && TASTEFUL.test(face)) notes.push(`${face} is one of the tasteful defaults the critique scan flags. Keep it only if it is the brand's real face; otherwise take type from the subject's world.`);
    }
    if (d.loaded && roles['--f-text'] && !d.loaded.includes(roles['--f-text'])) notes.push(`${roles['--f-text']} did not load as a web font here: it is a system face or a fallback. Name the face the brand means, or choose one.`);
  }
  for (const [role, value] of Object.entries(roles)) if (value === null) notes.push(`${role} was not measured; write it from the rest of the recipe.`);
  return { roles, notes };
}

const pct = (share) => `${Math.round(share * 1000) / 10}%`;
const cell = (v) => String(v ?? '').replace(/\|/g, '/');

export function digestMarkdown(d) {
  const lines = [`# Recipe: ${d.title || d.source}`, '', `Tasted ${d.source} on ${d.tasted}${d.kind === 'page' ? ' at 1440 x 900 and 390 x 844' : ''}.`, ''];
  const table = (head, rows) => { if (!rows.length) return; lines.push(`| ${head.join(' | ')} |`, `|${head.map(() => '---').join('|')}|`, ...rows.map((r) => `| ${r.map(cell).join(' | ')} |`), ''); };
  if (d.kind === 'picture') {
    lines.push('## Palette by area', '');
    table(['Share', 'Colour'], d.palette.map((p) => [pct(p.share), p.color]));
  } else {
    lines.push('## Grounds by area', '');
    table(['Share', 'Ground'], d.grounds.map((g) => [pct(g.share), g.color]));
    lines.push('## Inks by text set', '');
    table(['Share', 'Ink', 'On the main ground'], d.inks.map((i) => [pct(i.share), i.color, isHex(i.color) && isHex(d.grounds[0]?.color) ? `${contrast(i.color, d.grounds[0].color).toFixed(1)}:1` : '']));
    lines.push('## Type by text set', '');
    table(['Share', 'Face', 'Size', 'Leading', 'Tracking', 'Weight', 'Case'], d.faces.slice(0, 8).map((f) => [pct(f.share), f.family, `${f.size}px`, f.lead, `${f.track}em`, f.weight, f.case]));
    lines.push(`Largest type: ${Math.max(0, ...d.faces.filter((f) => f.chars >= 3).map((f) => f.size))}px at 1440, ${d.phone.largest.size}px on a phone; text sets at ${d.phone.text}px on a phone.${d.phone.sideways ? ' The phone page scrolls sideways.' : ''}`, '');
    lines.push(`Web fonts that loaded: ${d.loaded.length ? d.loaded.join(', ') : 'none'}.`, '');
    lines.push('## Corners, lines and depth', '');
    table(['Share of boxes', 'Corner'], d.radii.map((r) => [pct(r.share), r.key]));
    table(['Share of line length', 'Line'], d.borders.map((b) => [pct(b.share), b.key]));
    lines.push(d.shadows.length ? `Shadows: ${d.shadows.map((s) => `${s.key} (${s.n})`).join('; ')}.` : 'Shadows: none.', '');
    lines.push('## Spacing', '', `Most used: ${d.spacing.map((s) => `${s.key}px`).join(', ') || 'none measured'}.`, '');
    lines.push('## Motion', '');
    table(['Share', 'Transition'], d.moves.map((m) => [pct(m.share), m.key]));
    lines.push(d.running.length ? `Running on load: ${d.running.map((a) => `${a.name} ${a.duration}ms ${a.easing}${a.loops === 'forever' ? ', forever' : ''}`).join('; ')}.` : 'Nothing runs on load.', '');
    if (d.unused.length) lines.push(`Keyframes written and never used: ${d.unused.join(', ')}.`, '');
    lines.push(d.reduced ? 'It answers prefers-reduced-motion.' : 'It has no prefers-reduced-motion rule.', '');
    if (d.heavy >= 0.15) lines.push(`Canvas, video or frames cover ${pct(d.heavy)} of the first screen: the look there is a moving picture, so read the screenshots, not only these numbers.`, '');
  }
  lines.push('## Proposed roles', '', 'A first reading, not the style. Keep the relationships; change any value the idea needs.', '');
  table(['Role', 'Value'], Object.entries(d.roles.roles).filter(([, v]) => v !== null).map(([k, v]) => [`\`${k}\``, v]));
  if (d.roles.notes.length) lines.push(...d.roles.notes.map((n) => `- ${n}`), '');
  lines.push('## Write the style', '', 'Copy `sauce-styles/styles/_template/` to `styles/<name>/` and follow "Making a new style" in sauce-styles with this recipe open. Then:', '',
    '```bash', 'node recipe.mjs check styles/<name>', `node recipe.mjs board styles/<name> --taste ${d.folder ?? '<taste folder>'}`, '```', '');
  return lines.join('\n');
}

function findChrome(given) {
  const home = os.homedir();
  const cached = [path.join(home, '.cache', 'puppeteer'), path.join(home, '.cache', 'ms-playwright')].flatMap((root) => browsersUnder(root));
  const c = [given, process.env.CHROME_PATH,
    'C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
    'C:/Program Files/Microsoft/Edge/Application/msedge.exe', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    '/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium', '/usr/bin/chromium-browser', ...cached].filter(Boolean);
  const hit = c.find((p) => fss.existsSync(p));
  if (!hit) { console.error('Chrome, Edge or Chromium not found; pass --chrome PATH or set CHROME_PATH'); process.exit(2); }
  return hit;
}

function browsersUnder(root, depth = 4) {
  if (depth < 0 || !fss.existsSync(root)) return [];
  const names = new Set(['chrome', 'chrome-headless-shell', 'chromium', 'chrome.exe', 'chrome-headless-shell.exe']);
  return fss.readdirSync(root, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(root, entry.name);
    if (entry.isDirectory()) return browsersUnder(full, depth - 1);
    return names.has(entry.name) ? [full] : [];
  });
}

function insideContainer() {
  return process.getuid?.() === 0 || fss.existsSync('/.dockerenv') || fss.existsSync('/run/.containerenv') || Boolean(process.env.CI);
}

function chromeFlags(extra = []) {
  const sandbox = insideContainer() || process.env.SAUCE_NO_SANDBOX ? ['--no-sandbox'] : [];
  const fromEnv = (process.env.SAUCE_CHROME_ARGS ?? '').split(/\s+/).filter(Boolean);
  return [...sandbox, ...fromEnv, ...extra];
}

class CDP {
  constructor(ws) {
    this.ws = ws; this.id = 0; this.pending = new Map(); this.waiters = [];
    ws.onmessage = (e) => {
      const m = JSON.parse(e.data);
      if (m.id && this.pending.has(m.id)) {
        const { res, rej } = this.pending.get(m.id); this.pending.delete(m.id);
        m.error ? rej(new Error(m.error.message)) : res(m.result);
      } else if (m.method) {
        this.waiters = this.waiters.filter((w) => ((w.method === m.method && (!w.session || w.session === m.sessionId)) ? (w.res(m.params), false) : true));
      }
    };
  }
  send(method, params = {}, sessionId) {
    const id = ++this.id;
    this.ws.send(JSON.stringify({ id, method, params, sessionId }));
    return new Promise((res, rej) => this.pending.set(id, { res, rej }));
  }
  once(method, session, ms = 30000) {
    return new Promise((res, rej) => {
      const w = { method, session, res };
      this.waiters.push(w);
      setTimeout(() => { this.waiters = this.waiters.filter((x) => x !== w); rej(new Error('timeout waiting for ' + method)); }, ms);
    });
  }
}

async function browser(o) {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'sauce-recipe-'));
  const proc = spawn(findChrome(o.chrome), [...chromeFlags(o.chromeArgs), '--headless=new', '--remote-debugging-port=0', `--user-data-dir=${dir}`, '--no-first-run',
    '--no-default-browser-check', '--hide-scrollbars', '--mute-audio', '--allow-file-access-from-files',
    '--disable-background-networking', '--disable-component-update', '--disable-sync', '--no-pings', 'about:blank'], { stdio: 'ignore' });
  const portFile = path.join(dir, 'DevToolsActivePort');
  let opened = null;
  for (let i = 0; i < 100 && !opened; i++) {
    opened = fss.existsSync(portFile) && /^(\d+)\n(\/devtools\/\S+)/.exec(await fs.readFile(portFile, 'utf8'));
    if (!opened) await sleep(100);
  }
  if (!opened) throw new Error(`Chrome never wrote its debugging port to ${portFile}`);
  const ws = new WebSocket(`ws://127.0.0.1:${opened[1]}${opened[2]}`);
  await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
  const cdp = new CDP(ws);
  const { targetId } = await cdp.send('Target.createTarget', { url: 'about:blank' });
  const { sessionId: s } = await cdp.send('Target.attachToTarget', { targetId, flatten: true });
  await cdp.send('Page.enable', {}, s);
  await cdp.send('Runtime.enable', {}, s);
  const b = {
    async evaluate(expr) {
      const r = await cdp.send('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true }, s);
      if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text);
      return r.result.value;
    },
    async size(w, h, dpr) {
      const phone = w <= 480;
      await cdp.send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: dpr, mobile: phone, screenWidth: w, screenHeight: h }, s);
    },
    async load(url, settle) {
      const loaded = cdp.once('Page.loadEventFired', s, 45000);
      const nav = await cdp.send('Page.navigate', { url }, s);
      await loaded;
      const failed = nav.errorText || await b.evaluate(`location.protocol === 'chrome-error:' || !!document.getElementById('main-frame-error')`);
      if (failed) throw new Error(`Could not load ${url}${nav.errorText ? ` (${nav.errorText})` : ''}. Check the address, that a local server is running, or that this machine can reach the site.`);
      await b.evaluate(`(async () => {
        if (document.fonts) await document.fonts.ready;
        const step = innerHeight * 0.8;
        for (let y = 0; y < document.documentElement.scrollHeight; y += step) { scrollTo(0, y); await new Promise(r => setTimeout(r, 90)); }
        scrollTo(0, 0); await new Promise(r => setTimeout(r, 250));
      })()`);
      await sleep(settle);
    },
    async shot(file) {
      const r = await cdp.send('Page.captureScreenshot', { format: 'jpeg', quality: 82 }, s);
      await fs.writeFile(file, Buffer.from(r.data, 'base64'));
    },
    async close() {
      try { await cdp.send('Browser.close'); } catch (e) {}
      ws.close(); proc.kill(); await sleep(300);
      await fs.rm(dir, { recursive: true, force: true }).catch(() => {});
    },
  };
  return b;
}

const toUrl = (u) => (/^[a-z]+:\/\//i.test(u) ? u : pathToFileURL(path.resolve(u)).href);
const slug = (s) => String(s).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'reference';
const today = () => new Date().toISOString().slice(0, 10);

async function tastePage(b, source, out, o) {
  const url = toUrl(source);
  await b.size(1440, 900, 1);
  await b.load(url, o.wait);
  await b.evaluate(HIDE_CONSENT);
  const m = await b.evaluate(MEASURE);
  const grounds = new Map();
  const shots = [];
  for (let i = 0; i < 6 && i * 765 < m.height; i++) {
    await b.evaluate(`scrollTo(0, ${i * 765})`);
    await sleep(350);
    const file = i ? `screen-${i + 1}.jpg` : 'first.jpg';
    await b.shot(path.join(out, file));
    shots.push(file);
    for (const [k, n] of await b.evaluate(GROUNDS)) grounds.set(k, (grounds.get(k) || 0) + n);
  }
  await b.size(390, 844, 2);
  await b.load(url, o.wait);
  await b.evaluate(HIDE_CONSENT);
  const phone = await b.evaluate(PHONE);
  await b.shot(path.join(out, 'phone.jpg'));
  shots.push('phone.jpg');
  const faces = ranked(m.faces, 12).map(({ key, n, share }) => ({ ...JSON.parse(key), chars: n, share }));
  return {
    kind: 'page', source: /^[a-z]+:\/\//i.test(source) ? url : path.relative(process.cwd(), path.resolve(source)).split(path.sep).join('/'), title: m.title, tasted: today(), shots, phone, height: m.height,
    grounds: ranked([...grounds], 8, 'color'), inks: ranked(m.inks, 8, 'color'), faces, families: ranked(m.families, 6),
    sizes: ranked(m.sizes, 10), radii: ranked(m.radii, 6), borders: ranked(m.borders, 6), shadows: ranked(m.shadows, 4),
    spacing: ranked(m.spacing, 10), moves: ranked(m.moves, 6), running: m.running, keyframes: m.keyframes, unused: m.unused,
    reduced: m.reduced, heavy: m.heavy, loaded: m.loaded, pictures: m.pictures,
  };
}

async function tastePicture(b, source, out) {
  const file = path.resolve(source);
  const bytes = await fs.readFile(file);
  if (bytes.length > 25 * 1024 * 1024) throw new Error(`${source} is over 25 MB; export a smaller copy`);
  const ext = path.extname(file).toLowerCase();
  const mime = { '.jpg': 'jpeg', '.jpeg': 'jpeg', '.png': 'png', '.webp': 'webp', '.gif': 'gif', '.avif': 'avif' }[ext];
  const kept = `reference${ext}`;
  if (path.join(out, kept) !== file) await fs.copyFile(file, path.join(out, kept));
  await b.size(800, 600, 1);
  const { width, height, pixels } = await b.evaluate(PIXELS(`data:image/${mime};base64,${bytes.toString('base64')}`));
  return { kind: 'picture', source: path.basename(file), title: path.basename(file), tasted: today(), shots: [kept], width, height, palette: palette(pixels) };
}

async function taste(o) {
  const source = o.pos[0];
  if (!source) { console.error('taste needs a url, a page or a picture'); process.exit(2); }
  const isPicture = PICTURE.test(source) && !/^[a-z]+:\/\//i.test(source);
  const name = slug(o.name || (isPicture ? path.parse(source).name : (/^[a-z]+:\/\//i.test(source) ? new URL(source).hostname.replace(/^www\./, '') : path.parse(source).name)));
  const out = path.resolve(o.out || path.join('.sauce', 'recipe'), name);
  await fs.mkdir(out, { recursive: true });
  const b = await browser(o);
  try {
    const digest = isPicture ? await tastePicture(b, source, out) : await tastePage(b, source, out, o);
    digest.folder = path.relative(process.cwd(), out).split(path.sep).join('/');
    digest.roles = proposeRoles(digest);
    await fs.writeFile(path.join(out, 'digest.json'), JSON.stringify(digest, null, 1) + '\n');
    await fs.writeFile(path.join(out, 'digest.md'), digestMarkdown(digest));
    console.log(`Tasted ${source}\nWrote ${digest.folder}/digest.md, digest.json and ${digest.shots.join(', ')}`);
  } finally {
    await b.close();
  }
}

function blocks(css) {
  const clean = css.replace(/\/\*[\s\S]*?\*\//g, '');
  return [...clean.matchAll(/([^{}]+)\{([^{}]*)\}/g)].map(([, sel, body]) => ({
    sel: sel.trim().replace(/\s+/g, ' '),
    scheme: /color-scheme\s*:\s*(\w+)/.exec(body)?.[1],
    vars: Object.fromEntries([...body.matchAll(/(--[\w-]+)\s*:\s*([^;]+?)\s*(?:;|$)/g)].map(([, k, v]) => [k, v.trim()])),
  }));
}

export function themesOf(css) {
  const all = blocks(css);
  const pinned = all.find((b) => /^:root\s*,\s*:root\[data-theme\]$/.test(b.sel));
  if (pinned) return { [pinned.scheme === 'dark' ? 'dark' : 'light']: pinned.vars };
  const root = all.find((b) => b.sel === ':root' && b.vars['--bg']);
  if (!root) return {};
  const dark = root.scheme === 'dark';
  const other = all.find((b) => b.sel === `:root[data-theme="${dark ? 'light' : 'dark'}"]`);
  return dark ? { dark: root.vars, ...(other && { light: other.vars }) } : { light: root.vars, ...(other && { dark: other.vars }) };
}

const resolve = (vars, value, depth = 0) => {
  const m = /^var\((--[\w-]+)\)$/.exec(String(value ?? '').trim());
  return m && depth < 8 ? resolve(vars, vars[m[1]], depth + 1) : value;
};
const firstFace = (stack) => String(stack ?? '').split(',')[0].replace(/["']/g, '').trim();

export function checkStyle(dir) {
  const problems = [];
  const read = (file) => (fss.existsSync(path.join(dir, file)) ? fss.readFileSync(path.join(dir, file), 'utf8') : null);
  for (const file of STYLE_FILES) {
    const text = read(file);
    if (text === null) problems.push(`${file} is missing; copy it from sauce-styles/styles/_template`);
    else if (file !== 'assets.json' && /WRITE:/.test(text)) problems.push(`${file} still has WRITE: in it`);
  }
  const css = read('tokens.css');
  if (css) {
    const themes = themesOf(css);
    if (!themes.light) problems.push('tokens.css has no light palette');
    if (!themes.dark) problems.push('tokens.css has no dark palette');
    const everywhere = Object.assign({}, ...blocks(css).map((b) => b.vars));
    for (const role of SHARED_ROLES) if (!(role in everywhere)) problems.push(`tokens.css never sets ${role}`);
    for (const [theme, vars] of Object.entries(themes)) {
      for (const role of PALETTE_ROLES) {
        if (!(role in vars)) problems.push(`${theme}: ${role} is missing`);
        else if (!isHex(resolve(vars, vars[role]))) problems.push(`${theme}: ${role} is ${vars[role]}; write palette roles as hex so contrast and recolouring can read them`);
      }
      for (const [fg, bg, need] of PAIRS) {
        const a = resolve(vars, vars[fg]);
        const b = resolve(vars, vars[bg]);
        if (isHex(a) && isHex(b) && contrast(a, b) < need) problems.push(`${theme}: ${fg} on ${bg} is ${contrast(a, b).toFixed(2)}:1, under ${need}:1`);
      }
    }
    for (const role of ['--f-display', '--f-text', '--f-data']) {
      const face = firstFace(everywhere[role]);
      if (DEFAULT_FACES.test(face)) problems.push(`${role} is ${face}, a face Sauce never sets as a default`);
    }
  }
  const kitText = read('kit.json');
  if (kitText && !/WRITE:/.test(kitText)) {
    let kit = null;
    try { kit = JSON.parse(kitText); } catch (e) { problems.push(`kit.json does not parse: ${e.message}`); }
    if (kit) {
      const faces = [...String(kit.fonts ?? '').matchAll(/family=([^:&]+)/g)].map(([, f]) => decodeURIComponent(f.replace(/\+/g, ' ')));
      if (!kit.fonts) problems.push('kit.json has no fonts URL');
      for (const face of faces) if (DEFAULT_FACES.test(face)) problems.push(`kit.json loads ${face}, a face Sauce never sets as a default`);
      if (!Array.isArray(kit.heroes) || !kit.heroes.length) problems.push('kit.json names no heroes');
      const parts = kit.parts && typeof kit.parts === 'object' ? Object.entries(kit.parts) : [];
      if (!parts.length) problems.push('kit.json has no parts');
      for (const [slot, versions] of parts) if (!Array.isArray(versions) || versions.length !== 3) problems.push(`kit.json part "${slot}" needs three versions`);
      if (!kit.cliche) problems.push('kit.json names no cliche');
      if (!Array.isArray(kit.signals) || kit.signals.length < 3 || kit.signals.length > 4) problems.push('kit.json needs three or four signals');
    }
  }
  return problems;
}

const esc = (text) => String(text ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const ASSETS = new URL('../assets/', import.meta.url);

export function scopeTokens(css) {
  return css.replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/@media\s*\(prefers-color-scheme\s*:\s*dark\)\s*\{[\s\S]*?\}\s*\}/g, '')
    .replace(/:root\s*,\s*:root\[data-theme\]/g, '.specimen')
    .replace(/:root\[data-theme="dark"\]/g, '.specimen.dark')
    .replace(/:root\[data-theme="light"\]/g, '.specimen.light')
    .replace(/:root\b/g, '.specimen')
    .replace(/\n{2,}/g, '\n');
}

export function boardFor(tasteDir, styleDir) {
  const text = (file) => fss.readFileSync(file, 'utf8').replace(/\r\n/g, '\n');
  const digest = JSON.parse(text(path.join(tasteDir, 'digest.json')));
  const css = text(path.join(styleDir, 'tokens.css'));
  const kit = JSON.parse(text(path.join(styleDir, 'kit.json')));
  const styleMd = text(path.join(styleDir, 'STYLE.md'));
  const name = /^#\s+(.+)$/m.exec(styleMd)?.[1].trim() ?? path.basename(styleDir);
  const lead = styleMd.split(/\n{2,}/).map((p) => p.trim()).find((p) => p && !p.startsWith('#')) ?? '';
  const plain = (text) => text.replace(/\*\*|`/g, '').replace(/\s+/g, ' ').trim();
  const idea = plain(/\*\*(.+?)\*\*/.exec(lead)?.[1] ?? lead.split(/(?<=\.)\s/)[0]);
  const material = plain(lead.replace(/\*\*(.+?)\*\*/, ''));
  const shared = Object.assign({}, ...blocks(css).map((b) => b.vars));
  return { html: renderBoard({ digest, themes: themesOf(css), shared, kit, name, idea, material }), css: scopeTokens(css) };
}

export function renderBoard({ digest, themes, shared, kit, name, idea, material = '' }) {
  const measured = digest.kind === 'page' ? digest.grounds.filter((g) => isHex(g.color)).concat(digest.inks.filter((i) => isHex(i.color))) : digest.palette;
  const seen = new Set();
  const swatches = measured.filter((c) => !seen.has(c.color) && seen.add(c.color)).slice(0, 10)
    .map((c) => `<li data-slop-ignore="measured from the reference" style="--swatch:${c.color}"><i></i>${c.color} <span>${pct(c.share)}</span></li>`).join('\n');
  const theme = themes.light ?? themes.dark ?? {};
  const roles = digest.roles?.roles ?? {};
  const colourRow = (label, role) => {
    const was = roles[role];
    const now = resolve(theme, theme[role]);
    if (!isHex(was) || !isHex(now)) return '';
    const verdict = apart(was, now) < 0.06 ? 'Kept' : 'Moved';
    return `<tr data-slop-ignore="measured against the style"><th scope="row">${label}</th><td><i style="--swatch:${was}"></i>${was}</td><td><i style="--swatch:${now}"></i>${now}</td><td>${verdict}</td></tr>`;
  };
  const textRow = (label, was, now) => (was || now ? `<tr><th scope="row">${label}</th><td>${esc(was ?? 'not measured')}</td><td>${esc(now ?? 'not set')}</td><td>${was && now && String(was).toLowerCase() === String(now).toLowerCase() ? 'Kept' : 'Changed'}</td></tr>` : '');
  const rows = [colourRow('Ground', '--bg'), colourRow('Ink', '--ink'), colourRow('Accent', '--accent'), colourRow('Rule', '--rule'),
    textRow('Display face', roles['--f-display'], firstFace(shared['--f-display']) || null), textRow('Text face', roles['--f-text'], firstFace(shared['--f-text']) || null),
    textRow('Corner', roles['--radius'], shared['--radius'] ?? null)].filter(Boolean).join('\n');
  const wordmark = `data:image/svg+xml;base64,${Buffer.from(fss.readFileSync(new URL('sauce-wordmark-dark.svg', ASSETS), 'utf8').replace(/\r\n/g, '\n')).toString('base64')}`;
  const specimen = (mode) => `<div class="specimen ${mode}">
<p class="display">${esc(name)}</p>
<p>${esc(material || idea)}</p>
<p class="data">0123456789 · 12:40 · 1,222</p>
<span class="act">${esc(kit.signals?.[0] ?? 'Signal')}</span>
<div class="card">${esc(kit.cliche ? `Not this: ${kit.cliche}` : '')}</div>
<ul class="roles" aria-label="Palette roles">${['bg', 'bg-2', 'bg-3', 'ink', 'accent'].map((role) => `<li><i style="background:var(--${role})"></i>${role}</li>`).join('')}</ul>
</div>`;
  const sizeOf = (file) => (digest.kind === 'picture' ? [digest.width, digest.height] : file === 'phone.jpg' ? [780, 1688] : [1440, 900]);
  const picture = (file, alt) => (file ? `<figure><img src="${esc(file)}" width="${sizeOf(file)[0]}" height="${sizeOf(file)[1]}" alt="${esc(alt)}" loading="lazy"><figcaption>${esc(alt)}</figcaption></figure>` : '<figure></figure>');
  const first = digest.shots?.[0];
  const phone = digest.shots?.find((s) => s === 'phone.jpg');
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="color-scheme" content="dark"><meta name="theme-color" content="#1d1d1f">
<meta name="description" content="${esc(`Tasting board for ${name}`)}">
<title>${esc(name)} | Sauce tasting board</title>
${kit.fonts ? `<link rel="stylesheet" href="${esc(kit.fonts)}">` : ''}
<link rel="stylesheet" href="board.tokens.css">
<style>
:root{color-scheme:dark;--house-bg:#1d1d1f;--house-bg-2:#26262a;--house-ink:#e9e9e6;--house-ink-2:#c4c4c0;--house-ink-3:#9a9a96;--house-rule:#3a3a3f;--house-accent:#f2a541;--house-on-accent:#1d1d1f}
*,*::before,*::after{box-sizing:border-box}
html{background:var(--house-bg);color:var(--house-ink);font:17px/1.55 system-ui,sans-serif;overscroll-behavior-y:none;scrollbar-color:var(--house-ink-3) var(--house-bg)}
body{width:min(100% - 32px,1240px);margin:0 auto;padding:clamp(40px,7vw,88px) 0 96px;overflow-wrap:anywhere}
::selection{background:var(--house-accent);color:var(--house-on-accent)}
:focus-visible{outline:2px solid var(--house-accent);outline-offset:3px}
header{display:grid;gap:18px;padding-bottom:40px;border-bottom:1px solid var(--house-rule)}
header img{width:150px;height:auto}
h1,h2{margin:0;line-height:1.1;font-weight:700;text-wrap:balance}
h1{font-size:clamp(34px,6vw,64px);letter-spacing:-.02em}
h2{font-size:26px}
header p,.lead{margin:0;max-width:62ch;color:var(--house-ink-2)}
section{padding-top:56px;display:grid;gap:20px}
.pair{display:grid;grid-template-columns:minmax(0,3fr) minmax(0,2fr);gap:24px;align-items:start}
.pair.phone{grid-template-columns:minmax(0,1fr) minmax(0,2fr)}.pair.phone figure{max-width:360px}
figure{margin:0}figure img{display:block;width:100%;height:auto;border:1px solid var(--house-rule)}
figcaption{margin-top:8px;color:var(--house-ink-3);font-size:15px}
.specimen{display:grid;gap:16px;align-content:start;padding:28px;min-height:100%;background:var(--bg);color:var(--ink);font-family:var(--f-text);border:1px solid var(--house-rule)}
.specimen p{margin:0;max-width:46ch;font-size:var(--t-0);line-height:var(--lh-text);color:var(--ink-2)}
.specimen .display{font-family:var(--f-display);font-variation-settings:var(--display-settings);font-weight:var(--display-weight);text-transform:var(--display-case);letter-spacing:var(--display-track);font-size:var(--t-3);line-height:var(--lh-tight);color:var(--ink)}
.specimen .data{font-family:var(--f-data);font-size:var(--t--1);color:var(--ink-3)}
.specimen .act{justify-self:start;display:inline-flex;align-items:center;min-height:44px;padding:0 20px;background:var(--accent);color:var(--on-accent);border-radius:var(--radius)}
.specimen .card{padding:18px;background:var(--bg-2);border-top:var(--rule-w) solid var(--rule);border-radius:var(--radius);color:var(--ink-2);font-size:var(--t--1)}
.specimen .roles{display:flex;flex-wrap:wrap;gap:6px;margin:0;padding:0;list-style:none}
.specimen .roles li{display:grid;gap:4px;width:64px;color:var(--ink-2);font-size:13px}.specimen .roles i{display:block;height:40px;border:1px solid var(--rule-soft)}
.specimen ::selection{background:var(--ink);color:var(--bg)}
.specimen .act::selection{background:var(--on-accent);color:var(--accent)}
.swatches{display:flex;flex-wrap:wrap;gap:10px;margin:0;padding:0;list-style:none}
.swatches li{display:grid;gap:6px;min-width:110px;font-size:15px}.swatches span{color:var(--house-ink-3)}
.swatches i,td i{display:block;width:100%;height:44px;background:var(--swatch);border:1px solid var(--house-rule)}
td i{display:inline-block;width:18px;height:18px;margin-right:8px;vertical-align:-3px}
table{border-collapse:collapse;width:100%;max-width:880px}
th,td{padding:10px 12px 10px 0;border-top:1px solid var(--house-rule);text-align:left;font-weight:400}
thead th{color:var(--house-ink-3);font-size:15px}
@media (max-width:760px){.pair{grid-template-columns:1fr}}
.track{display:none}
@supports (animation-timeline:scroll()){@media (pointer:coarse){
html{scrollbar-width:none}
.track{display:block;position:fixed;top:0;right:2px;bottom:0;width:3px;pointer-events:none;background:var(--house-rule)}
.track i{display:block;height:100%;background:var(--house-accent);transform-origin:top;animation:read linear both;animation-timeline:scroll(root)}}}
@keyframes read{from{transform:scaleY(0)}to{transform:scaleY(1)}}
@media (prefers-reduced-motion:reduce){.track i{animation-timing-function:steps(12)}}
</style></head>
<body><header><img src="${wordmark}" width="521" height="178" alt="Sauce">
<h1>Tasting board: ${esc(name)}</h1><p>${esc(idea)}</p><p>Tasted ${esc(digest.source)} on ${esc(digest.tasted)}.</p></header>
<main>
<section><h2>Side by side</h2><p class="lead">The reference on the left, the style drawn with its own tokens on the right. Judge the relationships, not the pixels: the ground against the ink, how loud the accent is, how large the largest type is.</p>
<div class="pair">${picture(first, digest.kind === 'page' ? 'The reference at 1440' : 'The reference')}${specimen('light')}</div>
<div class="pair phone">${picture(phone, 'The reference on a phone')}${specimen('dark')}</div></section>
<section><h2>Recipe against style</h2><p class="lead">Kept means the style carries the reference's value; Moved and Changed are choices, and each one needs a reason in STYLE.md.</p>
<table><thead><tr><th scope="col">Role</th><th scope="col">Reference</th><th scope="col">Style</th><th scope="col">Verdict</th></tr></thead><tbody>
${rows}
</tbody></table></section>
<section><h2>Measured colours</h2><p class="lead">${digest.kind === 'page' ? 'Grounds by the area they cover, then inks by the text they set.' : 'The picture by area.'}</p>
<ul class="swatches">
${swatches}
</ul></section>
</main><div class="track" data-page-scrollbar aria-hidden="true"><i></i></div></body></html>
`;
}

async function board(o) {
  const styleDir = o.pos[0];
  if (!styleDir || !o.taste) { console.error('board needs a style folder and --taste <taste folder>'); process.exit(2); }
  const out = path.resolve(o.out || path.join(o.taste, 'board.html'));
  const { html, css } = boardFor(o.taste, styleDir);
  await fs.writeFile(out, html);
  await fs.writeFile(path.join(path.dirname(out), 'board.tokens.css'), css);
  console.log(`Wrote ${path.relative(process.cwd(), out)} and board.tokens.css beside it`);
}

function args(argv) {
  const o = { cmd: argv[0], pos: [], wait: 1500, chromeArgs: [] };
  const need = (i, k) => { if (argv[i] === undefined) { console.error(`${k} needs a value`); process.exit(2); } return argv[i]; };
  for (let i = 1; i < argv.length; i++) {
    const k = argv[i];
    if (k === '--out') o.out = need(++i, k);
    else if (k === '--name') o.name = need(++i, k);
    else if (k === '--wait') o.wait = +need(++i, k);
    else if (k === '--taste') o.taste = need(++i, k);
    else if (k === '--chrome') o.chrome = need(++i, k);
    else if (k === '--chrome-arg') o.chromeArgs.push(need(++i, k));
    else if (k === '-h' || k === '--help') { console.log(HELP); process.exit(0); }
    else o.pos.push(k);
  }
  if (!['taste', 'check', 'board'].includes(o.cmd)) { console.log(HELP); process.exit(o.cmd && !['-h', '--help'].includes(o.cmd) ? 2 : 0); }
  return o;
}

async function main() {
  const o = args(process.argv.slice(2));
  if (o.cmd === 'taste') return taste(o);
  if (o.cmd === 'board') return board(o);
  const dir = o.pos[0];
  if (!dir) { console.error('check needs a style folder'); process.exit(2); }
  const problems = checkStyle(dir);
  for (const p of problems) console.log(`FAIL  ${p}`);
  console.log(problems.length ? `\n${problems.length} to fix in ${dir}` : `${dir} is ready: every role in both themes, the contrast pairs pass, nothing left to write.`);
  process.exitCode = problems.length ? 1 : 0;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch((e) => { console.error(e.message); process.exit(1); });
}
