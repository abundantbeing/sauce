#!/usr/bin/env node
import { spawn } from 'node:child_process';
import fs from 'node:fs/promises';
import fss from 'node:fs';
import path from 'node:path';
import os from 'node:os';

const HELP = `sauce-speed frames: what a page costs the browser, measured in headless Chrome over the DevTools
protocol. Node 22+ (it uses the built-in WebSocket); no packages to install.

  node frames.mjs <url> [--phone] [--cpu 4] [--until "<js>"] [--runs 3] [--ab <url2>]
                        [--idle 3] [--scroll] [--at 0.5] [--warm] [--json out.json]
                        [--trace out-trace.json] [--chrome PATH] [--chrome-arg FLAG]

  --phone    390x844 at 3x, touch, mobile; slows the CPU 4x unless --cpu says otherwise
  --cpu N    slow the CPU N times (4 is roughly a mid-range phone)
  --until    a JavaScript expression that turns true when the page is ready to use, for pages
             with an opening or a loader (default: the load event)
  --runs N   load N times and report the median of each number
  --ab URL2  load the two pages in turn (A, B, A, B ...) for --runs each and compare medians:
             the way to judge a change, since one load of each proves nothing
  --idle N   after the last load, record N seconds with nothing happening (default 3; 0 skips)
  --scroll   record those seconds while scrolling down the page with the wheel instead
  --at Y     scroll to Y first (pixels, or 0.5 for half way down the page)
  --warm     keep the browser cache between runs (default: every load is a first visit)
  --json F   also write every number to F
  --trace F  keep the last trace (open it in the Performance panel of Chrome DevTools)

Measure a production build, never a dev server: dev servers skip caching and minifying and
add their own work to every frame. Headless Chrome draws WebGL in software, so GPU-heavy
pages read slower here than on a real phone; compare runs with each other, not with a phone.`;

function args() {
  const a = process.argv.slice(2), o = { runs: 1, idle: 3 };
  for (let i = 0; i < a.length; i++) {
    const k = a[i];
    if (k === '--phone') o.phone = true;
    else if (k === '--cpu') o.cpu = +a[++i];
    else if (k === '--until') o.until = a[++i];
    else if (k === '--runs') o.runs = Math.max(1, +a[++i]);
    else if (k === '--ab') o.ab = a[++i];
    else if (k === '--idle') o.idle = +a[++i];
    else if (k === '--scroll') o.scroll = true;
    else if (k === '--at') o.at = +a[++i];
    else if (k === '--warm') o.warm = true;
    else if (k === '--json') o.json = a[++i];
    else if (k === '--trace') o.trace = a[++i];
    else if (k === '--chrome') o.chrome = a[++i];
    else if (k === '--chrome-arg') (o.chromeArgs ??= []).push(a[++i]);
    else if (k === '-h' || k === '--help') { console.log(HELP); process.exit(0); }
    else o.url = k;
  }
  if (!o.url) { console.error('usage: node frames.mjs <url> [options]   (--help for more)'); process.exit(2); }
  if (o.cpu === undefined) o.cpu = o.phone ? 4 : 1;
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
    this.ws = ws; this.id = 0; this.pending = new Map(); this.waiters = []; this.handlers = new Map();
    ws.onmessage = (e) => {
      const m = JSON.parse(e.data);
      if (m.id && this.pending.has(m.id)) {
        const { res, rej } = this.pending.get(m.id); this.pending.delete(m.id);
        m.error ? rej(new Error(m.error.message)) : res(m.result);
      } else if (m.method) {
        for (const fn of this.handlers.get(m.method) || []) fn(m.params, m.sessionId);
        this.waiters = this.waiters.filter((w) => (w.method === m.method && (!w.session || w.session === m.sessionId)) ? (w.res(m.params), false) : true);
      }
    };
  }
  send(method, params = {}, sessionId) {
    const id = ++this.id;
    this.ws.send(JSON.stringify({ id, method, params, sessionId }));
    return new Promise((res, rej) => this.pending.set(id, { res, rej }));
  }
  on(method, fn) { this.handlers.set(method, [...(this.handlers.get(method) || []), fn]); }
  off(method) { this.handlers.delete(method); }
  once(method, session, ms = 60000) {
    return new Promise((res, rej) => {
      const t = setTimeout(() => { this.waiters = this.waiters.filter((x) => x !== w); rej(new Error('timeout waiting for ' + method)); }, ms);
      const w = { method, session, res: (v) => { clearTimeout(t); res(v); } };
      this.waiters.push(w);
    });
  }
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const median = (xs) => { const s = xs.filter((x) => Number.isFinite(x)).sort((a, b) => a - b); return s.length ? s[Math.floor((s.length - 1) / 2)] : NaN; };
const ms = (x) => Number.isFinite(x) ? `${Math.round(x)} ms` : 'n/a';

async function launch(chromePath, extra) {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'sauce-frames-'));
  const flags = [...chromeFlags(extra), '--headless=new', '--remote-debugging-port=0', `--user-data-dir=${dir}`, '--no-first-run', '--no-default-browser-check',
    '--hide-scrollbars', '--mute-audio', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', 'about:blank'];
  const proc = spawn(chromePath, flags, { stdio: 'ignore' });
  const portFile = path.join(dir, 'DevToolsActivePort');
  let opened = null;
  for (let i = 0; i < 150 && !opened; i++) {
    opened = fss.existsSync(portFile) && /^(\d+)\n(\/devtools\/\S+)/.exec(await fs.readFile(portFile, 'utf8'));
    if (!opened) await sleep(100);
  }
  if (!opened) throw new Error(`Chrome never wrote its debugging port to ${portFile}`);
  const ws = new WebSocket(`ws://127.0.0.1:${opened[1]}${opened[2]}`);
  await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
  return { cdp: new CDP(ws), proc, dir, ws };
}

const CATEGORIES = ['devtools.timeline', 'disabled-by-default-devtools.timeline', 'disabled-by-default-devtools.timeline.frame', 'blink.user_timing', 'v8.execute'];
const BUCKETS = {
  script: /^(EvaluateScript|FunctionCall|v8\.|V8\.|CompileScript|CompileCode|TimerFire|FireAnimationFrame|EventDispatch|RunMicrotasks|FireIdleCallback|XHR|ProfileCall)/,
  gc: /GC|GarbageCollect/,
  style: /^(UpdateLayoutTree|RecalculateStyles|ParseAuthorStyleSheet|ScheduleStyleRecalculation)$/,
  layout: /^(Layout|UpdateLayoutTree::Layout|IntersectionObserverController::computeIntersections)$/,
  paint: /^(PrePaint|Paint|PaintImage|Layerize|Commit|UpdateLayer|CompositeLayers)$/,
  parse: /^(ParseHTML)$/,
  images: /^(Decode Image|Decode LazyPixelRef|ImageDecodeTask|Resize Image)$/,
};
const bucket = (name) => Object.keys(BUCKETS).find((b) => BUCKETS[b].test(name)) || 'other';

function mainThread(events) {
  const names = new Map();
  for (const e of events) if (e.ph === 'M' && e.name === 'thread_name' && e.args?.name === 'CrRendererMain') names.set(`${e.pid}:${e.tid}`, 0);
  for (const e of events) {
    const k = `${e.pid}:${e.tid}`;
    if (names.has(k) && /^(FunctionCall|ParseHTML|UpdateLayoutTree|Layerize|EvaluateScript)$/.test(e.name)) names.set(k, names.get(k) + 1);
  }
  return [...names.entries()].sort((a, b) => b[1] - a[1])[0]?.[0];
}

function threadEvents(events, key) {
  const out = [], open = [];
  for (const e of events) {
    if (`${e.pid}:${e.tid}` !== key) continue;
    if (e.ph === 'X') out.push({ name: e.name, ts: e.ts, dur: e.dur || 0, args: e.args || {} });
    else if (e.ph === 'B') open.push(e);
    else if (e.ph === 'E') {
      const i = open.findLastIndex((b) => b.name === e.name);
      if (i >= 0) { const b = open.splice(i, 1)[0]; out.push({ name: b.name, ts: b.ts, dur: e.ts - b.ts, args: { ...b.args, ...e.args } }); }
    }
  }
  out.sort((a, b) => a.ts - b.ts || b.dur - a.dur);
  const stack = [];
  for (const e of out) {
    e.self = e.dur;
    while (stack.length && stack[stack.length - 1].ts + stack[stack.length - 1].dur <= e.ts) stack.pop();
    if (stack.length) { const p = stack[stack.length - 1]; p.self = Math.max(0, p.self - e.dur); e.top = p.top || p; } else e.top = null;
    stack.push(e);
  }
  return out;
}

function costs(evs, from, to) {
  const b = { script: 0, gc: 0, style: 0, layout: 0, paint: 0, parse: 0, images: 0, other: 0 };
  let busy = 0;
  const long = [];
  for (const e of evs) {
    if (e.ts < from || e.ts > to) continue;
    b[bucket(e.name)] += e.self;
    if (!e.top && (e.name === 'RunTask' || e.name === 'ThreadControllerImpl::RunTask')) { busy += e.dur; if (e.dur > 50000) long.push(e.dur); }
  }
  for (const k in b) b[k] /= 1000;
  return { busy: busy / 1000, buckets: b, longTasks: long.length, blocking: long.reduce((s, d) => s + d - 50000, 0) / 1000 };
}

function longest(evs, from, to, n = 5) {
  const tasks = evs.filter((e) => !e.top && e.ts >= from && e.ts <= to && e.dur > 50000 && /RunTask/.test(e.name)).sort((a, b) => b.dur - a.dur).slice(0, n);
  return tasks.map((t) => {
    const kids = new Map();
    for (const e of evs) {
      if (e.top !== t || e.self < 1000) continue;
      const d = e.args?.data || {};
      const what = /FunctionCall|EvaluateScript|v8\.compile|CompileScript/.test(e.name)
        ? `${e.name} ${d.functionName || ''} ${(d.url || '').replace(/^.*\//, '').slice(0, 40)}${d.lineNumber !== undefined ? ':' + (d.lineNumber + 1) : ''}`.replace(/\s+/g, ' ').trim()
        : e.name;
      kids.set(what, (kids.get(what) || 0) + e.self);
    }
    const top = [...kids.entries()].sort((a, b) => b[1] - a[1]).slice(0, 2).map(([k, v]) => `${k} ${Math.round(v / 1000)} ms`);
    return { at: (t.ts - from) / 1000, ms: t.dur / 1000, what: top.join(', ') || t.name };
  });
}

const FAILURES = [
  [0, 'accelerated animations are off'], [1, 'suppressed by DevTools'], [2, 'invalid animation or effect'],
  [3, 'unsupported timing (a delay or easing the compositor cannot run)'], [4, 'composite mode is not replace'],
  [5, 'target is not in a compositable state'], [6, 'another animation on the same element cannot be composited with it'],
  [7, 'target has CSS offset'], [8, 'target has several transform properties'], [9, 'animates something that is not CSS'],
  [10, 'transform cannot be accelerated on this element (inline or SVG)'], [11, 'transform depends on the box size'],
  [12, 'filter may move pixels'], [13, 'animates a property the compositor cannot run (only transform, opacity, filter, some others)'],
  [14, 'several transform animations on one element'], [15, 'keyframes mix value types'],
  [16, 'scroll timeline source is not compositable'], [17, 'has no visible effect that the compositor could run'],
  [18, 'affects an !important property'], [19, 'SVG target with its own transform property'],
];
const decode = (bits) => FAILURES.filter(([b]) => bits & (1 << b)).map(([, t]) => t);

const PAGE_LOAD = `(() => {
  const nav = performance.getEntriesByType('navigation')[0] || {};
  const fcp = performance.getEntriesByName('first-contentful-paint')[0];
  return { ttfb: nav.responseStart, dcl: nav.domContentLoadedEventEnd, load: nav.loadEventEnd, fcp: fcp ? fcp.startTime : null,
    lcp: window.__sauceLcp ?? null, cls: window.__sauceCls ?? 0 };
})()`;
const PAGE_OBSERVE = `(() => {
  new PerformanceObserver((l) => { for (const e of l.getEntries()) window.__sauceLcp = e.startTime; }).observe({ type: 'largest-contentful-paint', buffered: true });
  new PerformanceObserver((l) => { for (const e of l.getEntries()) if (!e.hadRecentInput) window.__sauceCls = (window.__sauceCls || 0) + e.value; }).observe({ type: 'layout-shift', buffered: true });
})()`;
const PAGE_STATE = `(() => {
  const desc = (el) => {
    if (!el || !el.tagName) return '?';
    const c = (el.className && el.className.baseVal !== undefined ? el.className.baseVal : el.className || '').toString().trim().split(/\\s+/).filter(Boolean).slice(0, 2).join('.');
    return el.tagName.toLowerCase() + (el.id ? '#' + el.id : '') + (c ? '.' + c : '');
  };
  const seen = (el) => {
    if (!el || !el.isConnected) return false;
    const r = el.getBoundingClientRect(), cs = getComputedStyle(el);
    return r.width > 0 && r.height > 0 && r.bottom > 0 && r.top < innerHeight && r.right > 0 && r.left < innerWidth && cs.visibility !== 'hidden' && el.checkVisibility?.() !== false;
  };
  // transform, translate, rotate and scale are separate properties and can each run on the
  // compositor; two animations of the same one on one element cannot
  const MOVES = new Set(['transform', 'translate', 'rotate', 'scale']);
  const anims = document.getAnimations().filter((a) => a.playState === 'running');
  const offscreen = [], byTarget = new Map();
  for (const a of anims) {
    const ef = a.effect, el = ef && ef.target;
    const props = ef && ef.getKeyframes ? [...new Set(ef.getKeyframes().flatMap((k) => Object.keys(k).filter((x) => !['offset', 'easing', 'composite', 'computedOffset'].includes(x))))] : [];
    const name = a.animationName || a.transitionProperty || 'script animation';
    const endless = ef && ef.getTiming && ef.getTiming().iterations === Infinity;
    if (endless && !seen(el)) offscreen.push(name + ' on ' + desc(el) + (ef.pseudoElement || ''));
    if (!el) continue;
    const m = byTarget.get(el) || new Map();
    for (const p of props) if (MOVES.has(p)) m.set(p, [...(m.get(p) || []), name]);
    byTarget.set(el, m);
  }
  const doubled = [];
  for (const [el, m] of byTarget) for (const [p, n] of m) if (n.length > 1) doubled.push(desc(el) + ' ' + p + ': ' + n.join(' + '));
  const all = document.querySelectorAll('*');
  let willChange = 0;
  const wc = [];
  for (const el of all) { const v = getComputedStyle(el).willChange; if (v && v !== 'auto') { willChange++; if (wc.length < 6) wc.push(desc(el) + ' (' + v + ')'); } }
  return {
    elements: all.length, running: anims.length, offscreen: offscreen.slice(0, 12), offscreenCount: offscreen.length,
    doubled: doubled.slice(0, 8), smil: document.querySelectorAll('animate, animateTransform, animateMotion, set').length,
    willChange, willChangeSample: wc, canvases: document.querySelectorAll('canvas').length,
  };
})()`;

async function main() {
  const o = args();
  const { cdp, proc, dir, ws } = await launch(findChrome(o.chrome), o.chromeArgs);
  const { targetId } = await cdp.send('Target.createTarget', { url: 'about:blank' });
  const { sessionId: s } = await cdp.send('Target.attachToTarget', { targetId, flatten: true });
  const evaluate = async (expr) => (await cdp.send('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true }, s)).result.value;
  await cdp.send('Page.enable', {}, s);
  await cdp.send('Runtime.enable', {}, s);
  await cdp.send('Network.enable', {}, s);
  const w = o.phone ? 390 : 1440, h = o.phone ? 844 : 900;
  await cdp.send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: o.phone ? 3 : 1, mobile: !!o.phone, screenWidth: w, screenHeight: h }, s);
  if (o.phone) await cdp.send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 }, s);
  await cdp.send('Page.addScriptToEvaluateOnNewDocument', { source: PAGE_OBSERVE }, s);

  let chunks = [];
  cdp.on('Tracing.dataCollected', (p) => { chunks.push(...p.value); });
  async function trace(fn) {
    chunks = [];
    await cdp.send('Tracing.start', { traceConfig: { includedCategories: CATEGORIES, excludedCategories: ['*'] }, transferMode: 'ReportEvents' }, s);
    const extra = await fn();
    const done = cdp.once('Tracing.tracingComplete', s, 120000);
    await cdp.send('Tracing.end', {}, s);
    await done;
    return { events: chunks, extra };
  }

  let net = new Map();
  cdp.on('Network.responseReceived', (p) => {
    const hd = Object.fromEntries(Object.entries(p.response.headers || {}).map(([k, v]) => [k.toLowerCase(), v]));
    net.set(p.requestId, { url: p.response.url, type: p.type, status: p.response.status, cache: hd['cache-control'] || '', bytes: 0, cached: p.response.fromDiskCache || p.response.fromServiceWorker });
  });
  cdp.on('Network.loadingFinished', (p) => { const r = net.get(p.requestId); if (r) r.bytes = p.encodedDataLength; });

  async function loadOnce(url, keep) {
    net = new Map();
    if (!o.warm) await cdp.send('Network.clearBrowserCache', {}, s);
    await cdp.send('Page.navigate', { url: 'about:blank' }, s);
    await sleep(300);
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: o.cpu }, s);
    const { events, extra } = await trace(async () => {
      const loaded = cdp.once('Page.loadEventFired', s, 90000);
      await cdp.send('Page.navigate', { url }, s);
      await loaded;
      let ready = null;
      if (o.until) {
        ready = await evaluate(`new Promise((res) => { const t = performance.now(); const tick = () => { let v = false; try { v = !!(${o.until}); } catch {} if (v) res(performance.now()); else if (performance.now() - t > 60000) res(-1); else setTimeout(tick, 50); }; tick(); })`);
      }
      await sleep(500);
      return { ready, page: await evaluate(PAGE_LOAD) };
    });
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 }, s);
    if (keep && o.trace) await fs.writeFile(o.trace, JSON.stringify({ traceEvents: events }));
    const key = mainThread(events);
    const evs = key ? threadEvents(events, key) : [];
    const navStart = events.find((e) => e.name === 'navigationStart' && e.args?.data?.isOutermostMainFrame !== false && `${e.pid}:${e.tid}` === key)?.ts
      ?? (evs[0]?.ts || 0);
    const readyAt = extra.ready > 0 ? extra.ready : extra.page.load;
    const c = costs(evs, navStart, navStart + readyAt * 1000);
    const reqs = [...net.values()];
    return {
      ...extra.page, ready: readyAt, readyFound: !o.until || extra.ready > 0, ...c, longest: longest(evs, navStart, navStart + readyAt * 1000),
      animEvents: events.filter((e) => e.name === 'Animation'),
      requests: reqs.length, kb: reqs.reduce((t, r) => t + r.bytes, 0) / 1024, reqs,
    };
  }

  const report = { url: o.url, device: o.phone ? 'phone 390x844 @3x' : 'desktop 1440x900', cpu: o.cpu };
  const runsA = [], runsB = [];
  for (let i = 0; i < o.runs; i++) {
    runsA.push(await loadOnce(o.url, !o.ab && i === o.runs - 1));
    if (o.ab) runsB.push(await loadOnce(o.ab, false));
  }
  const NUMS = ['ttfb', 'fcp', 'lcp', 'ready', 'busy', 'blocking', 'longTasks', 'kb', 'requests', 'cls'];
  const med = (runs) => Object.fromEntries([...NUMS.map((k) => [k, median(runs.map((r) => r[k]))]),
    ...Object.keys(runs[0].buckets).map((k) => ['b_' + k, median(runs.map((r) => r.buckets[k]))])]);
  const A = med(runsA);
  report.load = A;

  const line = (label, a, b, unit = 'ms') => {
    const f = (x) => unit === 'ms' ? ms(x) : unit === 'kb' ? `${Math.round(x)} KB` : unit === 'cls' ? x.toFixed(3) : String(Math.round(x));
    const g = (x) => Number.isFinite(x) ? f(x) : 'n/a';
    if (b === undefined) return `  ${label.padEnd(26)} ${g(a)}`;
    const head = `  ${label.padEnd(26)} ${g(a).padStart(10)}  ${g(b).padStart(10)}`;
    if (!Number.isFinite(a) || !Number.isFinite(b)) return head;
    const d = b - a;
    const big = unit === 'ms' ? Math.abs(a) >= 20 : unit === 'kb' ? Math.abs(a) >= 10 : unit === 'n' ? Math.abs(a) >= 5 : false;
    const pct = big ? ` (${d > 0 ? '+' : ''}${Math.round((d / a) * 100)}%)` : '';
    return `${head}   ${d > 0 ? '+' : ''}${unit === 'cls' ? d.toFixed(3) : Math.round(d)}${unit === 'ms' ? ' ms' : unit === 'kb' ? ' KB' : ''}${pct}`;
  };
  console.log(`\n${o.url}\n${report.device}, CPU slowed ${o.cpu}x, ${o.runs} run${o.runs > 1 ? 's' : ''}${o.runs > 1 ? ' (medians)' : ''}${o.warm ? ', warm cache' : ', first visit'}\n`);
  const B = o.ab ? med(runsB) : undefined;
  if (o.ab) { report.ab = { url: o.ab, load: B }; console.log(`  A ${o.url}\n  B ${o.ab}\n\n  ${''.padEnd(26)} ${'A'.padStart(10)}  ${'B'.padStart(10)}   B - A`); }
  console.log('Load');
  console.log(line('first byte', A.ttfb, B?.ttfb));
  console.log(line('first paint with content', A.fcp, B?.fcp));
  console.log(line('largest paint', A.lcp, B?.lcp));
  console.log(line(o.until ? 'ready (--until)' : 'load event', A.ready, B?.ready));
  if (!runsA.every((r) => r.readyFound)) console.log('  WARN  the --until expression never turned true within 60 s');
  console.log(line('layout shift', A.cls, B?.cls, 'cls'));
  console.log(line('main thread busy to ready', A.busy, B?.busy));
  for (const k of ['script', 'style', 'layout', 'paint', 'parse', 'gc', 'images', 'other']) console.log(line('  ' + k, A['b_' + k], B?.['b_' + k]));
  console.log(line('long tasks', A.longTasks, B?.longTasks, 'n'));
  console.log(line('blocking time (over 50 ms)', A.blocking, B?.blocking));
  console.log(line('requests', A.requests, B?.requests, 'n'));
  console.log(line('transferred', A.kb, B?.kb, 'kb'));

  const last = runsA[runsA.length - 1];
  if (last.longest.length) {
    console.log(`\nLongest tasks before ready${o.runs > 1 ? ' (last run)' : ''}`);
    for (const t of last.longest) console.log(`  ${ms(t.ms).padStart(9)} at ${ms(t.at).padStart(8)}  ${t.what.slice(0, 100)}`);
  }
  report.longest = last.longest;
  const origin = new URL(o.url).origin;
  const STATIC = new Set(['Script', 'Stylesheet', 'Font', 'Image', 'Media']);
  const shortCache = last.reqs.filter((r) => STATIC.has(r.type) && r.url.startsWith(origin) && r.status === 200).filter((r) => {
    const age = +(/max-age=(\d+)/.exec(r.cache)?.[1] || 0);
    return /no-store|no-cache/.test(r.cache) || age < 86400;
  });
  const heavy = [...last.reqs].sort((a, b) => b.bytes - a.bytes).slice(0, 6);
  console.log('\nHeaviest downloads');
  for (const r of heavy) console.log(`  ${String(Math.round(r.bytes / 1024)).padStart(6)} KB  ${r.type.padEnd(10)} ${r.url.replace(origin, '').slice(0, 90)}`);
  if (shortCache.length) {
    console.log(`\n  WARN  ${shortCache.length} static file${shortCache.length > 1 ? 's' : ''} from this site may not be cached for a day or more (cache-control):`);
    for (const r of shortCache.slice(0, 6)) console.log(`        ${r.url.replace(origin, '').slice(0, 70)}  "${r.cache || 'none'}"`);
  }
  report.heavy = heavy.map(({ url, type, bytes }) => ({ url, type, kb: Math.round(bytes / 1024) }));
  report.shortCache = shortCache.map(({ url, cache }) => ({ url, cache }));

  if (o.idle > 0) {
    if (o.at) {
      await evaluate(`scrollTo(0, ${o.at} <= 1 ? (document.documentElement.scrollHeight - innerHeight) * ${o.at} : ${o.at})`);
      await sleep(2000);
    } else await sleep(1500);
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: o.cpu }, s);
    const secs = o.idle;
    const { events } = await trace(async () => {
      if (o.scroll) {
        const steps = Math.round((secs * 1000) / 120);
        for (let i = 0; i < steps; i++) {
          await cdp.send('Input.dispatchMouseEvent', { type: 'mouseWheel', x: w / 2, y: h / 2, deltaX: 0, deltaY: 100 }, s);
          await sleep(120);
        }
      } else await sleep(secs * 1000);
    });
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 }, s);
    if (o.trace && !o.ab) await fs.writeFile(o.trace.replace(/(\.json)?$/, '-idle.json'), JSON.stringify({ traceEvents: events }));
    const key = mainThread(events);
    const evs = key ? threadEvents(events, key) : [];
    const span = [Math.min(...evs.map((e) => e.ts)), Math.max(...evs.map((e) => e.ts + e.dur))];
    const c = costs(evs, span[0], span[1]);
    const count = (n) => evs.filter((e) => e.name === n).length;
    const per = (n) => count(n) / secs;
    const commits = count('Commit');
    const recalcs = evs.filter((e) => e.name === 'UpdateLayoutTree');
    const elements = recalcs.reduce((t, e) => t + (e.args?.elementCount ?? e.args?.data?.elementCount ?? 0), 0);
    const drawn = events.filter((e) => e.name === 'DrawFrame' || e.name === 'Graphics.Pipeline.DrawAndSwap').length / secs;
    const fns = new Map();
    for (const e of evs) {
      if (e.name !== 'FunctionCall') continue;
      const d = e.args?.data || {};
      const k = `${d.functionName || '(anonymous)'}  ${(d.url || '').replace(origin, '').replace(/^.*\//, '')}:${(d.lineNumber ?? 0) + 1}`;
      fns.set(k, (fns.get(k) || 0) + e.dur / 1000);
    }
    const anims = new Map();
    for (const e of [...last.animEvents, ...events]) {
      if (e.name !== 'Animation') continue;
      const d = e.args?.data || {};
      const id = e.id2?.local || e.id || d.id;
      const a = anims.get(id) || { name: '', node: '', failed: 0, props: new Set(), ended: false };
      if (d.name || d.displayName) a.name = d.displayName || d.name;
      if (d.nodeName) a.node = d.nodeName;
      if (d.compositeFailed) a.failed |= d.compositeFailed;
      for (const p of d.unsupportedProperties || []) a.props.add(p);
      if (e.ph === 'e') a.ended = true;
      anims.set(id, a);
    }
    const failed = [...anims.values()].filter((a) => a.failed).sort((a, b) => a.ended - b.ended);
    const state = await evaluate(PAGE_STATE);

    await cdp.send('DOM.getDocument', { depth: -1 }, s);
    const gotLayers = cdp.once('LayerTree.layerTreeDidChange', s, 10000).catch(() => ({ layers: [] }));
    await cdp.send('LayerTree.enable', {}, s);
    await evaluate('new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)))');
    const { layers = [] } = await gotLayers;
    const reasons = new Map();
    for (const l of layers.slice(0, 400)) {
      let ids = [];
      try { ids = (await cdp.send('LayerTree.compositingReasons', { layerId: l.layerId }, s)).compositingReasonIds || []; } catch {}
      for (const r of ids.length ? ids : ['(none given)']) reasons.set(r, (reasons.get(r) || 0) + 1);
    }
    await cdp.send('LayerTree.disable', {}, s);

    report.idle = { seconds: secs, scroll: !!o.scroll, busy: c.busy, buckets: c.buckets, commitsPerSec: commits / secs, rafPerSec: per('FireAnimationFrame'),
      recalcsPerSec: recalcs.length / secs, elementsPerRecalc: recalcs.length ? elements / recalcs.length : 0, layoutsPerSec: per('Layout'),
      paintsPerSec: per('Paint'), drawnPerSec: drawn, layers: layers.length, reasons: Object.fromEntries(reasons),
      failed: failed.map((a) => ({ name: a.name, node: a.node, bits: a.failed, why: decode(a.failed), props: [...a.props] })), page: state,
      topFunctions: [...fns.entries()].sort((a, b) => b[1] - a[1]).slice(0, 6) };
    const I = report.idle;
    console.log(`\n${o.scroll ? 'Scrolling' : 'Sitting still'} for ${secs} s${o.at ? ` at ${o.at <= 1 ? Math.round(o.at * 100) + '% down' : o.at + ' px'}` : ''}`);
    console.log(`  main thread busy           ${ms(I.busy)} of ${secs * 1000} (${Math.round((I.busy / (secs * 1000)) * 100)}%)`);
    for (const k of ['script', 'style', 'layout', 'paint', 'gc', 'other']) if (I.buckets[k] >= 1) console.log(`    ${k.padEnd(24)} ${ms(I.buckets[k])}`);
    console.log(`  main thread commits        ${I.commitsPerSec.toFixed(1)} a second (frames where the page changed)`);
    console.log(`  animation frame callbacks  ${I.rafPerSec.toFixed(1)} a second (requestAnimationFrame loops)`);
    console.log(`  style recalcs              ${I.recalcsPerSec.toFixed(1)} a second, ${Math.round(I.elementsPerRecalc)} elements each`);
    console.log(`  layouts, paints            ${I.layoutsPerSec.toFixed(1)}, ${I.paintsPerSec.toFixed(1)} a second`);
    console.log(`  composited layers          ${I.layers}`);
    const topReasons = [...reasons.entries()].sort((a, b) => b[1] - a[1]).slice(0, 6);
    if (topReasons.length) console.log(`    ${topReasons.map(([r, n]) => `${r} ${n}`).join(', ')}`);
    console.log(`  running animations         ${state.running} (${state.elements} elements on the page, ${state.canvases} canvas)`);
    if (I.topFunctions.length) { console.log('  busiest scripts'); for (const [k, v] of I.topFunctions) console.log(`    ${ms(v).padStart(8)}  ${k.slice(0, 90)}`); }

    const warn = (t, list = []) => { console.log(`\n  WARN  ${t}`); for (const x of list) console.log(`        ${x}`); };
    if (failed.length) warn(`${failed.length} animation${failed.length > 1 ? 's' : ''} since the page opened ran on the main thread instead of the compositor:`,
      failed.slice(0, 10).map((a) => `${a.ended ? '(finished) ' : ''}${a.name || 'animation'} on ${a.node || '?'} (${a.failed}): ${decode(a.failed).join('; ')}${a.props.size ? ' [' + [...a.props].join(', ') + ']' : ''}`));
    if (state.offscreenCount) warn(`${state.offscreenCount} endless animation${state.offscreenCount > 1 ? 's' : ''} running where nobody can see ${state.offscreenCount > 1 ? 'them' : 'it'} (pause off-screen loops):`, state.offscreen);
    if (state.doubled.length) warn('elements with two animations of the same property at once (both fall off the compositor; move one to a wrapper, or to the separate translate, rotate or scale property):', state.doubled);
    if (state.smil) warn(`${state.smil} SMIL animation element${state.smil > 1 ? 's' : ''} (<animate> and friends): they repaint on the main thread every frame; use CSS or WAAPI on the SVG instead`);
    if (state.willChange > 8) warn(`${state.willChange} elements keep will-change all the time; each one can hold a layer. Set it only while something moves:`, state.willChangeSample);
    if (!o.scroll && I.rafPerSec > 5) warn(`requestAnimationFrame runs ${Math.round(I.rafPerSec)} times a second while nobody touches the page. Fine for a live canvas on screen; anything else should stop when it is off screen or has settled (busiest scripts above)`);
    if (I.recalcsPerSec > 10 && I.elementsPerRecalc > 200) warn(`each frame restyles about ${Math.round(I.elementsPerRecalc)} elements: something changes a custom property or class high in the tree every frame`);
  }

  if (o.json) await fs.writeFile(o.json, JSON.stringify(report, (k, v) => (k === 'reqs' || k === 'animEvents' ? undefined : v), 2));
  ws.close();
  proc.kill();
  await sleep(300);
  await fs.rm(dir, { recursive: true, force: true }).catch(() => {});
}

main().then(() => process.exit(0), (e) => { console.error(e); process.exit(1); });
