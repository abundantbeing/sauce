#!/usr/bin/env node
import fs from 'node:fs/promises';
import fss from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { spawn } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { shareBase } from './share-url.mjs';

const HELP = `sauce_brand: the favicon set, the app icons and the social share card, made from the site's own
style with real type (not an image model, which cannot be trusted to spell). Node 22+ and Chrome,
Edge or Chromium; nothing to install.

  node sauce_brand.mjs --config brand.json
  node sauce_brand.mjs --name "The Low Note" --tagline "Jazz below Pell Street" --style flyer-wall \\
       --image hero.webp --site https://thelownote.example --out public

brand.json (every key optional except name; flags override it):
  {
    "name": "The Low Note", "tagline": "Jazz five nights a week, forty-two steps below Pell Street.",
    "site": "https://thelownote.example",
    "style": "flyer-wall",                       a library style id, or the path of a style folder
    "css": "brand.css",                          a recolor.py output on top of the style (optional)
    "theme": "dark",                             light or dark: the theme the site ships (default: the style's own)
    "colors": { "bg": "#0A0A0B", "ink": "#EEE8DD", "accent": "#E9A23B", "onAccent": "#0A0A0B" },
    "fonts": { "display": "Six Caps", "text": "Hanken Grotesk", "url": "https://fonts.googleapis.com/css2?..." },
    "image": "hero.webp",                        the picture for the card (the hero photo or a plate)
    "layout": "photo" | "plate" | "type",        default: from the picture's shape, or type with no picture
    "symbol": "mark.png",                        a designed logo mark (transparent PNG or SVG): used for the icons instead of a drawn motif
    "motif": "ticket|seal|frame|block",          the drawn mark when there is no symbol (default: from the style)
    "monogram": "LN", "iconGround": "accent|bg|ink", "alt": "...", "out": "public",
    "base": "/"                                  the path the files are served from (default "/"; "/shop/" for a site under a sub-path)
  }

Writes into --out: favicon.ico (16, 32, 48), icon-32.png, apple-touch-icon.png (180), icon-192.png,
icon-512.png, icon-maskable-512.png, favicon.svg (when the symbol is an SVG), site.webmanifest, og.jpg
or og.png (1200x630), and brand-head.html: the tags to paste into <head>. The card is checked with the
responsive audit's letter-level rules; a sliced or colliding letter fails the run.`;

const HERE = path.dirname(fileURLToPath(import.meta.url));
const sleep = ms => new Promise(r => setTimeout(r, ms));

const MOTIF_BY_STYLE = {
  'flyer-wall': 'ticket', 'window-seat': 'ticket', 'almanac': 'seal', 'field-guide': 'seal', 'civic': 'seal', 'seamless': 'seal',
  'menu-card': 'frame', 'ledger': 'frame', 'gallery': 'frame', 'datasheet': 'frame',
  'riso-broadsheet': 'block', 'field-ready': 'block', 'darkroom': 'block', 'exploded-view': 'block', 'floodlit': 'block',
};

function args() {
  const a = process.argv.slice(2), o = {};
  const flags = { '--config': 'config', '--name': 'name', '--tagline': 'tagline', '--site': 'site', '--style': 'style', '--css': 'css', '--theme': 'theme',
    '--image': 'image', '--layout': 'layout', '--symbol': 'symbol', '--out': 'out', '--chrome': 'chrome', '--monogram': 'monogram', '--alt': 'alt', '--motif': 'motif' };
  for (let i = 0; i < a.length; i++) {
    if (a[i] === '-h' || a[i] === '--help') { console.log(HELP); process.exit(0); }
    if (a[i] === '--chrome-arg') (o.chromeArgs ??= []).push(a[++i]);
    else if (flags[a[i]]) o[flags[a[i]]] = a[++i];
    else { console.error(`unknown option ${a[i]} (--help)`); process.exit(2); }
  }
  return o;
}

function findChrome(given) {
  const home = os.homedir();
  const cached = [path.join(home, '.cache', 'puppeteer'), path.join(home, '.cache', 'ms-playwright')].flatMap((root) => browsersUnder(root));
  const c = [given, process.env.CHROME_PATH,
    'C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
    'C:/Program Files/Microsoft/Edge/Application/msedge.exe', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    '/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium', '/usr/bin/chromium-browser', ...cached].filter(Boolean);
  const hit = c.find(p => fss.existsSync(p));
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

const stripComments = css => css.replace(/\/\*[\s\S]*?\*\//g, '');

function rules(css) {
  const out = [], re = /([^{}]*?:root[^{}]*)\{([^{}]*)\}/g;
  let m;
  const clean = stripComments(css);
  while ((m = re.exec(clean))) {
    const sel = m[1].trim(), body = m[2];
    if (/:not\(/.test(sel)) continue;
    const vars = {};
    for (const v of body.matchAll(/--([\w-]+)\s*:\s*([^;]+);?/g)) vars[v[1]] = v[2].trim();
    const cs = /color-scheme\s*:\s*(light|dark)/.exec(body);
    const th = /data-theme="(light|dark)"/.exec(sel);
    const scheme = cs ? cs[1] : th ? th[1] : ('bg' in vars ? 'light' : 'any');
    out.push({ scheme, vars });
  }
  return out;
}

function tokens(css, theme) {
  const vars = {};
  for (const r of rules(css)) if (r.scheme === 'any' || r.scheme === theme) Object.assign(vars, r.vars);
  return vars;
}

function resolve(vars, v, depth = 0) {
  if (v == null) return v;
  return v.replace(/var\(--([\w-]+)(?:\s*,\s*([^)]*))?\)/g, (_, n, fb) => depth > 6 ? (fb || '') : (resolve(vars, vars[n], depth + 1) ?? fb ?? ''));
}

const firstFamily = s => (s || '').split(',')[0].trim().replace(/^["']|["']$/g, '');

function styleDir(style, base) {
  if (!style) return null;
  const cands = [path.resolve(base, style), path.resolve(style), path.join(HERE, '..', '..', 'sauce-styles', 'styles', style),
    process.env.SAUCE_STYLES && path.join(process.env.SAUCE_STYLES, style)].filter(Boolean);
  return cands.find(p => fss.existsSync(path.join(p, 'tokens.css'))) || null;
}

async function brandFrom(o) {
  const cfgPath = o.config ? path.resolve(o.config) : null;
  const base = cfgPath ? path.dirname(cfgPath) : process.cwd();
  const cfg = { ...(cfgPath ? JSON.parse(await fs.readFile(cfgPath, 'utf8')) : {}), ...o };
  if (!cfg.name) { console.error('a name is needed: --name "..." or "name" in the config'); process.exit(2); }
  const file = p => (p ? path.resolve(base, p) : null);

  let css = '', fontsUrl = '';
  const dir = styleDir(cfg.style, base);
  if (cfg.style && !dir) { console.error(`style "${cfg.style}" not found (a library id, or a folder with tokens.css)`); process.exit(2); }
  if (dir) {
    css = await fs.readFile(path.join(dir, 'tokens.css'), 'utf8');
    const kit = fss.existsSync(path.join(dir, 'kit.json')) ? JSON.parse(await fs.readFile(path.join(dir, 'kit.json'), 'utf8')) : {};
    fontsUrl = kit.fonts || (/https:\/\/fonts\.googleapis\.com\/css2\?[^\s'")*]+/.exec(css) || [''])[0];
  }
  const brandCss = cfg.css ? await fs.readFile(file(cfg.css), 'utf8') : '';
  const theme = cfg.theme || (/:root\[data-theme="light"\]/.test(css) ? 'dark' : 'light');
  const vars = { ...tokens(css, theme), ...tokens(brandCss, theme) };
  const get = n => resolve(vars, vars[n]);
  const c = cfg.colors || {};
  const colors = {
    bg: c.bg || get('bg') || '#FFFFFF', ink: c.ink || get('ink') || '#111111', accent: c.accent || get('accent') || '#111111',
    onAccent: c.onAccent || get('on-accent') || '#FFFFFF',
  };
  const f = cfg.fonts || {};
  const fonts = {
    display: f.display || firstFamily(get('f-display')) || 'system-ui', text: f.text || firstFamily(get('f-text')) || 'system-ui',
    data: f.data || firstFamily(get('f-data')) || f.text || firstFamily(get('f-text')) || 'system-ui', url: f.url || fontsUrl,
    case: get('display-case') || 'none', weight: get('display-weight') || '700', track: get('display-track') || '0',
  };
  const radius = parseFloat(get('radius') || '0') || 0;
  const styleId = dir ? path.basename(dir) : '';
  return {
    name: cfg.name, tagline: cfg.tagline || '', site: (cfg.site || '').replace(/\/$/, ''), theme, colors, fonts, radius, styleId,
    base: cfg.base ? String(cfg.base).replace(/\/*$/, '/') : '/', image: file(cfg.image), layout: cfg.layout, symbol: file(cfg.symbol), monogram: cfg.monogram, iconGround: cfg.iconGround, iconFont: cfg.iconFont,
    motif: cfg.motif || MOTIF_BY_STYLE[styleId] || 'block',
    alt: cfg.alt, out: path.resolve(base, cfg.out || 'public'), chrome: cfg.chrome, chromeArgs: cfg.chromeArgs,
  };
}

class CDP {
  constructor(ws) {
    this.ws = ws; this.id = 0; this.pending = new Map(); this.waiters = [];
    ws.onmessage = e => {
      const m = JSON.parse(e.data);
      if (m.id && this.pending.has(m.id)) { const { res, rej } = this.pending.get(m.id); this.pending.delete(m.id); m.error ? rej(new Error(m.error.message)) : res(m.result); }
      else if (m.method) this.waiters = this.waiters.filter(w => (w.method === m.method && (!w.session || w.session === m.sessionId)) ? (w.res(m.params), false) : true);
    };
  }
  send(method, params = {}, sessionId) { const id = ++this.id; this.ws.send(JSON.stringify({ id, method, params, sessionId })); return new Promise((res, rej) => this.pending.set(id, { res, rej })); }
  once(method, session, ms = 45000) { return new Promise((res, rej) => { const w = { method, session, res }; this.waiters.push(w); setTimeout(() => { this.waiters = this.waiters.filter(x => x !== w); rej(new Error('timeout waiting for ' + method)); }, ms); }); }
}

async function launch(chromePath, extra) {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'sauce-brand-'));
  const proc = spawn(chromePath, [...chromeFlags(extra), '--headless=new', '--remote-debugging-port=0', `--user-data-dir=${dir}`, '--no-first-run', '--no-default-browser-check',
    '--hide-scrollbars', '--mute-audio', '--allow-file-access-from-files', 'about:blank'], { stdio: 'ignore' });
  const portFile = path.join(dir, 'DevToolsActivePort');
  let opened = null;
  for (let i = 0; i < 100 && !opened; i++) {
    opened = fss.existsSync(portFile) && /^(\d+)\n(\/devtools\/\S+)/.exec(await fs.readFile(portFile, 'utf8'));
    if (!opened) await sleep(100);
  }
  if (!opened) throw new Error(`Chrome never wrote its debugging port to ${portFile}`);
  const ws = new WebSocket(`ws://127.0.0.1:${opened[1]}${opened[2]}`);
  await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
  return { cdp: new CDP(ws), proc, dir, ws };
}

const esc = s => String(s).replace(/[&<>"]/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));
const host = site => site.replace(/^https?:\/\//, '');
const initial = (name, given) => {
  if (given) return given;
  const words = name.split(/\s+/).filter(w => !/^(the|a|an)$/i.test(w));
  return (words[0] || name)[0];
};

function iconsScript(b) {
  const { colors: c, fonts: f } = b;
  const letters = (f.case === 'uppercase' ? initial(b.name, b.monogram).toUpperCase() : initial(b.name, b.monogram));
  const cfg = { c, family: f.display, textFamily: f.text, iconFont: b.iconFont || '', weight: f.weight, letters, radius: b.radius, motif: b.motif,
    symbol: b.symbol ? pathToFileURL(b.symbol).href : '', ground: b.iconGround || '' };
  return `(async () => {
    const cfg = ${JSON.stringify(cfg)};
    const TAU = Math.PI * 2;
    const lum = hex => { const m = hex.replace('#','').match(/.{2}/g).map(x => parseInt(x,16)/255).map(v => v <= .03928 ? v/12.92 : Math.pow((v+.055)/1.055, 2.4)); return .2126*m[0] + .7152*m[1] + .0722*m[2]; };
    const contrast = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x,y)+.05)/(Math.min(x,y)+.05); };
    const best = bg => [cfg.c.bg, cfg.c.ink, cfg.c.onAccent, '#FFFFFF', '#000000'].filter(x => /^#[0-9a-f]{6}$/i.test(x)).sort((p, q) => contrast(q, bg) - contrast(p, bg))[0];
    const pick = n => ({ accent: cfg.c.accent, bg: cfg.c.bg, ink: cfg.c.ink })[n];

    let sym = null;
    if (cfg.symbol) { sym = new Image(); sym.src = cfg.symbol; await new Promise(r => { sym.onload = sym.onerror = r; }); if (!sym.naturalWidth) sym = null; }
    try { await Promise.all([document.fonts.load(cfg.weight + ' 100px "' + cfg.family + '"'), document.fonts.load('800 100px "' + cfg.textFamily + '"'), cfg.iconFont ? document.fonts.load('800 100px "' + cfg.iconFont + '"') : 0]); await document.fonts.ready; } catch (e) {}
    const fontOk = [...document.fonts].some(f => f.family.replace(/["']/g, '') === cfg.family && f.status === 'loaded');

    // the letters: the poster face when it is wide enough to hold at small sizes, else the text face at heavy weight
    const probe = (x, str, fs, f) => { x.font = f.wt + ' ' + fs + 'px "' + f.fam + '", system-ui, sans-serif'; return x.measureText(str); };
    const scratch = document.createElement('canvas').getContext('2d');
    const ratio = (str, f) => { const q = probe(scratch, str, 600, f); return (q.actualBoundingBoxLeft + q.actualBoundingBoxRight) / (q.actualBoundingBoxAscent + q.actualBoundingBoxDescent); };
    const face = str => {
      let f = { wt: cfg.weight, fam: cfg.family };
      if (cfg.iconFont) return { wt: 800, fam: cfg.iconFont };
      const heavy = { wt: 800, fam: cfg.textFamily };
      if (ratio(str, f) < (str.length > 1 ? .8 : .6) && ratio(str, heavy) > ratio(str, f)) f = heavy;
      return f;
    };
    function letters(x, str, cx, cy, boxW, boxH, color) {                       // centred by ink, as big as the box allows
      const f = face(str);
      let m = probe(x, str, 600, f); const h = m.actualBoundingBoxAscent + m.actualBoundingBoxDescent, w = m.actualBoundingBoxLeft + m.actualBoundingBoxRight;
      const fs = 600 * Math.min(boxW / w, boxH / h); m = probe(x, str, fs, f);
      const hh = m.actualBoundingBoxAscent + m.actualBoundingBoxDescent, ww = m.actualBoundingBoxLeft + m.actualBoundingBoxRight;
      x.fillStyle = color; x.textBaseline = 'alphabetic';
      x.fillText(str, cx - ww / 2 + m.actualBoundingBoxLeft, cy - hh / 2 + m.actualBoundingBoxAscent);
    }
    const rr = (x, X, Y, W, H, R) => { x.beginPath(); x.roundRect(X, Y, W, H, R); };

    // marks drawn from each style's world; 'tiny' drops the fine detail that would turn to mud at 16 and 32px
    const motifs = {
      ticket(x, S, G, M, str, tiny) {                                            // a tilted ticket: notches, a perforation, a punched hole
        x.save(); x.translate(S / 2, S / 2); x.rotate(-.17);
        const w = S * .8, h = S * .5, px = w / 2 - S * .2;
        x.fillStyle = M; rr(x, -w / 2, -h / 2, w, h, S * .04); x.fill();
        x.fillStyle = G;
        for (const [nx, ny] of [[-w / 2, 0], [w / 2, 0], [px, -h / 2], [px, h / 2]]) { x.beginPath(); x.arc(nx, ny, S * .055, 0, TAU); x.fill(); }
        if (!tiny) { x.strokeStyle = G; x.lineWidth = S * .014; x.setLineDash([S * .03, S * .022]); x.beginPath(); x.moveTo(px, -h / 2 + S * .07); x.lineTo(px, h / 2 - S * .07); x.stroke(); x.setLineDash([]); }
        x.beginPath(); x.arc(px + (w / 2 - px) / 2 + (tiny ? 0 : 0), 0, S * (tiny ? .045 : .042), 0, TAU); x.fill();
        letters(x, str, (-w / 2 + px) / 2, 0, (px + w / 2 - S * .1) * (str.length > 1 ? .94 : .6), h * .6, G);
        x.restore();
      },
      seal(x, S, G, M, str, tiny) {                                              // a stamp: a disc with a ring cut into it
        x.fillStyle = M; x.beginPath(); x.arc(S / 2, S / 2, S * .46, 0, TAU); x.fill();
        if (!tiny) { x.strokeStyle = G; x.lineWidth = S * .018; x.beginPath(); x.arc(S / 2, S / 2, S * .385, 0, TAU); x.stroke(); }
        letters(x, str, S / 2, S / 2, S * (str.length > 1 ? .52 : .34), S * .34, G);
      },
      frame(x, S, G, M, str, tiny) {                                             // a ruled frame, like a printed card or a bank-note panel
        x.fillStyle = M; x.fillRect(0, 0, S, S);
        const k = best(M); x.strokeStyle = k; x.lineWidth = S * (tiny ? .05 : .04); x.strokeRect(S * .09, S * .09, S * .82, S * .82);
        if (!tiny) { x.lineWidth = S * .012; x.strokeRect(S * .16, S * .16, S * .68, S * .68); }
        letters(x, str, S / 2, S / 2, S * (str.length > 1 ? .5 : .32), S * .36, k);
      },
      block(x, S, G, M, str) {                                                   // colour blocking: a heavy band along the foot
        x.fillStyle = M; x.fillRect(0, 0, S, S);
        const k = best(M); x.fillStyle = k; x.fillRect(0, S * .76, S, S * .24);
        letters(x, str, S / 2, S * .39, S * (str.length > 1 ? .66 : .42), S * .4, k);
      },
    };

    function draw(S, full, scale, tiny, str) {
      const cv = document.createElement('canvas'); cv.width = cv.height = S; const x = cv.getContext('2d');
      const motif = cfg.motif in motifs ? cfg.motif : 'block';
      const fillGround = motif === 'frame' || motif === 'block';
      const G = pick(cfg.ground) || (sym ? cfg.c.bg : fillGround ? cfg.c.accent : cfg.c.bg), M = cfg.c.accent;
      const r = full ? 0 : S * (cfg.radius > 0 ? .22 : .14);
      x.save();
      if (r) { rr(x, 0, 0, S, S, r); x.clip(); }
      x.fillStyle = G; x.fillRect(0, 0, S, S);
      if (sym) {
        const box = S * (full ? scale : .74), k = Math.min(box / sym.naturalWidth, box / sym.naturalHeight), w = sym.naturalWidth * k, h = sym.naturalHeight * k;
        x.drawImage(sym, (S - w) / 2, (S - h) / 2, w, h);
      } else {
        x.save(); const sc = full ? scale / .9 : 1;                                // the maskable icon keeps everything inside the safe circle
        x.translate(S / 2, S / 2); x.scale(sc, sc); x.translate(-S / 2, -S / 2);
        motifs[motif](x, S, G, M, str, tiny);
        x.restore();
      }
      x.restore();
      return cv;
    }
    function down(src, size) {
      let cur = src;
      while (cur.width / 2 >= size) { const n = document.createElement('canvas'); n.width = n.height = cur.width / 2; const g = n.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(cur, 0, 0, n.width, n.height); cur = n; }
      if (cur.width !== size) { const n = document.createElement('canvas'); n.width = n.height = size; const g = n.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(cur, 0, 0, size, size); cur = n; }
      return cur.toDataURL('image/png');
    }
    const L = cfg.letters, first = L[0];
    const any = draw(1024, false, 1, false, L), full = draw(1024, true, .9, false, L), mask = draw(1024, true, .72, false, L);
    const tiny32 = draw(256, false, 1, true, L), tiny16 = draw(256, false, 1, true, first);
    return { fontOk: sym ? null : fontOk, motif: sym ? 'symbol' : cfg.motif,
      'icon-16': down(tiny16, 16), 'icon-32': down(tiny32, 32), 'icon-48': down(draw(512, false, 1, false, L), 48), 'apple-touch-icon': down(full, 180),
      'icon-192': down(any, 192), 'icon-512': down(any, 512), 'icon-maskable-512': down(mask, 512) };
  })()`;
}

function ico(pngs) {
  const head = Buffer.alloc(6); head.writeUInt16LE(0, 0); head.writeUInt16LE(1, 2); head.writeUInt16LE(pngs.length, 4);
  let off = 6 + 16 * pngs.length; const dir = [];
  for (const p of pngs) {
    const e = Buffer.alloc(16); const size = p.size >= 256 ? 0 : p.size;
    e.writeUInt8(size, 0); e.writeUInt8(size, 1); e.writeUInt16LE(1, 4); e.writeUInt16LE(32, 6); e.writeUInt32LE(p.buf.length, 8); e.writeUInt32LE(off, 12);
    off += p.buf.length; dir.push(e);
  }
  return Buffer.concat([head, ...dir, ...pngs.map(p => p.buf)]);
}
const dataToBuf = d => Buffer.from(d.split(',')[1], 'base64');

function cardHtml(b, layout, markUrl) {
  const { colors: c, fonts: f } = b;
  const img = b.image ? pathToFileURL(b.image).href : '';
  return `<!doctype html><html><head><meta charset="utf-8">
${f.url ? `<link rel="stylesheet" href="${esc(f.url)}">` : ''}
<style>
  :root { --bg:${c.bg}; --ink:${c.ink}; --accent:${c.accent}; --on-accent:${c.onAccent};
    --ink-2: color-mix(in srgb, var(--ink) 78%, var(--bg)); --panel: color-mix(in srgb, var(--ink) 7%, var(--bg)); }
  * { box-sizing: border-box; margin: 0; }
  html, body { width: 1200px; height: 630px; overflow: hidden; background: var(--bg); }
  .card { position: relative; width: 1200px; height: 630px; overflow: hidden; background: var(--bg); color: var(--ink); font-family: "${f.text}", system-ui, sans-serif; }
  .pic { position: absolute; display: block; }
  .name { font-family: "${f.display}", system-ui, sans-serif; font-weight: ${f.weight}; letter-spacing: ${f.track}; text-transform: ${f.case}; line-height: .96; color: var(--ink); text-wrap: balance; }
  .tag { font-size: 31px; line-height: 1.32; color: var(--ink-2); display: -webkit-box; -webkit-line-clamp: 3; -webkit-box-orient: vertical; overflow: hidden; }
  .copy { position: absolute; }
  .mark { position: absolute; left: 64px; top: 52px; width: 76px; height: 76px; }
  .mark img { width: 100%; height: 100%; display: block; }
  .host { position: absolute; left: 64px; bottom: 44px; font: 600 22px/1 "${f.data}", system-ui, sans-serif; letter-spacing: .08em; text-transform: uppercase; color: var(--ink-2); }
  .bar { position: absolute; left: 0; right: 0; bottom: 0; height: 12px; background: var(--accent); }
  /* photo: the picture runs full bleed, the ground comes in from the left for the name */
  .photo .pic { inset: 0; width: 100%; height: 100%; object-fit: cover; object-position: 78% 40%; }
  .photo .shade { position: absolute; inset: 0; background: linear-gradient(90deg, color-mix(in srgb, var(--bg) 96%, transparent) 0%, color-mix(in srgb, var(--bg) 78%, transparent) 38%, color-mix(in srgb, var(--bg) 6%, transparent) 70%), linear-gradient(0deg, color-mix(in srgb, var(--bg) 85%, transparent) 0%, transparent 34%); }
  .photo .copy { left: 64px; bottom: 96px; width: 620px; }
  /* plate: the art on a panel at the right, the name on the paper */
  .plate .panel { position: absolute; right: 0; top: 0; bottom: 12px; width: 520px; background: var(--panel); }
  .plate .pic { right: 20px; top: 40px; width: 480px; height: 530px; object-fit: contain; }
  .plate .copy { left: 64px; bottom: 96px; width: 570px; }
  /* type: the name is the picture */
  .type .copy { left: 64px; bottom: 108px; width: 1072px; }
  .name + .tag { margin-top: 24px; }
</style></head><body>
<div class="card ${layout}" id="card">
  ${layout === 'plate' ? '<div class="panel"></div>' : ''}
  ${layout !== 'type' && img ? `<img class="pic" id="pic" src="${img}">` : ''}
  ${layout === 'photo' ? '<div class="shade"></div>' : ''}
  <div class="mark"><img src="${markUrl}" width="76" height="76" alt=""></div>
  <div class="copy" id="copy"><div class="name" id="name">${esc(b.name)}</div>${b.tagline ? `<div class="tag" id="tag">${esc(b.tagline)}</div>` : ''}</div>
  ${b.site ? `<div class="host">${esc(host(b.site))}</div>` : ''}
  <div class="bar"></div>
</div>
<script>
  window.__ready = (async () => {
    const fams = [${JSON.stringify(f.display)}, ${JSON.stringify(f.text)}, ${JSON.stringify(f.data)}];
    try { await Promise.all(fams.flatMap(n => [document.fonts.load('${f.weight} 100px "' + n + '"'), document.fonts.load('400 20px "' + n + '"'), document.fonts.load('600 20px "' + n + '"')])); await document.fonts.ready; } catch (e) {}
    const pic = document.getElementById('pic');
    if (pic && !pic.complete) await new Promise(r => { pic.onload = pic.onerror = r; });
    const mk = document.querySelector('.mark img'); if (!mk.complete) await new Promise(r => { mk.onload = mk.onerror = r; });
    const name = document.getElementById('name'), copy = document.getElementById('copy');
    const L = ${JSON.stringify(layout)};
    const maxH = 300, max = L === 'type' ? 330 : 190, min = 58;
    let s = max; name.style.fontSize = s + 'px';
    // as big as the space allows: wrapped lines never taller than the budget, no word wider than the column
    while ((name.scrollHeight > maxH || name.scrollWidth > copy.clientWidth + 1) && s > min) { s -= 4; name.style.fontSize = s + 'px'; }
    return { size: s, fonts: fams.map(n => [n, [...document.fonts].some(f => f.family.replace(/["']/g, '') === n && f.status === 'loaded')]), pic: pic ? [pic.naturalWidth, pic.naturalHeight] : null };
  })();
</script></body></html>`;
}

function headSnippet(b, cardName, hasSvg) {
  const B = b.base, abs = shareBase(b.site, B);
  const alt = b.alt || (b.tagline ? `${b.name}: ${b.tagline}` : b.name);
  const title = b.tagline ? `${b.name}: ${b.tagline.replace(/\.$/, '')}` : b.name;
  const lines = [
    `<link rel="icon" href="${B}favicon.ico" sizes="48x48">`,
    hasSvg ? `<link rel="icon" href="${B}favicon.svg" type="image/svg+xml">` : '',
    `<link rel="icon" href="${B}icon-32.png" type="image/png" sizes="32x32">`,
    `<link rel="apple-touch-icon" href="${B}apple-touch-icon.png">`,
    `<link rel="manifest" href="${B}site.webmanifest">`,
    `<meta name="theme-color" content="${b.colors.bg}">`,
    b.tagline ? `<meta name="description" content="${esc(b.tagline)}">` : '',
    '<meta property="og:type" content="website">',
    `<meta property="og:site_name" content="${esc(b.name)}">`,
    `<meta property="og:title" content="${esc(title)}">`,
    b.tagline ? `<meta property="og:description" content="${esc(b.tagline)}">` : '',
    b.site ? `<meta property="og:url" content="${b.site}/">` : '',
    `<meta property="og:image" content="${abs || B}${cardName}">`,
    '<meta property="og:image:width" content="1200">', '<meta property="og:image:height" content="630">',
    `<meta property="og:image:alt" content="${esc(alt)}">`,
    '<meta name="twitter:card" content="summary_large_image">',
    `<meta name="twitter:title" content="${esc(title)}">`,
    b.tagline ? `<meta name="twitter:description" content="${esc(b.tagline)}">` : '',
    `<meta name="twitter:image" content="${abs || B}${cardName}">`,
    `<meta name="twitter:image:alt" content="${esc(alt)}">`,
  ].filter(Boolean);
  return lines.join('\n') + '\n';
}

async function main() {
  const o = args();
  const b = await brandFrom(o);
  await fs.mkdir(b.out, { recursive: true });
  const auditSrc = await fs.readFile(path.join(HERE, '..', '..', 'sauce-responsive', 'scripts', 'audit.js'), 'utf8').catch(() => null);
  const { cdp, proc, dir, ws } = await launch(findChrome(o.chrome), o.chromeArgs);
  const problems = [];
  try {
    const { targetId } = await cdp.send('Target.createTarget', { url: 'about:blank' });
    const { sessionId: s } = await cdp.send('Target.attachToTarget', { targetId, flatten: true });
    await cdp.send('Page.enable', {}, s); await cdp.send('Runtime.enable', {}, s);
    const evaluate = async expr => {
      const r = await cdp.send('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true }, s);
      if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text);
      return r.result.value;
    };
    const tmp = path.join(b.out, '.brand-tmp.html');
    const open = async html => {
      await fs.writeFile(tmp, html);
      const loaded = cdp.once('Page.loadEventFired', s);
      await cdp.send('Page.navigate', { url: pathToFileURL(tmp).href }, s);
      await loaded;
    };

    await cdp.send('Emulation.setDeviceMetricsOverride', { width: 1200, height: 630, deviceScaleFactor: 1, mobile: false }, s);
    await open(`<!doctype html><html><head>${b.fonts.url ? `<link rel="stylesheet" href="${esc(b.fonts.url)}">` : ''}</head><body style="margin:0"></body></html>`);
    const ic = await evaluate(iconsScript(b));
    if (ic.fontOk === false) problems.push(`icon font "${b.fonts.display}" not loaded (offline?); the letters used a fallback`);
    const w = (n, d) => fs.writeFile(path.join(b.out, n), dataToBuf(d));
    await Promise.all([
      w('icon-32.png', ic['icon-32']), w('apple-touch-icon.png', ic['apple-touch-icon']), w('icon-192.png', ic['icon-192']),
      w('icon-512.png', ic['icon-512']), w('icon-maskable-512.png', ic['icon-maskable-512']),
      fs.writeFile(path.join(b.out, 'favicon.ico'), ico([{ size: 16, buf: dataToBuf(ic['icon-16']) }, { size: 32, buf: dataToBuf(ic['icon-32']) }, { size: 48, buf: dataToBuf(ic['icon-48']) }])),
    ]);
    let hasSvg = false;
    if (b.symbol && /\.svg$/i.test(b.symbol)) { await fs.copyFile(b.symbol, path.join(b.out, 'favicon.svg')); hasSvg = true; }
    const mbase = b.base.startsWith('/') ? b.base : '';
    await fs.writeFile(path.join(b.out, 'site.webmanifest'), JSON.stringify({
      name: b.name, short_name: b.name.length > 14 ? b.name.split(/\s+/).filter(x => !/^(the|a|an)$/i.test(x))[0] || b.name : b.name,
      description: b.tagline || undefined, start_url: b.base.startsWith('/') ? b.base : undefined, display: 'standalone', theme_color: b.colors.bg, background_color: b.colors.bg,
      icons: [{ src: mbase + 'icon-192.png', sizes: '192x192', type: 'image/png' }, { src: mbase + 'icon-512.png', sizes: '512x512', type: 'image/png' },
        { src: mbase + 'icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' }],
    }, null, 2) + '\n');

    let layout = b.layout || (b.image ? 'photo' : 'type');
    if (!b.layout && b.image) {
      await open(`<img id="p" src="${pathToFileURL(b.image).href}">`);
      const [pw, ph] = await evaluate(`new Promise(r => { const p = document.getElementById('p'); const d = () => r([p.naturalWidth, p.naturalHeight]); p.complete ? d() : (p.onload = p.onerror = d); })`);
      layout = pw / Math.max(1, ph) >= 1.35 ? 'photo' : 'plate';
    }
    await open(cardHtml(b, layout, pathToFileURL(path.join(b.out, 'icon-192.png')).href));
    const info = await evaluate('window.__ready');
    const missing = info.fonts.filter(([, ok]) => !ok).map(([n]) => n);
    if (missing.length) problems.push(`fonts not loaded (offline?): ${missing.join(', ')}; the card used a fallback`);
    const jpeg = layout === 'photo';
    const cardName = jpeg ? 'og.jpg' : 'og.png';
    const shot = await cdp.send('Page.captureScreenshot', jpeg ? { format: 'jpeg', quality: 90, clip: { x: 0, y: 0, width: 1200, height: 630, scale: 1 } } : { format: 'png', clip: { x: 0, y: 0, width: 1200, height: 630, scale: 1 } }, s);
    await fs.writeFile(path.join(b.out, cardName), Buffer.from(shot.data, 'base64'));
    if (auditSrc) {
      const rep = await evaluate(auditSrc + '\n;sauceAudit()');
      for (const x of [...rep.fails, ...rep.warns].filter(x => ['ink-clipped', 'ink-overlap', 'overflow', 'clipped'].includes(x.rule))) problems.push(`card ${x.rule}: ${x.msg}`);
    }
    await fs.writeFile(path.join(b.out, 'brand-head.html'), headSnippet(b, cardName, hasSvg));
    await fs.rm(tmp, { force: true });

    const alt = b.alt || (b.tagline ? `${b.name}: ${b.tagline}` : b.name);
    console.log(`brand for "${b.name}" (${b.theme}; icon mark: ${ic.motif}; card layout: ${layout})`);
    console.log(`  wrote to ${b.out}`);
    console.log(`  ${cardName}  favicon.ico  icon-32.png  apple-touch-icon.png  icon-192.png  icon-512.png  icon-maskable-512.png  site.webmanifest  brand-head.html${hasSvg ? '  favicon.svg' : ''}`);
    console.log(`  paste brand-head.html inside every page's <head>; the files are served from ${b.base}`);
    console.log(`  card name set at ${info.size}px; alt text: ${alt}`);
    if (!b.symbol && !b.monogram) console.log(`  note: no "symbol", so the icon is the name's first letter in a ${ic.motif}. A client with no letter logo gets a mark drawn for them: node marks.mjs --name "${b.name}" --brief "..." and pass the chosen file as "symbol".`);
    if (!b.site) console.log('  note: no "site" given, so og:image is a root-relative path; social platforms need an absolute URL, so set "site" and run again.');
  } finally {
    try { ws.close(); } catch (e) {}
    proc.kill();
    await fs.rm(dir, { recursive: true, force: true }).catch(() => {});
  }
  if (problems.length) { for (const p of problems) console.error('  PROBLEM  ' + p); process.exit(1); }
}

main().catch(e => { console.error(e.stack || e.message); process.exit(1); });
