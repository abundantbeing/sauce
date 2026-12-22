#!/usr/bin/env node
import { spawn } from 'node:child_process';
import fs from 'node:fs/promises';
import fss from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { fileURLToPath } from 'node:url';
import { tally } from './tally.mjs';
import { BROWSER_TEXT_SIZE, CHEAP, DEVICES, LARGER, PAGE_TEXT_SIZE, flatten, ignoresSetting, lines, ranges, scaleRoot, walk, whenLarger } from './between.mjs';
import { decode } from './png.mjs';
import { judge, pickMarker, say } from './ink.mjs';

const HELP = `sauce-responsive sweep: load a page at every width and theme in headless Chrome, run the
audit, and save screenshots and a report. Node 22+ (it uses the built-in WebSocket); no
packages to install. Talks to Chrome over the DevTools protocol directly.

  node sweep.mjs <url> [--widths 1920,1440,1024,768,390,360,320] [--themes light,dark]
                       [--out .sauce/sweep] [--full] [--journey] [--landscape] [--short] [--reduce]
                       [--quick] [--silhouette] [--all] [--chrome PATH] [--chrome-arg FLAG]
                       [--wait 1200] [--wait-for EXPR]

  --quick      the fast pass, for while you build (add --widths to run both): loads once each as a
               desktop, a tablet and a phone, steps through 24 widths from 320 to 1920 with only the
               layout checks, closes in on where each break starts and ends, and tells it as a range
               ("from 744 to 818") with a fix; then the same at 390 and 320 with the browser's own
               text size set to 20px and 24px
  --silhouette keep the first screen's layout at 1440 and 390 as a coarse grid of words, subject, action,
               menu and empty ground (.sauce/silhouette.json, and beside this build in the dealer's
               history), and warn when it is laid out like the last builds (look-alike)
  --all        the last check before a page is called done: the seven widths, then --quick, --journey,
               --landscape, --short and --silhouette
  --full       full-page screenshots (default: the first screen and one per screen down the page)
  --journey    also load narrow then widen, and load wide then narrow (catches measure-once bugs)
  --landscape  also a phone on its side (844x390)
  --short      also a short phone (375x667, the iPhone SE): menus, docks and sheets must fit it,
               and a short laptop (1440x720): a composed first screen shrinks as one, its foot still on screen
  --reduce     emulate prefers-reduced-motion: reduce
  --wait-for   a script expression to wait for (up to 30s) before the page is scrolled and shot,
               for a hero that plays out on load: --wait-for "document.body.dataset.ready"

Words over a photograph, a film, a canvas or a gradient are read against the real pixels behind them
(picture-contrast): the share of the letters that falls under 3 to 1, where, and what would fix it.

Every run also reports what blocks a render: a script that throws (page-error) and a file that fails
to load, a 404 included (request-failed), as FAIL; an error written to the console as WARN.

Above 1024px the page gets a mouse (pointer: fine, hover: hover), so loupes and hovers run;
at 1024px and below it gets a finger (pointer: coarse, hover: none).

Exit code 1 when any FAIL is found.`;

const HERE = path.dirname(fileURLToPath(import.meta.url));
const HEIGHTS = { 1920: 1080, 1440: 900, 1280: 800, 1024: 768, 834: 1112, 768: 1024, 430: 932, 414: 896, 390: 844, 375: 812, 360: 780, 320: 640 };

function args() {
  const a = process.argv.slice(2), o = { widths: [1920, 1440, 1024, 768, 390, 360, 320], themes: ['light', 'dark'], out: '.sauce/sweep', wait: 1200 };
  for (let i = 0; i < a.length; i++) {
    const k = a[i];
    if (k === '--widths') Object.assign(o, { widths: a[++i].split(',').map(Number), asked: true });
    else if (k === '--themes') o.themes = a[++i].split(',');
    else if (k === '--out') o.out = a[++i];
    else if (k === '--chrome') o.chrome = a[++i];
    else if (k === '--chrome-arg') (o.chromeArgs ??= []).push(a[++i]);
    else if (k === '--wait') o.wait = +a[++i];
    else if (k === '--wait-for') o.waitFor = a[++i];
    else if (k === '--full') o.full = true;
    else if (k === '--journey') o.journey = true;
    else if (k === '--landscape') o.landscape = true;
    else if (k === '--short') o.short = true;
    else if (k === '--reduce') o.reduce = true;
    else if (k === '--quick') o.quick = true;
    else if (k === '--silhouette') o.silhouette = true;
    else if (k === '--all') o.all = true;
    else if (k === '-h' || k === '--help') { console.log(HELP); process.exit(0); }
    else o.url = k;
  }
  if (o.all) Object.assign(o, { journey: true, landscape: true, short: true, silhouette: true });
  if (!o.url) { console.error('usage: node sweep.mjs <url> [options]   (--help for more)'); process.exit(2); }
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
    this.ws = ws; this.id = 0; this.pending = new Map(); this.waiters = []; this.listeners = [];
    ws.onmessage = e => {
      const m = JSON.parse(e.data);
      if (m.id && this.pending.has(m.id)) {
        const { res, rej } = this.pending.get(m.id); this.pending.delete(m.id);
        m.error ? rej(new Error(m.error.message)) : res(m.result);
      } else if (m.method) {
        for (const l of this.listeners) if (l.method === m.method) l.fn(m.params);
        this.waiters = this.waiters.filter(w => (w.method === m.method && (!w.session || w.session === m.sessionId)) ? (w.res(m.params), false) : true);
      }
    };
  }
  send(method, params = {}, sessionId) {
    const id = ++this.id;
    this.ws.send(JSON.stringify({ id, method, params, sessionId }));
    return new Promise((res, rej) => this.pending.set(id, { res, rej }));
  }
  on(method, fn) { this.listeners.push({ method, fn }); }
  once(method, session, ms = 30000) {
    return new Promise((res, rej) => {
      const w = { method, session, res };
      this.waiters.push(w);
      setTimeout(() => { this.waiters = this.waiters.filter(x => x !== w); rej(new Error('timeout waiting for ' + method)); }, ms);
    });
  }
}

const sleep = ms => new Promise(r => setTimeout(r, ms));

async function launch(chromePath, extra) {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'sauce-sweep-'));
  const proc = spawn(chromePath, [...chromeFlags(extra), '--headless=new', '--remote-debugging-port=0', `--user-data-dir=${dir}`, '--no-first-run',
    '--no-default-browser-check', '--hide-scrollbars', '--mute-audio', '--blink-settings=primaryPointerType=4,availablePointerTypes=4,primaryHoverType=2,availableHoverTypes=2', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', 'about:blank'],
    { stdio: 'ignore' });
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

async function main() {
  const o = args();
  const auditSrc = await fs.readFile(path.join(HERE, 'audit.js'), 'utf8');
  const marksSrc = await fs.readFile(path.join(HERE, 'marks.js'), 'utf8');
  const inkSrc = await fs.readFile(path.join(HERE, 'ink-page.js'), 'utf8');
  const out = path.resolve(o.out);
  await fs.mkdir(out, { recursive: true });
  const { cdp, proc, dir, ws } = await launch(findChrome(o.chrome), o.chromeArgs);
  const { targetId } = await cdp.send('Target.createTarget', { url: 'about:blank' });
  const { sessionId: s } = await cdp.send('Target.attachToTarget', { targetId, flatten: true });
  await cdp.send('Page.enable', {}, s);
  await cdp.send('Page.addScriptToEvaluateOnNewDocument', { source: marksSrc }, s);
  await cdp.send('Runtime.enable', {}, s);
  await cdp.send('Network.enable', {}, s);
  const errors = { thrown: new Set(), logged: new Set(), failed: new Set(), urls: new Map() };
  const short = (t) => String(t).replace(/\s+/g, ' ').trim().slice(0, 160);
  cdp.on('Runtime.exceptionThrown', (p) => errors.thrown.add(short(p.exceptionDetails.exception?.description?.split('\n')[0] || p.exceptionDetails.text)));
  cdp.on('Runtime.consoleAPICalled', (p) => { if (p.type === 'error') errors.logged.add(short(p.args.map((a) => a.value ?? a.description ?? '').join(' '))); });
  cdp.on('Network.requestWillBeSent', (p) => errors.urls.set(p.requestId, p.request.url));
  cdp.on('Network.responseReceived', (p) => { if (p.response.status >= 400) errors.failed.add(`${p.response.status} ${p.response.url}`); });
  cdp.on('Network.loadingFailed', (p) => { if (!p.canceled && p.errorText !== 'net::ERR_ABORTED') errors.failed.add(`${p.errorText} ${errors.urls.get(p.requestId) || ''}`.trim()); });
  const clearErrors = () => { errors.thrown.clear(); errors.logged.clear(); errors.failed.clear(); };
  function blockers(report) {
    for (const t of errors.thrown) report.fails.push({ rule: 'page-error', msg: `The page threw while loading: ${t}. A script that stops can leave a hero unbuilt, a reveal never shown or a control dead.` });
    for (const f of errors.failed) report.fails.push({ rule: 'request-failed', msg: `A file failed to load: ${f}. A missing font, picture or script shows as a fallback, an empty box or a dead control.` });
    for (const l of errors.logged) report.warns.push({ rule: 'console-error', msg: `The console logged an error: ${l}` });
    report.summary = report.summary.replace(/\d+ FAIL/, `${report.fails.length} FAIL`).replace(/\d+ WARN/, `${report.warns.length} WARN`);
  }

  async function size(w, h) {
    const phone = w <= 480;
    await cdp.send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: phone ? 2 : 1, mobile: phone, screenWidth: w, screenHeight: h }, s);
    await cdp.send('Emulation.setTouchEmulationEnabled', { enabled: w <= 1024, maxTouchPoints: w <= 1024 ? 5 : 1 }, s);
    touch = w <= 1024;
    await media();
  }
  let touch = false, lastTheme = 'light';
  async function media(theme = lastTheme) {
    lastTheme = theme;
    const hand = touch ? ['coarse', 'none'] : ['fine', 'hover'];
    await cdp.send('Emulation.setEmulatedMedia', { features: [
      { name: 'prefers-color-scheme', value: theme }, { name: 'prefers-reduced-motion', value: o.reduce ? 'reduce' : 'no-preference' },
      { name: 'pointer', value: hand[0] }, { name: 'any-pointer', value: hand[0] }, { name: 'hover', value: hand[1] }, { name: 'any-hover', value: hand[1] }] }, s);
  }
  const evaluate = async (expr) => (await cdp.send('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true }, s)).result.value;

  async function load(theme) {
    clearErrors();
    const loaded = cdp.once('Page.loadEventFired', s, 45000);
    await cdp.send('Page.navigate', { url: o.url }, s);
    await loaded;
    const end = await evaluate(`(async () => {
      const h = document.documentElement;
      if (h.hasAttribute('data-theme')) h.setAttribute('data-theme', ${JSON.stringify(theme)});
      if (document.fonts) await document.fonts.ready;
      const waitFor = ${JSON.stringify(o.waitFor || '')};
      let ready = true;
      if (waitFor) { ready = false; for (let t = 0; t < 300 && !ready; t++) { try { ready = !!(0, eval)(waitFor); } catch {} if (!ready) await new Promise(r => setTimeout(r, 100)); } }
      const step = innerHeight * 0.8;
      let wide = null;
      const widen = () => { const over = h.scrollWidth - h.clientWidth; if (over > 1 && (!wide || over > wide.over)) wide = { over, y: Math.round(scrollY) }; };
      const frames = () => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
      for (let y = 0; y < h.scrollHeight; y += step) { scrollTo({ top: y, behavior: 'instant' }); await frames(); await new Promise(r => setTimeout(r, 120)); widen(); }
      const pours = [];
      for (const box of document.querySelectorAll('[data-pour]')) {
        const lid = box.querySelector('[data-pour-lid]'), mouth = box.querySelector('[data-pour-mouth]'), items = [...box.querySelectorAll('[data-pour-item]')];
        if (!lid || !mouth || !items.length) { pours.push({ msg: 'A [data-pour] container needs a [data-pour-lid], a [data-pour-mouth] and [data-pour-item] pieces inside it, so the pour can be checked.' }); continue; }
        const at = box.getBoundingClientRect().top + scrollY;
        let rest = null;
        const seen = {};
        for (let y = Math.max(0, at - innerHeight * 1.2); y < at + box.offsetHeight + innerHeight * 0.4; y += 12) {
          scrollTo({ top: y, behavior: 'instant' });
          await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
          widen();
          const b = box.getBoundingClientRect(), l = lid.getBoundingClientRect(), m = mouth.getBoundingClientRect();
          if (!rest) rest = { x: l.left - b.left, y: l.top - b.top };
          const open = Math.abs(l.left - b.left - rest.x) > 2 || Math.abs(l.top - b.top - rest.y) > 2;
          const live = items.filter(it => +getComputedStyle(it).opacity > 0).map(it => it.getBoundingClientRect()).filter(r => r.width > 0 && r.bottom < m.top + 2);
          const head = document.querySelector('[data-nav]');
          const shut = head && !head.hasAttribute('data-hidden') && /fixed|sticky/.test(getComputedStyle(head).position) ? head.getBoundingClientRect().bottom : 0;
          if ((open || live.length) && (b.top < shut - 2 || b.bottom > innerHeight + 2)) seen.early = seen.early || Math.round(y);
          if (live.some(r => r.right > l.left && r.left < l.right && r.bottom > l.top && r.top < l.bottom)) seen.through = seen.through || Math.round(y);
          if (live.length && !open) seen.shut = seen.shut || Math.round(y);
          if (live.some(r => r.left + r.width / 2 < m.left || r.left + r.width / 2 > m.right)) seen.miss = seen.miss || Math.round(y);
        }
        const where = box.id ? '#' + box.id : box.className && typeof box.className === 'string' ? '.' + box.className.split(' ')[0] : box.tagName.toLowerCase();
        if (seen.early) pours.push({ msg: (where) + ': the lid opens or the pour runs at scroll ' + (seen.early) + 'px while the container is not wholly on screen. Drive the pour from the container’s own box, so it starts once all of it is in view below the bar and ends before it leaves, at every screen size.' });
        if (seen.through) pours.push({ msg: (where) + ': at scroll ' + (seen.through) + 'px a falling piece crosses the lid. Pieces fall into an open mouth only: move the lid clear of the stream before the first piece drops, and keep it clear until the last one is inside.' });
        if (seen.shut) pours.push({ msg: (where) + ': at scroll ' + (seen.shut) + 'px pieces fall while the lid is still on. Start the pour after the lid is off and close the lid after the last piece is in.' });
        if (seen.miss) pours.push({ msg: (where) + ': at scroll ' + (seen.miss) + 'px a falling piece is outside the mouth’s width. Aim the stream inside the opening.' });
      }
      scrollTo({ top: h.scrollHeight, behavior: 'instant' });
      const reached = h.scrollHeight;
      await new Promise(r => setTimeout(r, 1500));
      const settled = h.scrollHeight;
      scrollTo({ top: 0, behavior: 'instant' }); await frames(); await new Promise(r => setTimeout(r, 300));
      return { reached, settled, ready, wide, pours };
    })()`);
    await sleep(o.wait);
    return end;
  }

  function endSnap(report, end) {
    if (end && end.ready === false) {
      report.fails.push({ rule: 'wait-for', msg: `--wait-for ${o.waitFor} was still false after 30s, so the page never reached the state it was to be shot in.` });
      report.summary = report.summary.replace(/\d+ FAIL/, `${report.fails.length} FAIL`);
    }
    if (end && end.wide) {
      report.fails.push({ rule: 'scroll-wide', msg: `While scrolling, at ${end.wide.y}px down, the page grew ${end.wide.over}px wider than the screen and could be dragged sideways. Something that moves on scroll (a lid, a card, a drawing) left its section: keep moving pieces inside their section's box at every size, and clip the section on the x axis as a guard.` });
    }
    for (const f of (end && end.pours) || []) report.fails.push({ rule: 'pour', msg: f.msg });
    report.summary = report.summary.replace(/\d+ FAIL/, `${report.fails.length} FAIL`);
    if (!end || end.reached - end.settled <= 2) return;
    report.fails.push({ rule: 'end-snap', msg: `At the bottom the page was ${end.reached}px tall, then shrank to ${end.settled}px: it scrolls past the footer and snaps back. Something below the end moved or was removed as it arrived (see past-end).` });
    report.summary = report.summary.replace(/\d+ FAIL/, `${report.fails.length} FAIL`);
  }

  async function shoot(name) {
    const files = [];
    const m = await cdp.send('Page.getLayoutMetrics', {}, s);
    const vw = m.cssLayoutViewport.clientWidth, vh = m.cssLayoutViewport.clientHeight;
    const total = Math.min(m.cssContentSize.height, 14000);
    if (o.full) {
      const r = await cdp.send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: true, clip: { x: 0, y: 0, width: vw, height: total, scale: 1 } }, s);
      const f = path.join(out, `${name}-full.png`); await fs.writeFile(f, Buffer.from(r.data, 'base64')); files.push(f);
    } else {
      const screens = Math.min(6, Math.ceil(total / vh));
      for (let i = 0; i < screens; i++) {
        await evaluate(`scrollTo({ top: ${i * vh}, behavior: 'instant' }); new Promise(r => setTimeout(r, 450))`);
        const r = await cdp.send('Page.captureScreenshot', { format: 'png' }, s);
        const f = path.join(out, `${name}-${String(i + 1).padStart(2, '0')}.png`); await fs.writeFile(f, Buffer.from(r.data, 'base64')); files.push(f);
      }
      await evaluate("scrollTo({ top: 0, behavior: 'instant' }); new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)))");
    }
    return files;
  }

  const picture = async () => decode(Buffer.from((await cdp.send('Page.captureScreenshot', { format: 'png' }, s)).data, 'base64'));

  async function overPictures(report, stops) {
    await evaluate(inkSrc);
    const worst = new Map();
    for (const y of await evaluate(`__sauceInk.stops(${stops})`) || []) {
      const texts = await evaluate(`__sauceInk.hold(${y})`) || [];
      try {
        if (!texts.length) continue;
        const shown = await picture();
        await evaluate("__sauceInk.paint('transparent')");
        const hidden = await picture();
        const scale = hidden.width / await evaluate('window.visualViewport ? visualViewport.width : innerWidth');
        const marker = pickMarker(hidden, texts.flatMap(t => t.rects), scale);
        await evaluate(`__sauceInk.paint('rgb(${marker.join(', ')})')`);
        const shots = { shown, hidden, marked: await picture(), marker };
        for (const text of texts) {
          const found = judge(shots, text, { scale });
          const key = `${text.at}|${text.text}`;
          if (found?.level && found.share > (worst.get(key)?.found.share ?? 0)) worst.set(key, { text, found });
        }
      } finally { await evaluate('__sauceInk.release()'); }
    }
    for (const { text, found } of worst.values()) {
      (found.level === 'FAIL' ? report.fails : report.warns).push({ rule: 'picture-contrast', msg: say(text, found), at: text.at, share: found.share, worst: found.worst });
    }
    await evaluate("scrollTo({ top: 0, behavior: 'instant' }); new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)))");
  }

  const runs = [];
  let deskLinks;

  async function cheapAudit() {
    await evaluate('new Promise(r => requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(r, 120))))');
    const report = await evaluate(`sauceAudit(${JSON.stringify({ only: CHEAP, deskLinks })})`);
    if (!report) throw new Error('the page gave no answer to the layout checks; run the sweep without --quick to see its errors');
    if (report.width > 1024 && report.links.length > (deskLinks?.length ?? 0)) deskLinks = report.links;
    return flatten(report);
  }

  function tell(name, found) {
    const report = { fails: found.filter(f => f.level === 'FAIL'), warns: found.filter(f => f.level !== 'FAIL') };
    runs.push({ name, report, shots: [] });
    console.log(`${report.fails.length ? 'FAIL' : 'ok  '} ${name}: ${report.fails.length} FAIL, ${report.warns.length} WARN`);
    for (const f of [...report.fails, ...report.warns]) console.log(`  ${f.level} ${f.rule}  ${f.msg}`);
  }

  async function stepThrough(theme) {
    const seen = new Map();
    for (const { widths, height } of DEVICES) {
      await size(widths[widths.length - 1], height);
      await load(theme);
      await evaluate(auditSrc);
      const look = async (w) => { await size(w, height); return cheapAudit(); };
      for (const [w, found] of await walk(widths, look)) seen.set(w, found);
    }
    tell('between the widths', lines(ranges(seen)));
    return seen;
  }

  async function withLargerText(theme, seen) {
    const [first] = LARGER.widths, height = 800;
    await size(first, height);
    const usual = await evaluate(PAGE_TEXT_SIZE);
    const looks = [], notes = [];
    for (const px of LARGER.sizes) {
      await size(first, height);
      await cdp.send('Page.setFontSizes', { fontSizes: { standard: px, fixed: Math.round(px * 13 / 16) } }, s).catch(() => {});
      await load(theme);
      await evaluate(auditSrc);
      const asked = Math.abs(await evaluate(BROWSER_TEXT_SIZE) - px) < 1;
      if (!asked) await evaluate(scaleRoot(px));
      const now = await evaluate(PAGE_TEXT_SIZE);
      if (asked && px === Math.max(...LARGER.sizes) && ignoresSetting(usual, now, px)) {
        notes.push({ level: 'WARN', rule: 'text-setting', msg: `A visitor who sets the browser's text to ${px}px gets the same ${Math.round(usual)}px here: sizes written in px ignore the setting. Leave the root at 100% and write type in rem (clamp() with a rem part).` });
      }
      for (const width of LARGER.widths) {
        await size(width, height);
        looks.push({ size: px, width, findings: await cheapAudit() });
      }
    }
    await cdp.send('Page.setFontSizes', { fontSizes: { standard: 16, fixed: 13 } }, s).catch(() => {});
    tell('larger browser text', [...lines(whenLarger(looks, seen)), ...notes]);
  }

  async function takeSilhouette(theme) {
    const { SCREENS, advice, collect, keep, lookAlike, plan, silhouette } = await import('./silhouette.mjs');
    const layouts = {};
    for (const [name, { width, height }] of Object.entries(SCREENS)) {
      await size(width, height);
      await load(theme);
      layouts[name] = await evaluate(`(${collect})()`);
    }
    const grids = silhouette(layouts);
    keep(grids);
    const found = lookAlike();
    console.log(`     first screen: ${plan(grids.wide)}`);
    tell('silhouette', found ? [{ level: 'WARN', rule: 'look-alike', msg: advice(found) }] : []);
  }

  const sizes = o.widths.map(w => [w, HEIGHTS[w] || Math.round(w * 0.625)]);
  if (o.landscape) sizes.push([844, 390]);
  if (o.short) sizes.push([375, 667], [1440, 720]);
  const full = o.all || o.asked || !(o.quick || o.silhouette);
  for (const theme of full ? o.themes : []) {
    await media(theme);
    for (const [w, h] of sizes) {
      await size(w, h);
      const end = await load(theme);
      const report = await evaluate(`${auditSrc}\n;sauceAudit(${JSON.stringify({ deskLinks })})`);
      if (w > 1024 && !deskLinks) deskLinks = report.links;
      endSnap(report, end);
      blockers(report);
      for (const y of [12, 40]) {
        await cdp.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: w - 4, y }, s);
        await sleep(450);
        const edge = await evaluate(auditSrc + "\n;sauceAudit({ only: ['over-nav'] })");
        for (const f of edge.fails) {
          const seen = { ...f, msg: `${f.msg} (with the pointer on the right edge)` };
          if (!report.fails.some(g => g.msg === f.msg || g.msg === seen.msg)) report.fails.push(seen);
        }
      }
      await cdp.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: Math.round(w / 2), y: Math.round(h / 2) }, s);
      const name = `${w}x${h}-${theme}`;
      const shots = await shoot(name);
      await overPictures(report, w === 1440 || w === 390 ? 8 : 4);
      report.summary = report.summary.replace(/\d+ FAIL/, `${report.fails.length} FAIL`).replace(/\d+ WARN/, `${report.warns.length} WARN`);
      runs.push({ name, report, shots });
      console.log(`${report.fails.length ? 'FAIL' : 'ok  '} ${report.summary}${tally(report.fails)}`);
    }
    if (o.journey) {
      for (const [from, to] of [[[390, 844], [1440, 900]], [[1440, 900], [390, 844]]]) {
        await size(...from); const end = await load(theme);
        await size(...to); await sleep(900);
        const report = await evaluate(auditSrc + '\n;sauceAudit()');
        if (end && end.ready === false) report.fails.push({ rule: 'wait-for', msg: `--wait-for ${o.waitFor} was still false after 30s.` });
        const name = `journey-${from[0]}-to-${to[0]}-${theme}`;
        const r = await cdp.send('Page.captureScreenshot', { format: 'png' }, s);
        const f = path.join(out, `${name}.png`); await fs.writeFile(f, Buffer.from(r.data, 'base64'));
        runs.push({ name, report, shots: [f] });
        console.log(`${report.fails.length ? 'FAIL' : 'ok  '} journey ${from[0]} -> ${to[0]} ${theme}: ${report.fails.length} FAIL, ${report.warns.length} WARN${tally(report.fails)}`);
      }
    }
  }

  if (o.quick || o.all) {
    await media(o.themes[0]);
    await withLargerText(o.themes[0], await stepThrough(o.themes[0]));
  }

  if (o.silhouette) {
    await media(o.themes[0]);
    await takeSilhouette(o.themes[0]);
  }

  const written = [`# Responsive sweep`, '', `URL: ${o.url}`, `Date: ${new Date().toISOString()}`, '', '| Run | FAIL | WARN |', '|---|---|---|',
    ...runs.map(r => `| ${r.name} | ${r.report.fails.length} | ${r.report.warns.length} |`), ''];
  for (const r of runs) {
    if (!r.report.fails.length && !r.report.warns.length) continue;
    written.push(`## ${r.name}`, '');
    for (const [k, list] of [['FAIL', r.report.fails], ['WARN', r.report.warns]]) {
      for (const f of list) {
        written.push(`- **${k}** \`${f.rule}\` ${f.msg}${f.at ? ` (\`${f.at}\`)` : ''}`);
        for (const c of (f.culprits || f.items || []).slice(0, 6)) written.push(`  - \`${c.at}\` ${c.over != null ? `+${c.over}px` : c.size || ''}`);
      }
    }
    written.push('', ...(r.shots.length ? ['Screenshots: ' + r.shots.map(f => path.basename(f)).join(', '), ''] : []));
  }
  await fs.writeFile(path.join(out, 'report.md'), written.join('\n'));
  await fs.writeFile(path.join(out, 'report.json'), JSON.stringify(runs.map(r => ({ name: r.name, ...r.report, shots: r.shots.map(f => path.basename(f)) })), null, 1));
  const failing = runs.filter(r => r.report.fails.length).length;
  console.log(`\n${runs.length} ${runs.length === 1 ? 'run' : 'runs'}, ${failing} with FAIL. Report: ${path.join(out, 'report.md')}`);
  try { await cdp.send('Browser.close'); } catch (e) {}
  ws.close(); proc.kill();
  await sleep(300);
  await fs.rm(dir, { recursive: true, force: true }).catch(() => {});
  process.exit(failing ? 1 : 0);
}

main().catch(e => { console.error(e); process.exit(2); });
