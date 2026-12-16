import { openSync, closeSync, fstatSync, readFileSync, realpathSync, writeFileSync, constants } from 'node:fs';
import { dirname, extname, isAbsolute, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const IMAGE_LIMIT = 4 * 1024 * 1024;
const SHEET_LIMIT = 12 * 1024 * 1024;
const DECISIONS = ['Keep', 'Change', 'Unverified'];
const MOST = { Keep: 3, Change: 3, Unverified: 6 };
const SOURCES = ['Rendered', 'Source', 'Inferred'];
const HELP = 'Usage: node proof-sheet.mjs <review.json> <new-sheet.html>\nLocal input only. Output is a standalone HTML file.';

function requireText(value, field, limit = 260) {
  if (typeof value !== 'string' || value.trim().length === 0 || value.length > limit) {
    throw new Error(`${field}: expected 1 to ${limit} characters`);
  }
  return value.trim();
}

function oneOf(value, options, field) {
  if (!options.includes(value)) throw new Error(`${field}: expected ${options.join(', ')}`);
  return value;
}

function readBounded(path, limit, field) {
  const descriptor = openSync(path, constants.O_RDONLY | constants.O_NONBLOCK);
  try {
    const stat = fstatSync(descriptor);
    if (!stat.isFile() || stat.size > limit) throw new Error(`${field}: expected a regular file under ${limit} bytes`);
    return readFileSync(descriptor);
  } finally {
    closeSync(descriptor);
  }
}

function rasterFormat(bytes) {
  if (bytes.subarray(0, 8).toString('hex') === '89504e470d0a1a0a') return 'png';
  if (bytes.subarray(0, 3).toString('hex') === 'ffd8ff') return 'jpeg';
  if (bytes.toString('ascii', 0, 4) === 'RIFF' && bytes.toString('ascii', 8, 12) === 'WEBP') return 'webp';
  throw new Error('Screenshot must be a PNG, JPEG or WebP raster file');
}

function imageDimension(value, field) {
  if (!Number.isInteger(value) || value < 1 || value > 8192) throw new Error(`${field}: expected an integer from 1 to 8192`);
  return value;
}

function imageData(root, screenshot) {
  const name = requireText(screenshot.file, 'screenshot.file');
  const pieces = name.split('/');
  if (pieces[0] !== 'captures' || pieces.length < 2 || pieces.some((part) => !part || part === '.' || part === '..' || /[:\\]/.test(part)) || isAbsolute(name)) {
    throw new Error('Screenshot must be a relative file inside captures/');
  }
  const folder = realpathSync(resolve(root, 'captures'));
  if (relative(root, folder) !== 'captures') throw new Error('Screenshot directory must be local to the review');
  const path = realpathSync(resolve(root, name));
  const inside = relative(folder, path);
  if (!inside || inside === '..' || inside.startsWith(`..${sep}`) || isAbsolute(inside)) {
    throw new Error('Screenshot resolves outside captures/');
  }
  const bytes = readBounded(path, IMAGE_LIMIT, 'Screenshot');
  const mime = rasterFormat(bytes);
  const suffix = extname(name).toLowerCase().replace(/^\.jpg$/, '.jpeg');
  if (suffix !== `.${mime}`) throw new Error('Screenshot extension does not match the raster type');
  return { bytes, mime, alt: requireText(screenshot.alt, 'screenshot.alt'),
    width: imageDimension(screenshot.width, 'screenshot.width'),
    height: imageDimension(screenshot.height, 'screenshot.height') };
}

export function readSheet(manifestPath) {
  const path = resolve(manifestPath);
  const root = realpathSync(dirname(path));
  const data = JSON.parse(readBounded(path, 256 * 1024, 'Review JSON'));
  if (data?.version !== 1) throw new Error('Review JSON version must be 1');
  const title = requireText(data.title, 'title', 120);
  const scope = requireText(data.scope, 'scope');
  if (!Array.isArray(data.findings) || !data.findings.length || data.findings.length > 12) {
    throw new Error('findings: expected 1 to 12 items');
  }
  let imageBytes = 0;
  const labels = new Set();
  const findings = data.findings.map((item, index) => {
    const label = requireText(item?.label, `finding ${index + 1} label`, 100);
    const key = label.toLowerCase();
    if (labels.has(key)) throw new Error(`Duplicate finding: ${label}`);
    labels.add(key);
    const status = oneOf(item.status, DECISIONS, 'status');
    const basis = oneOf(item.basis, SOURCES, 'basis');
    if (basis === 'Inferred' && status !== 'Unverified') throw new Error(`${label}: inferred evidence must stay Unverified`);
    const location = requireText(item.location, 'location');
    const observation = requireText(item.observation, 'observation', 500);
    const next = requireText(item.next, 'next', 500);
    const check = requireText(item.check, 'check', 500);
    const screenshot = item.screenshot == null ? null : imageData(root, item.screenshot);
    if (screenshot) imageBytes += screenshot.bytes.length;
    if (imageBytes > SHEET_LIMIT) throw new Error('Embedded screenshots exceed the 12 MiB limit');
    return { label, status, basis, location, observation, next, check, screenshot };
  });
  for (const status of DECISIONS) {
    const count = findings.filter((item) => item.status === status).length;
    if (count > MOST[status]) throw new Error(`${status}: ${count} findings; a sheet holds ${MOST[status]} at most, so keep the strongest`);
  }
  return { title, scope, findings };
}

const escape = (text) => text.replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);

const ASSETS = new URL('../assets/', import.meta.url);
const wordmark = (name) => `data:image/svg+xml;base64,${readFileSync(new URL(name, ASSETS)).toString('base64')}`;

const LEADS = {
  Keep: 'Worth protecting. The next change leaves these alone.',
  Change: 'Verified problems, strongest first. Fix these and nothing else.',
  Unverified: 'Seen or suspected, not proven. Run the check before acting.',
};

function entry(item) {
  const e = escape;
  const screenshot = item.screenshot;
  const figure = screenshot
    ? `<figure><img width="${screenshot.width}" height="${screenshot.height}" alt="${e(screenshot.alt)}" src="data:image/${screenshot.mime};base64,${screenshot.bytes.toString('base64')}"><figcaption>${e(screenshot.alt)}</figcaption></figure>`
    : '';
  return `<article${screenshot ? ' class="shot"' : ''}><div><h3>${e(item.label)}</h3><p class="where">${e(item.basis)}, ${e(item.location)}</p>
<p>${e(item.observation)}</p>
<dl><dt>Next move</dt><dd>${e(item.next)}</dd><dt>How to check</dt><dd>${e(item.check)}</dd></dl></div>${figure}</article>`;
}

export function renderSheet({ title, scope, findings }) {
  const groups = DECISIONS.map((status) => {
    const rows = findings.filter((item) => item.status === status);
    if (!rows.length) return '';
    return `<section class="${status.toLowerCase()}"><h2>${status} <span>${rows.length}</span></h2><p class="lead">${LEADS[status]}</p>${rows.map(entry).join('\n')}</section>`;
  });
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src data:; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'">
<meta name="color-scheme" content="dark"><meta name="theme-color" content="#1d1d1f">
<meta name="description" content="${escape(scope)}">
<title>${escape(title)} | Sauce proof sheet</title>
<style>
:root{color-scheme:dark;--bg:#1d1d1f;--bg-2:#26262a;--ink:#e9e9e6;--ink-2:#c4c4c0;--ink-3:#9a9a96;--rule:#3a3a3f;--accent:#f2a541;--on-accent:#1d1d1f}
*,*::before,*::after{box-sizing:border-box}
html{background:var(--bg);color:var(--ink);font:17px/1.55 system-ui,sans-serif;-webkit-text-size-adjust:100%;overscroll-behavior-y:none;scrollbar-color:var(--ink-3) var(--bg)}
body{width:min(100% - 32px,1120px);margin:0 auto;padding:clamp(40px,7vw,88px) 0 96px;overflow-wrap:anywhere}
::selection{background:var(--accent);color:var(--on-accent)}
:focus-visible{outline:2px solid var(--accent);outline-offset:3px}
header{display:grid;gap:18px;padding-bottom:40px;border-bottom:1px solid var(--rule)}
header img{width:150px;height:auto}
h1,h2,h3{margin:0;line-height:1.1;font-weight:700;text-wrap:balance}
h1{font-size:clamp(34px,6vw,64px);letter-spacing:-.02em;max-width:18ch}
header p{margin:0;max-width:62ch;color:var(--ink-2);font-size:19px}
section{padding-top:56px}
h2{font-size:26px;display:flex;align-items:baseline;gap:12px}
h2 span{font-size:17px;font-weight:600;color:var(--ink-3)}
.lead{margin:6px 0 20px;color:var(--ink-3)}
article{display:grid;gap:28px;padding:26px 0 30px 22px;border-top:1px solid var(--rule);border-left:3px solid var(--rule)}
.change article{border-left-color:var(--accent)}
.unverified article{border-left-style:dashed}
article.shot{grid-template-columns:minmax(0,3fr) minmax(0,2fr)}
h3{font-size:21px}
p{margin:8px 0;max-width:68ch}
.where{margin-top:4px;color:var(--ink-3);font-size:15px}
dl{display:grid;grid-template-columns:max-content minmax(0,1fr);gap:6px 18px;margin:18px 0 0}
dt{color:var(--ink-3);font-size:15px;padding-top:2px}dd{margin:0}
figure{margin:0}figure img{display:block;width:100%;height:auto;border:1px solid var(--rule)}
figcaption{margin-top:8px;color:var(--ink-3);font-size:15px}
.track{display:none}
@supports (animation-timeline:scroll()){@media (pointer:coarse){
html{scrollbar-width:none}
.track{display:block;position:fixed;top:0;right:2px;bottom:0;width:3px;pointer-events:none;background:var(--rule)}
.track i{display:block;height:100%;background:var(--accent);transform-origin:top;animation:read linear both;animation-timeline:scroll(root)}}}
@keyframes read{from{transform:scaleY(0)}to{transform:scaleY(1)}}
@media (prefers-reduced-motion:reduce){.track i{animation-timing-function:steps(12)}}
@media (max-width:720px){article.shot{grid-template-columns:1fr}dl{grid-template-columns:1fr}dt{padding-top:8px}}
@media print{html{print-color-adjust:exact;-webkit-print-color-adjust:exact}body{width:auto;padding:24px}article{break-inside:avoid}}
</style></head>
<body><header><img src="${wordmark('sauce-wordmark-dark.svg')}" width="521" height="178" alt="Sauce">
<h1>${escape(title)}</h1><p>${escape(scope)}</p></header>
<main>${groups.join('\n')}</main><div class="track" data-page-scrollbar aria-hidden="true"><i></i></div></body></html>\n`;
}

function main(args) {
  if (args.length === 1 && args[0] === '--help') return console.log(HELP);
  if (args.length !== 2 || extname(args[1]).toLowerCase() !== '.html') throw new Error(HELP);
  writeFileSync(resolve(args[1]), renderSheet(readSheet(args[0])), { flag: 'wx' });
  console.log(`Wrote ${args[1]}`);
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    main(process.argv.slice(2));
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
