#!/usr/bin/env node
import { spawn, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const EVALS = path.dirname(fileURLToPath(import.meta.url));
const REPO = path.join(EVALS, '..');
const SWEEP = path.join(REPO, 'skills', 'sauce-responsive', 'scripts', 'sweep.mjs');
const SLOP = path.join(REPO, 'skills', 'sauce-critique', 'scripts', 'slop.mjs');
const WEIGHTS = { design: 0.4, usability: 0.3, creativity: 0.2, content: 0.1 };

const USAGE = `Sauce evals: build the same briefs with and without Sauce, measure them, judge them blind.

  node evals/run.mjs login <codex|claude>                  sign the eval home in, once per agent
  node evals/run.mjs build  [--agent codex] [--arms baseline,sauce] [--briefs all] [--runs 1] [--jobs 2]
  node evals/run.mjs shoot  --run ID                        screenshots at 1440 and 390, and Sauce's own checks
  node evals/run.mjs blind  --run ID                        shuffle each pair into A and B, write the vote page
  node evals/run.mjs judge  --run ID [--agent codex]        a model juror scores every pair, both ways round
  node evals/run.mjs report --run ID [--votes a.json,b.json]
  node evals/run.mjs all    [build options]                 build, shoot, blind, judge and report

  --root DIR    where runs and the eval home live (default: ../sauce-evals, outside this repository)
  --run ID      a run's name (default for build: the date and time)
  --briefs      all, or numbers from docs/evals.md: 1,3
  --arms        baseline (no skills), sauce (this repository's skills), or name=folder for any other
                folder of skills, such as other=../another-pack/skills
  --timeout     minutes per build (default 90)
  --model       the model that builds and judges, such as gpt-6.2-sol (default: the agent's own)
  --effort      its reasoning effort: low, medium, high (default: the agent's own; set it, so a report says)
  --judge-model, --judge-effort   a different model or effort for the juror
  --pass-env    more environment variables for the agents, such as an image API key: OPENAI_API_KEY
  --trust       run the builders with their sandboxes and approvals off, for when a sandbox stops
                Sauce's image generation or its browser checks; only on a machine you can spare

Each build is its own small project outside this repository, holding copies of its arm's skills and
nothing else. Agents run with an eval home of their own, and Codex is told to switch off every skill
in your own profile, its ChatGPT apps and its plugins, so no build can reach a skill its arm lacks.
Agents get a short list of environment variables and no keys or tokens unless --pass-env names them.
Codex builds in its workspace-write sandbox with the network on, which Codex has on macOS and Linux
but not on Windows, where builds need --trust. Claude Code may edit and run commands and use no
other tool, which is not a sandbox; its isolation from your own skills is not yet tested.`;

function args(argv) {
  const o = { _: [] };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a.startsWith('--')) o[a.slice(2)] = argv[i + 1] && !argv[i + 1].startsWith('--') ? argv[++i] : true;
    else o._.push(a);
  }
  return o;
}

const o = args(process.argv.slice(2));
const ROOT = path.resolve(o.root || path.join(REPO, '..', 'sauce-evals'));
const HOME = path.join(ROOT, '.home');
const say = (...m) => console.log(...m);
const readJson = (f, fallback) => (fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, 'utf8')) : fallback);
const writeJson = (f, v) => { fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, JSON.stringify(v, null, 1)); };
const stamp = () => new Date().toISOString().slice(0, 16).replace(/[-:]/g, '').replace('T', '-');

function briefs() {
  const text = fs.readFileSync(path.join(REPO, 'docs', 'evals.md'), 'utf8').replace(/\r\n/g, '\n');
  return [...text.matchAll(/^(\d+)\. \*\*([^*]+?)\.\*\* "(.+)"$/gm)].map(([, n, title, prompt]) => ({ n: +n, id: `${n}-${title.toLowerCase()}`, title, prompt }))
    .filter((b) => !/existing site in this folder/.test(b.prompt));
}

function pickBriefs(spec) {
  const all = briefs();
  if (!spec || spec === 'all' || spec === true) return all;
  const want = String(spec).split(',').map(Number);
  return all.filter((b) => want.includes(b.n));
}

function arms(spec) {
  return String(spec || 'baseline,sauce').split(',').map((a) => {
    const [name, folder] = a.split('=');
    if (name === 'baseline') return { name, folder: null };
    if (name === 'sauce') return { name, folder: path.join(REPO, 'skills') };
    if (!folder) throw new Error(`arm ${name} needs a folder: ${name}=path/to/skills`);
    return { name, folder: path.resolve(folder) };
  });
}

const KEEP = ['PATH', 'Path', 'PATHEXT', 'SystemRoot', 'SYSTEMROOT', 'windir', 'COMSPEC', 'ComSpec', 'TEMP', 'TMP', 'TMPDIR', 'ProgramFiles', 'ProgramFiles(x86)', 'ProgramW6432', 'ProgramData',
  'NUMBER_OF_PROCESSORS', 'PROCESSOR_ARCHITECTURE', 'OS', 'LANG', 'LC_ALL', 'TERM', 'CHROME_PATH', 'PUPPETEER_EXECUTABLE_PATH'];

function within(map) {
  return Object.fromEntries(Object.entries(map).map(([k, rel]) => { const d = path.join(HOME, rel); fs.mkdirSync(d, { recursive: true }); return [k, d]; }));
}

const AGENT_HOMES = { CODEX_HOME: '.codex', CLAUDE_CONFIG_DIR: '.claude', HERMES_HOME: '.hermes' };

function env(person = false) {
  fs.mkdirSync(HOME, { recursive: true });
  if (person) return { ...process.env, ...within(AGENT_HOMES) };
  const pass = new Set([...KEEP, ...String(o['pass-env'] || '').split(',').filter(Boolean)]);
  const base = Object.fromEntries(Object.entries(process.env).filter(([k]) => pass.has(k)));
  const own = within({ APPDATA: 'AppData/Roaming', LOCALAPPDATA: 'AppData/Local', XDG_CONFIG_HOME: '.config', GH_CONFIG_DIR: '.config/gh', ...AGENT_HOMES });
  return { ...base, ...own, GIT_CONFIG_GLOBAL: path.join(HOME, '.gitconfig'), HOME, USERPROFILE: HOME };
}

function skillsOf(folder) {
  if (!folder) return [];
  if (fs.existsSync(path.join(folder, 'SKILL.md'))) return [folder];
  return fs.readdirSync(folder).map((s) => path.join(folder, s)).filter((f) => fs.existsSync(path.join(f, 'SKILL.md')));
}

function project(out, a) {
  fs.mkdirSync(path.join(out, 'site'), { recursive: true });
  if (!fs.existsSync(path.join(out, '.git'))) spawnSync('git', ['init', '-q'], { cwd: out });
  for (const rel of ['.agents/skills', '.claude/skills']) {
    const dir = path.join(out, rel);
    fs.rmSync(dir, { recursive: true, force: true });
    fs.mkdirSync(dir, { recursive: true });
    for (const s of skillsOf(a.folder)) fs.cpSync(s, path.join(dir, path.basename(s)), { recursive: true, dereference: true });
  }
  return skillsOf(a.folder).length;
}

function guardHome() {
  const found = [];
  for (const rel of ['.codex/skills', '.agents/skills', '.claude/skills', '.hermes/skills']) {
    const dir = path.join(HOME, rel);
    if (fs.existsSync(dir)) for (const s of fs.readdirSync(dir)) if (s !== '.system') found.push(path.join(dir, s));
  }
  for (const rel of ['.codex/AGENTS.md', '.codex/AGENTS.override.md', '.agents/AGENTS.md', '.claude/CLAUDE.md', 'AGENTS.md', 'CLAUDE.md']) {
    if (fs.existsSync(path.join(HOME, rel))) found.push(path.join(HOME, rel));
  }
  if (found.length) throw new Error(`the eval home holds skills or instructions that would steer every later build or juror; remove them and start again:\n  ${found.join('\n  ')}`);
}

const trusted = new Set();

function codexConfig() {
  const home = os.homedir();
  const host = [path.join(home, '.agents', 'skills'), path.join(home, '.codex', 'skills')]
    .flatMap((root) => (fs.existsSync(root) ? fs.readdirSync(root).filter((s) => !s.startsWith('.')).map((s) => path.join(root, s, 'SKILL.md')) : []))
    .filter((f) => fs.existsSync(f));
  const toml = [...host.map((f) => `[[skills.config]]\npath = '${f}'\nenabled = false\n`), ...[...trusted].map((p) => `[projects.'${p}']\ntrust_level = "trusted"\n`)].join('\n');
  fs.mkdirSync(path.join(HOME, '.codex'), { recursive: true });
  fs.writeFileSync(path.join(HOME, '.codex', 'config.toml'), toml);
  return host.length;
}

function quote(s) {
  return /[\s"&|<>^()]/.test(s) ? `"${String(s).replace(/"/g, '\\"')}"` : s;
}

function runAgent(cmd, argv, { cwd, input, log, minutes = 90, interactive = false } = {}) {
  return new Promise((done) => {
    const win = process.platform === 'win32';
    const child = spawn(win ? [cmd, ...argv].map(quote).join(' ') : cmd, win ? [] : argv,
      { cwd, env: env(interactive), shell: win, stdio: interactive ? 'inherit' : ['pipe', 'pipe', 'pipe'] });
    let out = '';
    if (!interactive) {
      child.stdout.on('data', (d) => { out += d; });
      child.stderr.on('data', (d) => { out += d; });
      child.stdin.end(input || '');
    }
    const timer = setTimeout(() => child.kill(), minutes * 60000);
    child.on('close', (code) => { clearTimeout(timer); if (log) fs.writeFileSync(log, out); done({ code, out }); });
  });
}

function tune(juror = false) {
  const model = (juror && o['judge-model']) || o.model;
  const effort = (juror && o['judge-effort']) || o.effort;
  return [...(model ? ['-m', model] : []), ...(effort ? ['-c', `model_reasoning_effort=${effort}`] : [])];
}

const AGENTS = {
  codex: {
    login: ['codex', ['login']],
    build: (dir) => ['codex', ['exec', ...tune(), '--disable', 'apps', '--disable', 'plugins', '--skip-git-repo-check', '-C', dir, ...(o.trust ? ['--dangerously-bypass-approvals-and-sandbox']
      : ['-s', 'workspace-write', '--add-dir', path.join(HOME, '.codex'), '-c', 'sandbox_workspace_write.network_access=true']), '-']],
    judge: (dir, images, out) => ['codex', ['exec', ...images.flatMap((i) => ['-i', i]), ...tune(true), '--disable', 'apps', '--disable', 'plugins', '--skip-git-repo-check', '--ephemeral', '-s', 'read-only', '-C', dir, '-o', out, '-']],
  },
  claude: {
    login: ['claude', []],
    build: () => ['claude', ['-p', ...(o.trust ? ['--dangerously-skip-permissions'] : ['--permission-mode', 'acceptEdits', '--allowedTools', 'Read,Write,Edit,Glob,Grep,Bash'])]],
    judge: () => ['claude', ['-p', '--allowedTools', 'Read']],
  },
};

function agentOf(name) {
  const a = AGENTS[name || 'codex'];
  if (!a) throw new Error(`unknown agent ${name}; use ${Object.keys(AGENTS).join(' or ')}`);
  return a;
}

const SUFFIX = '\n\nWork only in this folder. Build the site here as static files, with index.html at the top level, so it opens from a plain web server. When it is finished, say so in one line.';

async function pool(items, jobs, fn) {
  const queue = [...items];
  await Promise.all(Array.from({ length: Math.max(1, jobs) }, async () => { while (queue.length) await fn(queue.shift()); }));
}

async function build() {
  const run = o.run || stamp();
  const dir = path.join(ROOT, 'runs', run);
  const agentName = o.agent || 'codex';
  const agent = agentOf(agentName);
  const list = pickBriefs(o.briefs);
  const runs = +(o.runs || 1);
  if (agentName === 'codex' && process.platform === 'win32' && !o.trust) {
    throw new Error('Codex has no write sandbox on Windows: a sandboxed build runs read-only and writes nothing. Run on macOS or Linux, or add --trust to build without the sandbox (agents still get no keys and an empty folder).');
  }
  writeJson(path.join(dir, 'run.json'), { run, agent: agentName, model: o.model || 'the agent default', effort: o.effort || 'the agent default', arms: String(o.arms || 'baseline,sauce'), briefs: list.map((b) => b.id), runs, started: new Date().toISOString() });
  for (const a of arms(o.arms)) {
    const jobs = list.flatMap((b) => Array.from({ length: runs }, (_, k) => ({ b, k: k + 1 })));
    await pool(jobs, +(o.jobs || 2), async ({ b, k }) => {
      const out = path.join(dir, 'builds', `${b.id}--${a.name}-${k}`);
      const site = path.join(out, 'site');
      if (fs.existsSync(path.join(out, 'build.json'))) return say(`skip  ${b.id} ${a.name} ${k} (built)`);
      guardHome();
      const count = project(out, a);
      trusted.add(path.resolve(out));
      const hidden = codexConfig();
      const t0 = Date.now();
      say(`build ${b.id} ${a.name} ${k}: ${count} skills in the project, ${hidden} of yours switched off`);
      const [cmd, argv] = agent.build(site);
      const r = await runAgent(cmd, argv, { cwd: site, input: b.prompt + SUFFIX, log: path.join(out, 'agent.log'), minutes: +(o.timeout || 90) });
      const minutes = Math.round((Date.now() - t0) / 6000) / 10;
      writeJson(path.join(out, 'build.json'), { brief: b.id, arm: a.name, n: k, agent: agentName, exit: r.code, minutes, index: fs.existsSync(path.join(site, 'index.html')) });
      say(`done  ${b.id} ${a.name} ${k}: exit ${r.code}, ${minutes} min`);
    });
  }
  return run;
}

function serve(dir) {
  const types = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.avif': 'image/avif', '.gif': 'image/gif', '.woff2': 'font/woff2', '.woff': 'font/woff', '.mp4': 'video/mp4', '.webm': 'video/webm', '.glb': 'model/gltf-binary' };
  const server = http.createServer((q, r) => {
    let file = path.join(dir, decodeURIComponent(q.url.split('?')[0]));
    if (!file.startsWith(dir)) { r.statusCode = 403; return r.end(); }
    if (fs.existsSync(file) && fs.statSync(file).isDirectory()) file = path.join(file, 'index.html');
    if (!fs.existsSync(file)) { r.statusCode = 404; return r.end(); }
    r.setHeader('content-type', types[path.extname(file).toLowerCase()] || 'application/octet-stream');
    fs.createReadStream(file).pipe(r);
  });
  return new Promise((done) => server.listen(0, '127.0.0.1', () => done({ url: `http://127.0.0.1:${server.address().port}/`, close: () => server.close() })));
}

function node(script, argv, log) {
  return new Promise((done) => {
    const child = spawn(process.execPath, [script, ...argv], { cwd: REPO });
    let out = '';
    child.stdout.on('data', (d) => { out += d; });
    child.stderr.on('data', (d) => { out += d; });
    child.on('close', (code) => { if (log) fs.writeFileSync(log, out); done({ code, out }); });
  });
}

function builds(run) {
  const dir = path.join(ROOT, 'runs', run, 'builds');
  if (!fs.existsSync(dir)) throw new Error(`no builds in ${dir}`);
  return fs.readdirSync(dir).map((id) => ({ id, dir: path.join(dir, id), ...readJson(path.join(dir, id, 'build.json'), {}) })).filter((b) => b.brief);
}

async function shoot() {
  await pool(builds(o.run), 2, async (b) => {
    const site = path.join(b.dir, 'site');
    const shots = path.join(b.dir, 'shots');
    if (!b.index) return writeJson(path.join(b.dir, 'metrics.json'), { built: false });
    fs.rmSync(shots, { recursive: true, force: true });
    const s = await serve(site);
    await node(SWEEP, [s.url, '--widths', '1440,390', '--themes', 'light', '--out', shots], path.join(b.dir, 'sweep.log'));
    s.close();
    const sweep = readJson(path.join(shots, 'report.json'), []);
    const slop = await node(SLOP, [site, '--json']);
    let counts = {};
    try { counts = JSON.parse(slop.out).counts; } catch {}
    const at = (w) => sweep.find((r) => r.width === w) || {};
    writeJson(path.join(b.dir, 'metrics.json'), {
      built: true,
      sweepFails: sweep.reduce((n, r) => n + (r.fails || []).length, 0),
      cls: Math.max(0, ...sweep.map((r) => r.cls || 0)),
      slopFails: counts.FAIL ?? null,
      slopWarns: counts.WARN ?? null,
      desktop: (at(1440).shots || []).map((f) => path.basename(f)),
      phone: (at(390).shots || []).map((f) => path.basename(f)),
    });
    say(`shot  ${b.id}`);
  });
}

function pairs(run) {
  const all = builds(run);
  const out = [];
  for (const s of all.filter((b) => b.arm === 'sauce')) {
    for (const other of all.filter((b) => b.arm !== 'sauce' && b.brief === s.brief && b.n === s.n)) out.push({ id: `${s.brief}--${other.arm}-${s.n}`, brief: s.brief, n: s.n, sauce: s, other });
  }
  return out;
}

function shotsOf(b) {
  const m = readJson(path.join(b.dir, 'metrics.json'), {});
  if (!m.built) return null;
  return { desktop: (m.desktop || []).slice(0, 3).map((f) => path.join(b.dir, 'shots', f)), phone: (m.phone || []).slice(0, 2).map((f) => path.join(b.dir, 'shots', f)) };
}

function blind() {
  const dir = path.join(ROOT, 'runs', o.run, 'judge');
  fs.rmSync(dir, { recursive: true, force: true });
  const key = {};
  const page = [];
  for (const p of pairs(o.run)) {
    const sides = Math.random() < 0.5 ? [p.sauce, p.other] : [p.other, p.sauce];
    const label = { A: sides[0].arm, B: sides[1].arm };
    const entry = { id: p.id, brief: p.brief, sites: {} };
    for (const [L, b] of [['A', sides[0]], ['B', sides[1]]]) {
      const s = shotsOf(b);
      const to = path.join(dir, p.id, L);
      fs.mkdirSync(to, { recursive: true });
      entry.sites[L] = [];
      if (!s) continue;
      for (const [kind, files] of Object.entries(s)) files.forEach((f, i) => {
        const name = `${kind}-${i + 1}.png`;
        fs.copyFileSync(f, path.join(to, name));
        entry.sites[L].push(`${p.id}/${L}/${name}`);
      });
    }
    key[p.id] = label;
    page.push(entry);
  }
  writeJson(path.join(dir, 'key.json'), key);
  fs.writeFileSync(path.join(dir, 'vote.html'), votePage(page.sort(() => Math.random() - 0.5)));
  say(`${page.length} pairs, blinded in ${dir}\nOpen vote.html from a web server there to vote, then pass the downloaded file to report --votes.`);
}

function votePage(page) {
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Which is better?</title>
<style>body{margin:0;font:16px/1.5 system-ui,sans-serif;background:#f4f2ee;color:#1d1d1f}header{padding:16px 24px;display:flex;gap:16px;align-items:baseline;flex-wrap:wrap}h1{font-size:20px;margin:0}
main{display:grid;grid-template-columns:1fr 1fr;gap:16px;padding:0 24px}section{background:#fff;padding:12px;border:1px solid #ddd}section h2{margin:0 0 8px;font-size:18px}img{width:100%;display:block;margin-bottom:8px;border:1px solid #eee}
.phone{display:flex;gap:8px}.phone img{width:48%}nav{position:sticky;bottom:0;background:#1d1d1f;color:#fff;padding:12px 24px;display:flex;gap:12px;align-items:center;flex-wrap:wrap}button{font:inherit;padding:10px 20px;border:0;background:#f2a541;color:#1d1d1f;cursor:pointer}button.tie{background:#ddd}
.brief{max-width:70ch;color:#555}@media (max-width:800px){main{grid-template-columns:1fr}}</style></head><body>
<header><h1>Which site is better for its client?</h1><span id="where"></span></header><p class="brief" id="brief" style="padding:0 24px"></p>
<main><section><h2>A</h2><div id="A"></div></section><section><h2>B</h2><div id="B"></div></section></main>
<nav><button data-v="A">A is better (a)</button><button data-v="B">B is better (b)</button><button class="tie" data-v="tie">Same (t)</button><span id="done"></span><button id="save" class="tie">Download my votes</button></nav>
<script>
const PAIRS = ${JSON.stringify(page)};
const BRIEFS = ${JSON.stringify(Object.fromEntries(briefs().map((b) => [b.id, b.prompt])))};
const votes = JSON.parse(localStorage.getItem('sauce-votes') || '{}');
let i = PAIRS.findIndex((p) => !votes[p.id]); if (i < 0) i = 0;
function show() {
  const p = PAIRS[i];
  document.getElementById('where').textContent = (i + 1) + ' of ' + PAIRS.length;
  document.getElementById('brief').textContent = BRIEFS[p.brief] || '';
  const pic = (src) => Object.assign(document.createElement('img'), { src, alt: '' });
  for (const L of ['A', 'B']) {
    const imgs = p.sites[L];
    const phone = document.createElement('div');
    phone.className = 'phone';
    phone.append(...imgs.filter((s) => s.includes('/phone-')).map(pic));
    document.getElementById(L).replaceChildren(...imgs.filter((s) => s.includes('/desktop-')).map(pic), phone);
  }
  document.getElementById('done').textContent = Object.keys(votes).length + ' voted';
  scrollTo(0, 0);
}
function vote(v) { votes[PAIRS[i].id] = v; localStorage.setItem('sauce-votes', JSON.stringify(votes)); if (i < PAIRS.length - 1) i++; show(); }
document.querySelectorAll('[data-v]').forEach((b) => b.onclick = () => vote(b.dataset.v));
addEventListener('keydown', (e) => { const v = { a: 'A', b: 'B', t: 'tie' }[e.key]; if (v) vote(v); });
document.getElementById('save').onclick = () => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(votes)], { type: 'application/json' })); a.download = 'votes.json'; a.click(); };
show();
</script></body></html>`;
}

function parseVerdict(text) {
  const m = String(text).match(/\{[\s\S]*"site1"[\s\S]*\}/);
  if (!m) return null;
  try { return JSON.parse(m[0]); } catch { return null; }
}

const overall = (s) => Object.entries(WEIGHTS).reduce((n, [k, w]) => n + w * (+s?.[k] || 0), 0);

async function judge() {
  const agentName = o.agent || 'codex';
  const agent = agentOf(agentName);
  guardHome();
  codexConfig();
  const dir = path.join(ROOT, 'runs', o.run, 'judge');
  const key = readJson(path.join(dir, 'key.json'), null);
  if (!key) throw new Error('run blind first');
  const rubric = fs.readFileSync(path.join(EVALS, 'juror.md'), 'utf8');
  const prompts = Object.fromEntries(briefs().map((b) => [b.id, b.prompt]));
  const tasks = Object.keys(key).flatMap((id) => [['A', 'B'], ['B', 'A']].map((order) => ({ id, order })));
  await pool(tasks, +(o.jobs || 2), async ({ id, order }) => {
    const out = path.join(dir, id, `verdict-${order.join('')}.json`);
    if (fs.existsSync(out)) return;
    const work = path.join(dir, id, `seat-${order.join('')}`);
    fs.rmSync(work, { recursive: true, force: true });
    fs.mkdirSync(work, { recursive: true });
    const images = [];
    order.forEach((L, k) => {
      for (const f of fs.readdirSync(path.join(dir, id, L))) {
        const name = `site${k + 1}-${f}`;
        fs.copyFileSync(path.join(dir, id, L, f), path.join(work, name));
        images.push(path.join(work, name));
      }
    });
    const brief = prompts[id.split('--')[0]] || '';
    const prompt = rubric.replace('{brief}', brief) + '\n\nThe screenshots, by file name: ' + images.map((f) => path.basename(f)).join(', ') + '. site1 is the first site, site2 the second.';
    const last = path.join(work, 'answer.txt');
    const [cmd, argv] = agent.judge(work, images, last);
    const r = await runAgent(cmd, argv, { cwd: work, input: prompt, minutes: 20 });
    const verdict = parseVerdict(fs.existsSync(last) ? fs.readFileSync(last, 'utf8') : r.out);
    writeJson(out, { order, agent: agentName, verdict, raw: verdict ? undefined : r.out.slice(-2000) });
    say(`judged ${id} ${order.join('')}${verdict ? '' : ' (no JSON in the answer)'}`);
  });
}

function report() {
  const run = o.run;
  const rdir = path.join(ROOT, 'runs', run);
  const jdir = path.join(rdir, 'judge');
  const key = readJson(path.join(jdir, 'key.json'), {});
  const votes = String(o.votes || '').split(',').filter(Boolean).map((f) => {
    if (!fs.existsSync(path.resolve(f))) throw new Error(`no votes file at ${path.resolve(f)}`);
    return readJson(path.resolve(f), {});
  });
  const rows = [];
  for (const p of pairs(run)) {
    const label = key[p.id];
    if (!label) continue;
    const score = { sauce: [], other: [] };
    let jWins = 0, jLosses = 0;
    for (const order of [['A', 'B'], ['B', 'A']]) {
      const v = readJson(path.join(jdir, p.id, `verdict-${order.join('')}.json`), {}).verdict;
      if (!v) continue;
      order.forEach((L, k) => (label[L] === 'sauce' ? score.sauce : score.other).push(overall(v[`site${k + 1}`])));
      const better = String(v.better).trim();
      if (better === '1' || better === '2') { if (label[order[+better - 1]] === 'sauce') jWins++; else jLosses++; }
    }
    const mean = (a) => (a.length ? a.reduce((n, x) => n + x, 0) / a.length : null);
    const human = { sauce: 0, other: 0, tie: 0 };
    for (const v of votes) { const pick = v[p.id]; if (pick === 'tie') human.tie++; else if (pick) human[label[pick] === 'sauce' ? 'sauce' : 'other']++; }
    const ms = readJson(path.join(p.sauce.dir, 'metrics.json'), {});
    const mo = readJson(path.join(p.other.dir, 'metrics.json'), {});
    rows.push({ pair: p.id, brief: p.brief, against: p.other.arm, sauce: mean(score.sauce), other: mean(score.other), jWins, jLosses, human,
      sauceMetrics: { ...ms, minutes: p.sauce.minutes }, otherMetrics: { ...mo, minutes: p.other.minutes } });
  }
  const f = (x) => (x == null ? 'n/a' : x.toFixed(2));
  const meta = readJson(path.join(rdir, 'run.json'), {});
  const lines = [`# Sauce eval: ${run}`, '', `Agent: ${meta.agent || 'n/a'}, model ${meta.model || 'n/a'}, reasoning effort ${meta.effort || 'n/a'}. Juror scores are out of 10, weighted 40% design, 30% usability, 20% creativity, 10% content, each pair judged twice with the sides swapped. Human votes: ${votes.length} voter(s).`, ''];
  for (const against of [...new Set(rows.map((r) => r.against))]) {
    const rs = rows.filter((r) => r.against === against);
    const won = rs.filter((r) => r.sauce != null && r.other != null && r.sauce > r.other).length;
    const avg = (k) => { const v = rs.map((r) => r[k]).filter((x) => x != null); return v.length ? v.reduce((n, x) => n + x, 0) / v.length : null; };
    const hs = rs.reduce((n, r) => n + r.human.sauce, 0), ho = rs.reduce((n, r) => n + r.human.other, 0), ht = rs.reduce((n, r) => n + r.human.tie, 0);
    lines.push(`## Sauce against ${against}`, '', `Sauce scored higher on ${won} of ${rs.length} briefs; mean ${f(avg('sauce'))} against ${f(avg('other'))}. People picked Sauce ${hs} times, ${against} ${ho} times, ${ht} ties.`, '',
      `| Brief | Sauce | ${against} | Juror picks (Sauce-${against}) | People (Sauce-${against}-tie) | Sweep FAIL | Slop FAIL | Minutes |`, '| --- | --- | --- | --- | --- | --- | --- | --- |');
    for (const r of rs) lines.push(`| ${r.pair} | ${f(r.sauce)} | ${f(r.other)} | ${r.jWins}-${r.jLosses} | ${r.human.sauce}-${r.human.other}-${r.human.tie} | ${r.sauceMetrics.sweepFails ?? 'n/a'} / ${r.otherMetrics.sweepFails ?? 'n/a'} | ${r.sauceMetrics.slopFails ?? 'n/a'} / ${r.otherMetrics.slopFails ?? 'n/a'} | ${r.sauceMetrics.minutes ?? 'n/a'} / ${r.otherMetrics.minutes ?? 'n/a'} |`);
    lines.push('');
  }
  lines.push('Sweep FAIL and Slop FAIL count breaks of Sauce\'s own house rules and checks, so they favour Sauce by design; read the juror scores and the people\'s votes as the evidence. A difference under half a point on one brief is noise.');
  fs.writeFileSync(path.join(rdir, 'report.md'), lines.join('\n') + '\n');
  writeJson(path.join(rdir, 'results.json'), rows);
  fs.writeFileSync(path.join(rdir, 'compare.html'), compare(rows));
  say(lines.join('\n'));
  say(`\nWritten: ${path.join(rdir, 'report.md')} and compare.html (the unblinded pairs, side by side)`);
}

function compare(rows) {
  const img = (b, kind) => (readJson(path.join(b, 'metrics.json'), {})[kind] || []).slice(0, 1).map((f) => `<img src="builds/${path.basename(b)}/shots/${f}" alt="">`).join('');
  const all = builds(o.run);
  const dirOf = (brief, arm, n) => all.find((b) => b.brief === brief && b.arm === arm && b.n === n)?.dir;
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Sauce eval ${o.run}</title><style>body{margin:24px;font:15px system-ui;background:#f4f2ee}.pair{display:grid;grid-template-columns:1fr 1fr;gap:16px;margin-bottom:40px}img{width:100%;border:1px solid #ddd;display:block}h2{font-size:17px}</style></head><body>
${rows.map((r) => { const n = +r.pair.split('-').pop(); const s = dirOf(r.brief, 'sauce', n), x = dirOf(r.brief, r.against, n); return `<h2>${r.brief}: Sauce ${r.sauce?.toFixed(2) ?? ''} against ${r.against} ${r.other?.toFixed(2) ?? ''}</h2><div class="pair"><div><b>Sauce</b>${s ? img(s, 'desktop') + img(s, 'phone') : ''}</div><div><b>${r.against}</b>${x ? img(x, 'desktop') + img(x, 'phone') : ''}</div></div>`; }).join('\n')}
</body></html>`;
}

async function login() {
  const [cmd, argv] = agentOf(o._[1]).login;
  say(`Signing ${o._[1]} in for the eval home (${HOME}). Your own ${o._[1]} sign-in is not touched.`);
  await runAgent(cmd, argv, { interactive: true, minutes: 30 });
}

const commands = {
  login,
  build: async () => say(`run ${await build()} built`),
  shoot,
  blind,
  judge,
  report,
  all: async () => { o.run = await build(); await shoot(); blind(); await judge(); report(); },
};

const cmd = commands[o._[0]];
if (!cmd || o.help) { say(USAGE); process.exit(cmd ? 0 : 2); }
if (['shoot', 'blind', 'judge', 'report'].includes(o._[0]) && !o.run) { say('give the run: --run ID'); process.exit(2); }
await cmd();
