#!/usr/bin/env node
import { spawn, spawnSync } from 'node:child_process';
import fs from 'node:fs/promises';
import fss from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { fileURLToPath, pathToFileURL } from 'node:url';

const HELP = `sauce-reduce: taste a page for tells, keep a copy of a live page to work on, and plate the
before and after. Node 22+ (built-in WebSocket); no packages. Talks to Chrome over the
DevTools protocol directly.

  node reduce.mjs check <url> [--as 3-colour] [--inventory "kiln,cone 6,glaze"]
                              [--width 1440] [--height 900] [--theme light|dark]   (default: the page's own)
                              [--out .sauce/reduce] [--wait 900] [--chrome PATH] [--chrome-arg FLAG]
      Runs tells.js, saves the first screen to <out>/shots/<label>.png (and, with tells on
      screen, <label>-marked.png with each one outlined), records the count in <out>/log.json
      and writes <out>/tells.md. Exit code 1 when any FAIL is found.

  node reduce.mjs save <url> <out.html> [--width 1440] [--height 900] [--theme light|dark]
      Keeps an editable copy of a live page: the rendered DOM without its scripts, styles
      inlined where they were built at runtime, a <base> so assets still load, and a
      screenshot of the live page beside it (<out>.live.png) to compare the copy against.

  node reduce.mjs film <before> <after> [--format wide|square|tall] [--name "Kiln Log"] [--crop-x 0]
                       [--out .sauce/reduce] [--no-video]
      The reduction as a film, played on the page itself: the tells are marked in red, boiled
      off, and an ember line sweeps down the screen while every word that survives glides and
      resizes to its new place. Writes <out>/plate/<format>-film.mp4 (about 8 seconds, needs
      ffmpeg), <format>-plate.png (before and after meeting at a seam) and two stills.
      wide is 1920x1080 with the count beside the screen; square 1080 and tall 1080x1350 crop
      close for feeds (--crop-x moves the crop across the page).

  node reduce.mjs plate [--out .sauce/reduce] [--video] [--format wide] [--name "Kiln Log"]
      From the checks in log.json: strip.png (every pass in order with its count), and the
      plate (and with --video the film) of the first and last check.`;

const HERE = path.dirname(fileURLToPath(import.meta.url));
const sleep = ms => new Promise(r => setTimeout(r, ms));

function help() {
  console.log(HELP);
}

function args() {
  const a = process.argv.slice(2);
  const need = (i, k) => { if (a[i] === undefined || (k !== '--chrome-arg' && a[i].startsWith('--'))) { console.error(`${k} needs a value${k === "--inventory" ? `, as in --inventory "kiln,cone 6,glaze"` : ""}`); process.exit(2); } return a[i]; };
  const o = { cmd: a[0], pos: [], width: 1440, height: 900, theme: null, out: '.sauce/reduce', wait: 900 };
  for (let i = 1; i < a.length; i++) {
    const k = a[i];
    if (k === '--as') o.as = need(++i, k);
    else if (k === '--inventory') o.inventory = need(++i, k).split(',').map(s => s.trim()).filter(Boolean);
    else if (k === '--width') o.width = +need(++i, k);
    else if (k === '--height') o.height = +need(++i, k);
    else if (k === '--theme') o.theme = need(++i, k);
    else if (k === '--out') o.out = need(++i, k);
    else if (k === '--wait') o.wait = +need(++i, k);
    else if (k === '--chrome') o.chrome = need(++i, k);
    else if (k === '--chrome-arg') (o.chromeArgs ??= []).push(need(++i, k));
    else if (k === '--name') o.name = need(++i, k);
    else if (k === '--video') o.video = true;
    else if (k === '--no-video') o.video = false;
    else if (k === '--format') o.format = need(++i, k);
    else if (k === '--crop-x') o.cropX = +need(++i, k);
    else if (k === '-h' || k === '--help') { help(); process.exit(0); }
    else o.pos.push(k);
  }
  if (!['check', 'save', 'plate', 'film'].includes(o.cmd)) { help(); process.exit(o.cmd ? 2 : 0); }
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

class CDP {
  constructor(ws) {
    this.ws = ws; this.id = 0; this.pending = new Map(); this.waiters = [];
    ws.onmessage = e => {
      const m = JSON.parse(e.data);
      if (m.id && this.pending.has(m.id)) {
        const { res, rej } = this.pending.get(m.id); this.pending.delete(m.id);
        m.error ? rej(new Error(m.error.message)) : res(m.result);
      } else if (m.method) {
        this.waiters = this.waiters.filter(w => (w.method === m.method && (!w.session || w.session === m.sessionId)) ? (w.res(m.params), false) : true);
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
      setTimeout(() => { this.waiters = this.waiters.filter(x => x !== w); rej(new Error('timeout waiting for ' + method)); }, ms);
    });
  }
}

async function browser(o) {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'sauce-reduce-'));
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
    evaluate: async expr => {
      const r = await cdp.send('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true }, s);
      if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text);
      return r.result.value;
    },
    async size(w, h, dpr) {
      const phone = w <= 480;
      await cdp.send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: dpr || (phone ? 2 : 1), mobile: phone, screenWidth: w, screenHeight: h }, s);
    },
    async transparent(on) {
      await cdp.send('Emulation.setDefaultBackgroundColorOverride', on ? { color: { r: 0, g: 0, b: 0, a: 0 } } : {}, s);
    },
    async theme(t) {
      if (!t) return;
      await cdp.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: t }] }, s);
    },
    async load(url, settle = 900) {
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
    async shot(file, clip, format = 'png') {
      const opts = format === 'jpeg' ? { format, quality: 92 } : { format };
      const r = await cdp.send('Page.captureScreenshot', clip ? { ...opts, clip: { ...clip, scale: 1 } } : opts, s);
      await fs.writeFile(file, Buffer.from(r.data, 'base64'));
      return file;
    },
    async close() {
      try { await cdp.send('Browser.close'); } catch (e) {}
      ws.close(); proc.kill(); await sleep(300);
      await fs.rm(dir, { recursive: true, force: true }).catch(() => {});
    }
  };
  return b;
}

const toUrl = u => /^[a-z]+:\/\//i.test(u) ? u : pathToFileURL(path.resolve(u)).href;
const slug = s => String(s).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'check';
const passName = label => {
  const n = String(label).replace(/^\d+[-_ ]*/, '').replace(/[-_]+/g, ' ').trim();
  if (/^(before|original|start)$/i.test(n)) return 'Before';
  if (/^(after|final|done|served)$/i.test(n)) return 'After';
  return n ? n[0].toUpperCase() + n.slice(1) : String(label);
};

async function readLog(out) {
  try { return JSON.parse(await fs.readFile(path.join(out, 'log.json'), 'utf8')); } catch (e) { return []; }
}

const markRects = report => `(() => {
  const lists = ${JSON.stringify([...report.fails, ...report.warns].map(f => f.items.filter(i => i.at).map(i => ({ at: i.at, rule: f.rule }))))};
  const items = [];
  for (let i = 0; lists.some(l => l[i]); i++) for (const l of lists) if (l[i]) items.push(l[i]);
  const out = [], seen = new Set();
  for (const it of items) {
    let el = null; try { el = document.querySelector(it.at); } catch (e) {}
    if (!el || seen.has(el)) continue;
    const r = el.getBoundingClientRect();
    if (r.bottom < 0 || r.top > innerHeight || r.width < 4 || r.width > innerWidth * 0.9) continue;
    if (r.width * r.height > innerWidth * innerHeight * 0.2 || r.left < -20 || r.right > innerWidth + 20) continue;
    seen.add(el);
    out.push({ x: r.left, y: r.top, w: r.width, h: r.height, rule: it.rule });
    if (out.length >= 14) break;
  }
  return out;
})()`;

async function check(o) {
  const url = o.pos[0];
  if (!url) { console.error('usage: node reduce.mjs check <url> [--as label] [--inventory "a,b,c"]'); process.exit(2); }
  const out = path.resolve(o.out), shots = path.join(out, 'shots');
  await fs.mkdir(shots, { recursive: true });
  const log = await readLog(out);
  const label = slug(o.as || `check-${log.length}`);
  const tellsSrc = await fs.readFile(path.join(HERE, 'tells.js'), 'utf8');
  const b = await browser(o);
  try {
    await b.size(o.width, o.height);
    await b.theme(o.theme);
    await b.load(toUrl(url), o.wait);
    if (o.theme) await b.evaluate(`(() => { const h = document.documentElement; if (h.hasAttribute('data-theme')) h.setAttribute('data-theme', ${JSON.stringify(o.theme)}); })()`);
    const report = await b.evaluate(tellsSrc + `\n;sauceTells(${JSON.stringify({ inventory: o.inventory || [] })})`);
    const shot = await b.shot(path.join(shots, `${label}.png`));
    const rects = await b.evaluate(markRects(report));
    const marked = rects.length && await b.evaluate(`(() => {
      const layer = document.createElement('div');
      layer.id = 'sauce-reduce-marks';
      layer.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:2147483647';
      for (const r of ${JSON.stringify(rects)}) {
        const box = document.createElement('div');
        box.style.cssText = 'position:fixed;box-sizing:border-box;border:2px solid #ff3b2f;border-radius:2px;left:' + (r.x - 3) + 'px;top:' + (r.y - 3) + 'px;width:' + (r.w + 6) + 'px;height:' + (r.h + 6) + 'px';
        const tag = document.createElement('span');
        tag.textContent = r.rule;
        tag.style.cssText = 'position:absolute;left:-2px;' + (r.y > 24 ? 'top:-22px' : 'bottom:-22px') + ';background:#ff3b2f;color:#fff;font:600 11px/20px ui-monospace,Menlo,monospace;padding:0 6px;white-space:nowrap;border-radius:2px';
        box.appendChild(tag); layer.appendChild(box);
      }
      document.body.appendChild(layer);
      return true;
    })()`);
    let markedFile = null;
    if (marked) markedFile = await b.shot(path.join(shots, `${label}-marked.png`));
    await b.evaluate(`document.getElementById('sauce-reduce-marks')?.remove()`);

    const entry = { label, url, href: toUrl(url), at: new Date().toISOString(), width: o.width, height: o.height, theme: o.theme, tells: report.tells,
      fails: report.fails.length, warns: report.warns.length, shot: path.relative(out, shot), marked: markedFile ? path.relative(out, markedFile) : null,
      rules: Object.fromEntries([...report.fails, ...report.warns].map(f => [f.rule, f.count])), inventory: report.inventory };
    const i = log.findIndex(e => e.label === label);
    if (i >= 0) log[i] = entry; else log.push(entry);
    await fs.writeFile(path.join(out, 'log.json'), JSON.stringify(log, null, 1));

    const lines = [`# Tells: ${label}`, '', `URL: ${url}`, `Viewport: ${o.width}x${o.height}${o.theme ? ' ' + o.theme : ''}`, `Style tokens: ${report.style === 'sauce' ? 'a Sauce style is loaded, so its own tokens decide' : 'none found'}`,
      report.allowed.length ? `Allowed on purpose: ${report.allowed.join(', ')}` : '', '', `**${report.tells} tells**, ${report.fails.length} FAIL rules, ${report.warns.length} WARN rules.`, ''];
    if (report.inventory) lines.push(`Inventory on the first screen: ${report.inventory.shown.length ? report.inventory.shown.join(', ') : 'none'}${report.inventory.missing.length ? ` (missing: ${report.inventory.missing.join(', ')})` : ''}`, '');
    for (const [k, list] of [['FAIL', report.fails], ['WARN', report.warns]]) {
      for (const f of list) {
        lines.push(`- **${k}** \`${f.rule}\` x${f.count}: ${f.msg}`);
        for (const it of f.items) lines.push(`  - ${it.at ? `\`${it.at}\`` : ''}${it.text ? ` ${it.text.replace(/\|/g, '\\|')}` : ''}`);
      }
    }
    if (log.length > 1) {
      lines.push('', '## The run so far', '', '| Pass | Tells | FAIL | WARN |', '|---|---|---|---|', ...log.map(e => `| ${e.label} | ${e.tells} | ${e.fails} | ${e.warns} |`));
    }
    lines.push('', `Screenshot: shots/${label}.png${markedFile ? `, marked: shots/${label}-marked.png` : ''}`);
    await fs.writeFile(path.join(out, 'tells.md'), lines.filter((l, i, a) => l !== '' || a[i - 1] !== '').join('\n') + '\n');

    console.log(`${report.fails.length ? 'FAIL' : 'ok  '} ${label}: ${report.summary}`);
    for (const f of report.fails) console.log(`  FAIL ${f.rule} x${f.count}  ${f.items[0]?.text || f.items[0]?.at || ''}`.slice(0, 160));
    for (const f of report.warns) console.log(`  WARN ${f.rule} x${f.count}  ${f.items[0]?.text || f.items[0]?.at || ''}`.slice(0, 160));
    console.log(`Report: ${path.join(out, 'tells.md')}`);
    return report.fails.length ? 1 : 0;
  } finally { await b.close(); }
}

async function save(o) {
  const [url, file] = o.pos;
  if (!url || !file) { console.error('usage: node reduce.mjs save <url> <out.html>'); process.exit(2); }
  const b = await browser(o);
  try {
    await b.size(o.width, o.height);
    await b.theme(o.theme);
    await b.load(toUrl(url), Math.max(o.wait, 1500));
    const live = file.replace(/\.html?$/i, '') + '.live.png';
    await fs.mkdir(path.dirname(path.resolve(file)), { recursive: true });
    await b.shot(path.resolve(live));
    const html = await b.evaluate(`(() => {
      // freeze what the scripts built: lazy images resolved, canvases as pictures, runtime styles kept
      for (const img of document.images) { if (img.currentSrc) img.src = img.currentSrc; img.removeAttribute('loading'); img.removeAttribute('srcset'); }
      for (const c of document.querySelectorAll('canvas')) {
        try { const i = document.createElement('img'); i.src = c.toDataURL('image/png'); i.width = c.clientWidth; i.height = c.clientHeight; i.className = c.className; i.setAttribute('style', c.getAttribute('style') || ''); i.alt = ''; c.replaceWith(i); } catch (e) {}
      }
      const runtime = [];
      for (const sheet of [...document.styleSheets, ...(document.adoptedStyleSheets || [])]) {
        const owner = sheet.ownerNode;
        if (owner && owner.tagName === 'LINK') continue;
        try {
          const css = [...sheet.cssRules].map(r => r.cssText).join('\\n');
          if (owner && owner.tagName === 'STYLE' && owner.textContent.trim().length >= css.length * 0.5) continue;
          runtime.push(css);
        } catch (e) {}
      }
      const doc = document.documentElement.cloneNode(true);
      doc.querySelectorAll('script, link[rel="modulepreload"], link[rel="preload"][as="script"]').forEach(n => n.remove());
      const head = doc.querySelector('head');
      const base = document.createElement('base'); base.href = location.href;
      head.prepend(base);
      const meta = document.createElement('meta'); meta.name = 'sauce-reduce-source'; meta.content = location.href;
      head.prepend(meta);
      if (runtime.length) { const st = document.createElement('style'); st.setAttribute('data-sauce-reduce', 'runtime styles'); st.textContent = runtime.join('\\n'); head.appendChild(st); }
      return '<!doctype html>\\n' + doc.outerHTML;
    })()`);
    await fs.mkdir(path.dirname(path.resolve(file)), { recursive: true });
    await fs.writeFile(file, html);
    console.log(`Saved ${file} (${Math.round(html.length / 1024)} KB) and the live screenshot ${live}.`);
    console.log('Render the copy and compare it with the live screenshot before you start; script-drawn backgrounds do not survive, so describe them in the audit.');
    return 0;
  } finally { await b.close(); }
}

const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const FONT = path.join(HERE, '..', 'examples', 'fonts', 'bricolage-grotesque.woff2');

const WRAP_JS = `(() => {
  const nodes = [], out = [];
  const walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let t = walk.nextNode(); t; t = walk.nextNode()) {
    const p = t.parentElement;
    if (!t.textContent.trim() || !p || p.closest('svg,script,style,noscript,template,textarea,select,option')) continue;
    nodes.push(t);
  }
  nodes.forEach((t, i) => {
    const span = document.createElement('span');
    span.setAttribute('data-ink', i);
    t.replaceWith(span); span.appendChild(t);
    const cs = getComputedStyle(span);
    if (cs.visibility === 'hidden' || cs.display === 'none' || +cs.opacity === 0) return;
    const r = span.getBoundingClientRect();
    if (r.width < 2 || r.height < 2 || r.bottom < 0 || r.top > innerHeight || r.right < 0 || r.left > innerWidth) return;
    out.push({ text: t.textContent.replace(/\\s+/g, ' ').trim(), x: r.left, y: r.top, w: r.width, h: r.height });
  });
  // text cut out of a gradient is painted by its parent, so that parent belongs to the ink too
  for (const el of document.body.querySelectorAll('*')) {
    const cs = getComputedStyle(el);
    if (cs.backgroundClip === 'text' || cs.webkitBackgroundClip === 'text') el.setAttribute('data-ink-clip', '');
  }
  return out;
})()`;
const INK_CSS = 'html,body{background:transparent!important}body *{visibility:hidden!important}[data-ink],[data-ink-clip],[data-ink-clip] *{visibility:visible!important}';
const BARE_CSS = '[data-ink]{visibility:hidden!important}[data-ink-clip]{background-image:none!important}';
const FREEZE_JS = `(() => {
  const st = document.createElement('style');
  st.textContent = '*,*::before,*::after{transition:none!important;caret-color:transparent!important}';
  document.head.appendChild(st);
  for (const a of document.getAnimations()) { try { a.pause(); a.currentTime = 0; } catch (e) {} }
  scrollTo(0, 0);
})()`;

async function capture(b, url, dir, name, o, tellsSrc) {
  await b.size(o.width, o.height, 2);
  await b.theme(o.theme);
  await b.load(url, o.wait);
  if (o.theme) await b.evaluate(`(() => { const h = document.documentElement; if (h.hasAttribute('data-theme')) h.setAttribute('data-theme', ${JSON.stringify(o.theme)}); })()`);
  const report = await b.evaluate(tellsSrc + '\n;sauceTells()');
  const marks = await b.evaluate(markRects(report));
  await b.evaluate(FREEZE_JS);
  await sleep(150);
  const full = await b.shot(path.join(dir, `${name}-full.png`));
  const atoms = await b.evaluate(WRAP_JS);
  const layer = css => b.evaluate(`(() => { let s = document.getElementById('sauce-film-layer'); if (!s) { s = document.createElement('style'); s.id = 'sauce-film-layer'; document.head.appendChild(s); } s.textContent = ${JSON.stringify(css)}; })()`);
  await layer(INK_CSS); await b.transparent(true); await sleep(100);
  const ink = await b.shot(path.join(dir, `${name}-ink.png`));
  await b.transparent(false); await layer(BARE_CSS); await sleep(100);
  const bare = await b.shot(path.join(dir, `${name}-bare.png`));
  const rules = [...report.fails, ...report.warns].map(f => [f.rule, f.count]).sort((a, c) => c[1] - a[1]);
  return { url, full, ink, bare, atoms, marks, rules, tells: report.tells };
}

const tokens = s => s.toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g, '').match(/[a-z]+|\d+/g) || [];
function matchAtoms(A, B) {
  const ta = A.map(a => tokens(a.text)), tb = B.map(b => tokens(b.text)), cands = [];
  A.forEach((a, i) => {
    if (!ta[i].length) return;
    B.forEach((bb, j) => {
      if (!tb[j].length) return;
      const pool = [...tb[j]]; let common = 0;
      for (const t of ta[i]) { const k = pool.indexOf(t); if (k >= 0) { common++; pool.splice(k, 1); } }
      const score = common / Math.max(ta[i].length, tb[j].length);
      if (score < 0.5) return;
      cands.push({ i, j, score, d: Math.hypot(a.x + a.w / 2 - bb.x - bb.w / 2, a.y + a.h / 2 - bb.y - bb.h / 2) });
    });
  });
  cands.sort((p, q) => q.score - p.score || p.d - q.d);
  const ua = new Set(), ub = new Set(), pairs = [];
  for (const c of cands) if (!ua.has(c.i) && !ub.has(c.j)) { ua.add(c.i); ub.add(c.j); pairs.push([A[c.i], B[c.j]]); }
  return { pairs, gone: A.filter((_, i) => !ua.has(i)), born: B.filter((_, j) => !ub.has(j)) };
}

const LAYOUTS = {
  wide: { W: 1920, H: 1080, stage: { x: 64, y: 90, w: 1440, h: 900 }, panel: 'side' },
  square: { W: 1080, H: 1080, stage: { x: 40, y: 40, w: 1000, h: 820 }, panel: 'bottom' },
  tall: { W: 1080, H: 1350, stage: { x: 40, y: 168, w: 1000, h: 940 }, panel: 'tall' },
};

function filmPage(before, after, match, o) {
  const L = LAYOUTS[o.format] || LAYOUTS.wide, st = L.stage, pw = o.width, ph = o.height;
  const scale = Math.max(st.w / pw, st.h / ph);
  const ox = Math.max(0, Math.min(pw - st.w / scale, o.cropX != null && !isNaN(o.cropX) ? o.cropX : o.format === 'tall' ? (pw - st.w / scale) / 2 : 0));
  const url = f => pathToFileURL(f).href;
  const font = fss.existsSync(FONT) ? `@font-face{font-family:Film;src:url("${url(FONT)}") format("woff2-variations");font-weight:200 800;font-stretch:75% 100%}` : '';
  const data = {
    pw, ph, scale, ox, tellsB: before.tells, tellsA: after.tells,
    pairs: match.pairs.map(([a, bb]) => [a, bb]), gone: match.gone, born: match.born, marks: before.marks,
    img: { bInk: url(before.ink), aInk: url(after.ink) },
  };
  const side = L.panel === 'side', tall = L.panel === 'tall';
  const panel = side ? `
    <aside id="panel" style="left:${st.x + st.w + 56}px;top:${st.y}px;width:${L.W - st.x - st.w - 56 - 64}px;height:${st.h}px">
      <div><div class="name">${esc(o.name || 'Before and after')}</div><div class="sub">reduced with Sauce</div></div>
      <div class="count"><div class="from" id="from"></div><div class="num" id="num">0</div><div class="lab">tells</div><div class="bar"><i id="bar"></i></div></div>
      <ol id="phases"><li>Before</li><li>Tasting</li><li>Boiling off</li><li>Reducing</li><li>After</li></ol>
    </aside>` : `
    ${tall ? `<header id="top" style="left:${st.x}px;width:${st.w}px"><div class="name">${esc(o.name || 'Before and after')}</div><div class="sub">reduced with Sauce</div></header>` : ''}
    <footer id="panel" class="low" style="left:${st.x}px;top:${st.y + st.h + (tall ? 48 : 32)}px;width:${st.w}px">
      <div><div class="phase" id="phase">Before</div>${tall ? '' : `<div class="sub">${esc(o.name ? o.name + ', reduced with Sauce' : 'reduced with Sauce')}</div>`}</div>
      <div class="count"><div class="from" id="from"></div><span class="num" id="num">0</span><span class="lab">tells</span></div>
    </footer>`;
  return `<!doctype html><meta charset="utf-8"><style>${font}
  *{box-sizing:border-box;margin:0;padding:0}
  html,body{width:${L.W}px;height:${L.H}px;overflow:hidden;background:#161513;color:#ece8df;font:400 16px/1.3 Film,ui-sans-serif,system-ui,sans-serif;-webkit-font-smoothing:antialiased;font-variant-numeric:tabular-nums}
  #stage{position:absolute;left:${st.x}px;top:${st.y}px;width:${st.w}px;height:${st.h}px;overflow:hidden;border-radius:14px;background:#000}
  #stage::after{content:"";position:absolute;inset:0;border-radius:14px;box-shadow:inset 0 0 0 1px rgba(236,232,223,.12);pointer-events:none;z-index:9}
  #world{position:absolute;left:0;top:0;width:${pw}px;height:${ph}px;transform-origin:0 0;transform:scale(${scale}) translateX(${-ox}px)}
  .layer{position:absolute;left:0;top:0;width:${pw}px;height:${ph}px;display:block}
  .atom{position:absolute;left:0;top:0;transform-origin:0 0}
  .atom i{position:absolute;left:0;top:0;background-repeat:no-repeat;background-size:${pw}px ${ph}px;transform-origin:0 0}
  .mark{position:absolute;border:2px solid #ff3b2f;border-radius:3px;opacity:0}
  .mark b{position:absolute;left:-2px;bottom:100%;margin-bottom:4px;background:#ff3b2f;color:#fff;font:600 12px/22px Film,ui-sans-serif,system-ui;padding:0 7px;border-radius:3px;white-space:nowrap}
  .mark.low b{bottom:auto;top:100%;margin:4px 0 0}
  #line{position:absolute;left:0;top:0;width:${pw}px;height:90px;opacity:0;background:linear-gradient(to bottom,rgba(255,138,42,0),rgba(255,138,42,.16) 86%,#ff8a2a 97%,rgba(255,200,140,.9) 100%)}
  .chip{position:absolute;top:18px;z-index:8;background:rgba(22,21,19,.88);color:#ece8df;font:500 15px/1 Film,ui-sans-serif,system-ui;padding:9px 12px;border-radius:8px;display:none}
  #seam{position:absolute;top:0;bottom:0;width:3px;margin-left:-1.5px;background:#ff8a2a;display:none;z-index:8}
  #panel{position:absolute;display:flex;flex-direction:column;justify-content:space-between}
  .name{font:640 ${side ? 34 : 44}px/1.05 Film,ui-sans-serif,system-ui;letter-spacing:-.02em;font-variation-settings:"opsz" 96}
  .sub{color:#958f84;font-size:${side ? 18 : 20}px;margin-top:8px}
  .num{font:600 ${side ? 132 : 96}px/.9 Film,ui-sans-serif,system-ui;letter-spacing:-.04em;color:#ff8a2a;font-variation-settings:"opsz" 96;display:block}
  .lab{font-size:${side ? 22 : 24}px;color:#958f84;margin-top:${side ? 10 : 0}px;display:block}
  .from{font-size:18px;color:#958f84;margin-bottom:10px;min-height:22px}
  .bar{height:4px;background:rgba(236,232,223,.1);border-radius:2px;margin-top:22px;overflow:hidden}
  .bar i{display:block;height:100%;width:0;background:#ff8a2a;border-radius:2px}
  #phases{list-style:none;display:grid;gap:12px;font-size:22px}
  #phases li{color:rgba(236,232,223,.28);display:flex;align-items:center;gap:12px}
  #phases li::before{content:"";width:8px;height:8px;border-radius:2px;background:currentColor;opacity:.6}
  #phases li.past{color:rgba(236,232,223,.5)}
  #phases li.now{color:#ece8df}
  #phases li.now::before{background:#ff8a2a;opacity:1}
  #panel.low{flex-direction:row;align-items:flex-end;height:auto}
  .low .phase{font:600 40px/1 Film,ui-sans-serif,system-ui;letter-spacing:-.02em}
  .low .count{text-align:right;display:flex;align-items:baseline;gap:12px;flex-wrap:wrap;justify-content:flex-end}
  .low .from{width:100%;margin:0}
  #top{position:absolute;top:56px}
  </style>
  <div id="stage"><div id="world">
    <img id="bb" class="layer" src="${url(before.bare)}">
    <div id="abwrap" class="layer" style="clip-path:inset(0 0 100% 0)"><img id="ab" class="layer" src="${url(after.bare)}"></div>
    <img id="bf" class="layer" src="${url(before.full)}" style="display:none">
    <div id="afwrap" class="layer" style="display:none"><img class="layer" src="${url(after.full)}"></div>
    <div id="atoms"></div><div id="marks"></div><div id="line"></div><div id="seam"></div>
  </div><div class="chip" id="chipB">Before</div><div class="chip" id="chipA">After</div></div>
  ${panel}
  <script>
  const D = ${JSON.stringify(data)};
  const M0 = .6, B0 = 2.2, W0 = 2.75, WD = 2.1, END = 8.2, PAD = 3;
  const E = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2, EO = t => 1 - Math.pow(1 - t, 3);
  const C = v => Math.max(0, Math.min(1, v)), P = (t, s, d) => C((t - s) / d), lerp = (a, b, p) => a + (b - a) * p;
  const ES = t => -(Math.cos(Math.PI * t) - 1) / 2; // the line moves at an even pace, easing only at its ends
  const lineY = t => -90 + (D.ph + 180) * ES(P(t, W0, WD));
  const pass = y => { for (let t = W0; t <= W0 + WD; t += .005) if (lineY(t) >= y) return t; return W0 + WD; };
  const $ = id => document.getElementById(id);
  const crop = (src, r) => { const i = document.createElement('i'); i.style.cssText = 'width:' + (r.w + PAD * 2) + 'px;height:' + (r.h + PAD * 2) + 'px;background-image:url("' + src + '");background-position:' + -(r.x - PAD) + 'px ' + -(r.y - PAD) + 'px'; return i; };
  const atom = (...kids) => { const d = document.createElement('div'); d.className = 'atom'; kids.forEach(k => d.appendChild(k)); $('atoms').appendChild(d); return d; };
  const pairs = D.pairs.map(([a, b]) => { const f = crop(D.img.bInk, a), t = crop(D.img.aInk, b); return { a, b, f, t, el: atom(f, t), s: pass(Math.min(a.y, b.y)) - .15 }; });
  const gone = D.gone.map((a, k) => ({ a, el: atom(crop(D.img.bInk, a)), s: B0 + .1 + (D.gone.length > 1 ? k / (D.gone.length - 1) : 0) * .55 }));
  const born = D.born.map(b => ({ b, el: atom(crop(D.img.aInk, b)), s: pass(b.y) + .05 }));
  // each tag sits above its box, or below it, or not at all: never on top of another tag
  const placed = [], hit = r => placed.some(p => r.x < p.x + p.w + 4 && p.x < r.x + r.w + 4 && r.y < p.y + p.h + 2 && p.y < r.y + r.h + 2);
  const marks = D.marks.map((m, k) => {
    const d = document.createElement('div'); d.className = 'mark';
    d.style.cssText = 'left:' + (m.x - 4) + 'px;top:' + (m.y - 4) + 'px;width:' + (m.w + 8) + 'px;height:' + (m.h + 8) + 'px';
    const tw = 16 + m.rule.length * 7.4, above = { x: m.x - 6, y: m.y - 32, w: tw, h: 22 }, below = { x: m.x - 6, y: m.y + m.h + 8, w: tw, h: 22 };
    const spot = above.y > 0 && !hit(above) ? above : !hit(below) ? below : null;
    if (spot) { const tag = document.createElement('b'); tag.textContent = m.rule; if (spot === below) d.classList.add('low'); d.appendChild(tag); placed.push(spot); }
    $('marks').appendChild(d); return { d, k };
  });
  const phases = [...document.querySelectorAll('#phases li')];
  window.ready = Promise.all([...document.images].map(i => i.decode().catch(() => {}))).then(() => document.fonts.ready);
  window.END = END;
  window.render = t => {
    const boil = E(P(t, B0, .9)), y = lineY(t);
    $('bb').style.filter = 'saturate(' + (1 - .8 * boil) + ') brightness(' + (1 - .14 * boil) + ')';
    $('abwrap').style.clipPath = 'inset(0 0 ' + Math.max(0, D.ph - y) + 'px 0)';
    $('line').style.transform = 'translateY(' + (y - 90) + 'px)';
    $('line').style.opacity = t > W0 && t < W0 + WD ? 1 : 0;
    for (const m of marks) {
      const a = EO(P(t, M0 + m.k * .07, .28)), g = E(P(t, B0 + m.k * .035, .5));
      m.d.style.opacity = a * (1 - g);
      m.d.style.transform = 'translateY(' + (-22 * g) + 'px) scale(' + (1.06 - .06 * a) + ')';
    }
    for (const q of gone) {
      const g = E(P(t, q.s, .6));
      q.el.style.opacity = 1 - g;
      q.el.style.filter = g ? 'blur(' + (g * 3) + 'px)' : '';
      q.el.style.transform = 'translate(' + (q.a.x - PAD) + 'px,' + (q.a.y - PAD - 26 * g) + 'px)';
    }
    for (const q of pairs) {
      const p = E(P(t, q.s, .85)), fh = q.a.h + PAD * 2, th = q.b.h + PAD * 2, h = lerp(fh, th, p);
      q.el.style.transform = 'translate(' + lerp(q.a.x - PAD, q.b.x - PAD, p) + 'px,' + lerp(q.a.y - PAD, q.b.y - PAD, p) + 'px)';
      q.f.style.transform = 'scale(' + h / fh + ')'; q.t.style.transform = 'scale(' + h / th + ')';
      const x = C((p - .25) / .5); q.f.style.opacity = 1 - x; q.t.style.opacity = x;
    }
    for (const q of born) {
      const p = EO(P(t, q.s, .5));
      q.el.style.opacity = p;
      q.el.style.transform = 'translate(' + (q.b.x - PAD) + 'px,' + (q.b.y - PAD + 10 * (1 - p)) + 'px)';
    }
    const n = t < B0 ? D.tellsB * EO(P(t, M0, 1.3)) : lerp(D.tellsB, D.tellsA, E(P(t, B0, W0 + WD - B0 + .2)));
    $('num').textContent = Math.round(n).toLocaleString('en-US');
    $('num').style.color = Math.round(n) === D.tellsA && t > W0 ? '#ece8df' : '#ff8a2a';
    if ($('bar')) $('bar').style.width = (D.tellsB ? n / D.tellsB * 100 : 0) + '%';
    const ph = t < M0 ? 0 : t < B0 ? 1 : t < W0 ? 2 : t < W0 + WD + .2 ? 3 : 4;
    phases.forEach((li, i) => li.className = i < ph ? 'past' : i === ph ? 'now' : '');
    if ($('phase')) $('phase').textContent = ['Before', 'Tasting', 'Boiling off', 'Reducing', 'After'][ph];
  };
  // the still: before on the left, after on the right, meeting at an ember seam
  window.split = () => {
    for (const id of ['bb', 'abwrap', 'atoms', 'marks', 'line']) $(id).style.display = 'none';
    $('bf').style.display = 'block';
    const seam = D.ox + ${st.w} / D.scale / 2;
    Object.assign($('afwrap').style, { display: 'block', clipPath: 'inset(0 0 0 ' + seam + 'px)' });
    Object.assign($('seam').style, { display: 'block', left: seam + 'px' });
    $('chipB').style.cssText = 'display:block;left:18px'; $('chipA').style.cssText = 'display:block;left:' + (${st.w} / 2 + 18) + 'px';
    $('num').textContent = D.tellsA.toLocaleString('en-US'); $('num').style.color = '#ece8df';
    $('from').textContent = 'from ' + D.tellsB.toLocaleString('en-US');
    if ($('bar')) $('bar').style.width = '0';
    phases.forEach((li, i) => li.className = i < 4 ? 'past' : 'now');
    if ($('phase')) $('phase').textContent = 'Before and after';
  };
  </script>`;
}

const PLAIN = {
  'emoji-ui': 'emoji standing in for icons', 'emoji-text': 'emoji in the copy', glow: 'coloured glows', 'hue-gradient': 'colour gradients', 'gradient-text': 'gradient text',
  'colour-wash': 'colour washes', shadow: 'shadows', glass: 'frosted glass', filler: 'filler words', shout: 'exclamation marks', 'em-dash': 'em dashes', greeting: 'a greeting for a title',
  numbering: 'decorative numbering', claim: 'unchecked claims', placeholder: 'placeholder numbers', 'tracked-caps': 'tracked capitals', eyebrow: 'eyebrow labels', 'heavy-heading': 'heavy headings',
  'transition-all': 'catch-all transitions', loop: 'loops that never stop', 'hover-lift': 'hover jumps', badge: 'badges', pills: 'pills on everything', 'cta-pileup': 'a pile of buttons',
  'icon-grid': 'a grid of icon cards', rainbow: 'a rainbow chart', 'trusted-strip': 'a trusted-by strip', 'off-grid': 'hand-typed spacing', uneven: 'uneven padding',
  'ink-sprawl': 'too many text colours', 'size-sprawl': 'too many sizes', 'default-face': 'a default typeface', 'number-format': 'mixed number formats', 'proportional-figures': 'figures that do not line up'
};
const UNCOUNTED = new Set(['gradient-text', 'glass', 'ink-sprawl', 'size-sprawl', 'default-face', 'pills', 'cta-pileup', 'icon-grid', 'rainbow', 'trusted-strip', 'number-format', 'proportional-figures', 'off-grid', 'uneven', 'transition-all', 'tracked-caps']);
function widePlate(before, after, o) {
  const url = f => pathToFileURL(f).href;
  const font = fss.existsSync(FONT) ? `@font-face{font-family:Film;src:url("${url(FONT)}") format("woff2-variations");font-weight:200 800}` : '';
  const sw = 872, sh = Math.round(sw * o.height / o.width), n = v => v.toLocaleString('en-US');
  const ORDER = ['emoji-ui', 'glow', 'hue-gradient', 'gradient-text', 'colour-wash', 'filler', 'shout', 'placeholder', 'greeting', 'numbering', 'rainbow', 'badge', 'claim', 'em-dash', 'loop', 'icon-grid', 'cta-pileup'];
  const rank = r => { const i = ORDER.indexOf(r); return i < 0 ? 99 : i; };
  const gone = [...before.rules].sort((x, y) => rank(x[0]) - rank(y[0]) || y[1] - x[1]).slice(0, 6).map(([r, c]) => `${c > 1 && !UNCOUNTED.has(r) && !/^a |^an /.test(PLAIN[r] || '') ? n(c) + ' ' : ''}${PLAIN[r] || r.replace(/-/g, ' ')}`);
  return `<!doctype html><meta charset="utf-8"><style>${font}
  *{box-sizing:border-box;margin:0}
  html,body{width:1920px;height:1080px;overflow:hidden;background:#161513;color:#ece8df;font:400 18px/1.35 Film,ui-sans-serif,system-ui,sans-serif;-webkit-font-smoothing:antialiased;font-variant-numeric:tabular-nums}
  header{position:absolute;left:64px;top:72px;right:64px;display:flex;align-items:baseline;justify-content:space-between}
  h1{font:640 46px/1 Film,ui-sans-serif,system-ui;letter-spacing:-.025em;font-variation-settings:"opsz" 96}
  header p{color:#958f84;font-size:22px}
  .pair{position:absolute;left:64px;top:236px;display:grid;grid-template-columns:${sw}px ${sw}px;gap:48px}
  figure img{display:block;width:${sw}px;height:${sh}px;border-radius:12px;box-shadow:0 0 0 1px rgba(236,232,223,.12)}
  figcaption{display:flex;justify-content:space-between;align-items:baseline;margin-top:22px}
  figcaption b{font:600 30px/1 Film,ui-sans-serif,system-ui;letter-spacing:-.015em}
  figcaption span{font:600 30px/1 Film,ui-sans-serif,system-ui;letter-spacing:-.02em}
  figcaption span small{font-size:20px;font-weight:400;color:#958f84;margin-left:8px;letter-spacing:0}
  .hot{color:#ff8a2a}
  footer{position:absolute;left:64px;right:64px;bottom:72px;color:#958f84;font-size:20px;border-top:1px solid rgba(236,232,223,.12);padding-top:22px}
  footer b{color:#ece8df;font-weight:500}
  </style>
  <header><h1>${esc(o.name || 'Before and after')}</h1><p>reduced with Sauce</p></header>
  <div class="pair">
    <figure><img src="${url(before.full)}"><figcaption><b>Before</b><span class="hot">${n(before.tells)}<small>tells</small></span></figcaption></figure>
    <figure><img src="${url(after.full)}"><figcaption><b>After</b><span>${n(after.tells)}<small>tells</small></span></figcaption></figure>
  </div>
  ${gone.length ? `<footer><b>Boiled off:</b> ${esc(gone.join(', '))}${before.rules.length > 6 ? ` and ${before.rules.length - 6} more kinds` : ''}.</footer>` : ''}`;
}

async function makeFilm(o, beforeUrl, afterUrl) {
  const out = path.resolve(o.out), dir = path.join(out, 'plate'), work = path.join(dir, '_capture');
  await fs.mkdir(work, { recursive: true });
  const tellsSrc = await fs.readFile(path.join(HERE, 'tells.js'), 'utf8');
  const fmt = LAYOUTS[o.format] ? o.format : 'wide', L = LAYOUTS[fmt];
  const b = await browser(o);
  try {
    const before = await capture(b, beforeUrl, work, 'before', o, tellsSrc);
    const after = await capture(b, afterUrl, work, 'after', o, tellsSrc);
    const match = matchAtoms(before.atoms, after.atoms);
    console.log(`Captured: ${before.tells} tells before, ${after.tells} after; ${match.pairs.length} words travel, ${match.gone.length} boil off, ${match.born.length} arrive.`);
    const page = path.join(work, 'film.html');
    await fs.writeFile(page, filmPage(before, after, match, { ...o, format: fmt }));
    await b.size(L.W, L.H, 1);
    await b.load(pathToFileURL(page).href, 100);
    await b.evaluate('window.ready');
    const at = async (t, file, format) => { await b.evaluate(`render(${t})`); return b.shot(file, null, format); };
    const end = await b.evaluate('END');
    const files = { tells: path.join(dir, `${fmt}-tells.png`), after: path.join(dir, `${fmt}-after.png`), plate: path.join(dir, `${fmt}-plate.png`) };
    await at(2.05, files.tells); await at(end, files.after);
    if (o.video !== false) {
      const ff = spawnSync('ffmpeg', ['-version']);
      if (ff.error) console.log('ffmpeg is not installed, so no film. Install it (brew install ffmpeg, winget install ffmpeg, apt install ffmpeg) and run again.');
      else {
        const fps = 30, frames = Math.round(end * fps), fdir = path.join(work, 'frames');
        await fs.mkdir(fdir, { recursive: true });
        for (let i = 0; i <= frames; i++) await at(i / fps, path.join(fdir, `f${String(i).padStart(4, '0')}.jpg`), 'jpeg');
        const film = path.join(dir, `${fmt}-film.mp4`);
        const r = spawnSync('ffmpeg', ['-y', '-framerate', String(fps), '-i', path.join(fdir, 'f%04d.jpg'), '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '18',
          '-pix_fmt', 'yuv420p', '-movflags', '+faststart', film], { stdio: 'pipe' });
        if (r.status) { console.error(String(r.stderr).split('\n').slice(-6).join('\n')); return 1; }
        await fs.rm(fdir, { recursive: true, force: true });
        console.log(`Film: ${film} (${(end).toFixed(1)}s)`);
      }
    }
    if (fmt === 'wide') {
      const f = path.join(work, 'plate.html');
      await fs.writeFile(f, widePlate(before, after, o));
      await b.load(pathToFileURL(f).href, 200);
      await b.evaluate('Promise.all([...document.images].map(i => i.decode())).then(() => document.fonts.ready)');
    } else await b.evaluate('split()');
    await b.shot(files.plate);
    console.log(`Stills: ${files.plate}, ${path.basename(files.tells)}, ${path.basename(files.after)}`);
    return 0;
  } finally { await b.close(); }
}

async function film(o) {
  const [before, after] = o.pos;
  if (!before || !after) { console.error('usage: node reduce.mjs film <before url or file> <after url or file> [--format wide|square|tall] [--name "Kiln Log"]'); process.exit(2); }
  return makeFilm(o, toUrl(before), toUrl(after));
}

async function plate(o) {
  const out = path.resolve(o.out);
  const log = await readLog(out);
  if (log.length < 2) { console.error(`Need at least two checks in ${path.join(out, 'log.json')} (a before and an after).`); process.exit(2); }
  const ordered = [...log].sort((a, b) => { const na = parseInt(a.label, 10), nb = parseInt(b.label, 10); return (isNaN(na) || isNaN(nb)) ? 0 : na - nb; });
  const first = ordered[0], last = ordered[ordered.length - 1];
  const dir = path.join(out, 'plate');
  await fs.mkdir(dir, { recursive: true });
  const cols = Math.min(ordered.length, 4), tw = 420, th = Math.round(tw * first.height / first.width), gap = 20, pad = 48;
  const rows = Math.ceil(ordered.length / cols), sw = pad * 2 + cols * tw + (cols - 1) * gap, sh = pad * 2 + 72 + rows * (th + 52) + (rows - 1) * gap;
  const font = fss.existsSync(FONT) ? `@font-face{font-family:Film;src:url("${pathToFileURL(FONT).href}") format("woff2-variations");font-weight:200 800}` : '';
  const html = `<!doctype html><meta charset="utf-8"><style>${font}*{box-sizing:border-box;margin:0}
    body{background:#161513;color:#ece8df;font:400 16px/1.3 Film,ui-sans-serif,system-ui;padding:${pad}px;-webkit-font-smoothing:antialiased;font-variant-numeric:tabular-nums}
    h1{font:640 30px/1 Film,ui-sans-serif,system-ui;letter-spacing:-.02em;display:flex;justify-content:space-between;align-items:baseline;height:72px}
    h1 span{font:400 18px Film,ui-sans-serif,system-ui;color:#958f84;letter-spacing:0}
    .g{display:grid;grid-template-columns:repeat(${cols},${tw}px);gap:${gap}px}
    .c img{display:block;width:${tw}px;height:${th}px;object-fit:cover;object-position:0 0;border-radius:8px;box-shadow:0 0 0 1px rgba(236,232,223,.12)}
    .l{display:flex;justify-content:space-between;align-items:baseline;margin-top:14px;font-size:18px}.l b{font-weight:560}.l span{color:#958f84}
    .c:last-child .l span{color:#ece8df}</style>
    <h1>${esc(o.name || 'The reduction')}<span>${first.tells.toLocaleString('en-US')} to ${last.tells.toLocaleString('en-US')} tells, pass by pass</span></h1>
    <div class="g">${ordered.map((e, i) => `<div class="c"><img src="${pathToFileURL(path.join(out, e.shot)).href}"><div class="l"><b>${i === 0 ? 'Before' : i === ordered.length - 1 ? 'After' : passName(e.label)}</b><span>${e.tells.toLocaleString('en-US')} tells</span></div></div>`).join('')}</div>`;
  const b = await browser(o);
  try {
    const f = path.join(dir, '_strip.html');
    await fs.writeFile(f, html);
    await b.size(sw, sh, 1);
    await b.load(pathToFileURL(f).href, 200);
    await b.shot(path.join(dir, 'strip.png'));
    await fs.rm(f);
  } finally { await b.close(); }
  console.log(`Strip: ${path.join(dir, 'strip.png')}`);
  return makeFilm({ ...o, video: !!o.video }, first.href || toUrl(first.url), last.href || toUrl(last.url));
}
const o = args();
const run = { check, save, plate, film }[o.cmd];
run(o).then(code => process.exit(code || 0)).catch(e => { console.error(/^Could not load/.test(e.message) ? e.message : e); process.exit(2); });
