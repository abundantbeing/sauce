#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { check } from './deal.mjs';
import { findBrowser } from '../../sauce-responsive/scripts/browser.mjs';
import { advice, lookAlike } from '../../sauce-responsive/scripts/silhouette.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const SLOP = path.join(HERE, '..', '..', 'sauce-critique', 'scripts', 'slop.mjs');
export const MAX_ROUNDS = 3;
const UNWAIVABLE = new Set(['finish-gate', 'slop', '*', 'all']);
const VAGUE = /^(intentional|on purpose|by design|deliberate|fine|ok|okay|wanted|style|it is the style|n\/a|none)\.?$/i;
const SKIP = /\.(md|mdx|bak|orig)$|\.orig\.[a-z]+$|~$|(^|\/)(docs|\.sauce|work|scratch|tmp|backups?|archives?|old|node_modules|dist|build|out|serve)\/|(^|\/)[^/]+-(r|round|v)\d+\//;

function readJson(file, fallback) {
  try { return JSON.parse(fs.readFileSync(file, 'utf8')); } catch { return fallback; }
}

export function readWaivers(project) {
  const raw = readJson(path.join(project, '.sauce', 'waivers.json'), []);
  const list = Array.isArray(raw) ? raw : raw.waivers || [];
  const ok = [], refused = [];
  for (const w of list) {
    const reason = String(w?.reason || '').trim();
    if (!w || !w.id) refused.push({ ...w, why: 'no id' });
    else if (UNWAIVABLE.has(w.id)) refused.push({ ...w, why: 'the checker itself is never waived' });
    else if (reason.split(/\s+/).length < 6 || VAGUE.test(reason)) refused.push({ ...w, why: 'the reason must say in a full sentence why this page needs it' });
    else if (w.id === BOX && String(w.check || '').trim().split(/\s+/).length < 2) refused.push({ ...w, why: 'say which acceptance check, in its own words: "check"' });
    else ok.push(w);
  }
  return { ok, refused };
}

const BOX = 'spec-open';
const waived = (finding, waivers) => waivers.some((w) => w.id === finding.id && (!w.file || finding.file.endsWith(w.file)) && (w.id !== BOX || finding.match.includes(w.check)));

export const MIN_CHECKS = 8;

export function readSpec(project) {
  const file = path.join(project, '.sauce', 'spec.md');
  let text;
  try { text = fs.readFileSync(file, 'utf8'); } catch {
    return [{ id: 'spec-missing', level: 'FAIL', file: '.sauce/spec.md', line: 0, match: 'no build plan: write .sauce/spec.md from the brief before building (sauce/references/spec.md)' }];
  }
  const lines = text.split('\n');
  const start = lines.findIndex((line) => /^#+\s.*\bacceptance\b/i.test(line));
  if (start < 0) return [{ id: 'spec-thin', level: 'WARN', file: '.sauce/spec.md', line: 0, match: 'the spec has no Acceptance heading with the checks this build is measured by' }];
  const end = lines.findIndex((line, i) => i > start && /^#+\s/.test(line));
  const boxes = lines.slice(start + 1, end < 0 ? undefined : end).map((line, i) => ({ line, at: start + 2 + i })).filter(({ line }) => /^\s*[-*]\s+\[[ xX?]\]/.test(line));
  const found = boxes.filter(({ line }) => /^\s*[-*]\s+\[ \]/.test(line)).map(({ line, at }) => ({ id: 'spec-open', level: 'WARN', file: '.sauce/spec.md', line: at, match: `not yet seen to hold: ${line.replace(/^\s*[-*]\s+\[ \]\s*/, '')}` }));
  found.push(...boxes.filter(({ line }) => /^\s*[-*]\s+\[\?\]/.test(line)).map(({ line, at }) => ({ id: 'spec-unseen', level: 'WARN', file: '.sauce/spec.md', line: at, match: line.replace(/^\s*[-*]\s+\[\?\]\s*/, '') })));
  if (boxes.length < MIN_CHECKS) found.push({ id: 'spec-thin', level: 'WARN', file: '.sauce/spec.md', line: start + 1, match: `${boxes.length} acceptance ${boxes.length === 1 ? 'check' : 'checks'}; write at least ${MIN_CHECKS} this build can be measured by` });
  return found;
}

export function scan(project, src) {
  const root = path.resolve(project, src || '.');
  const run = spawnSync(process.execPath, [SLOP, root, '--json'], { encoding: 'utf8', cwd: project, maxBuffer: 64 << 20 });
  if (run.status === 2) return [];
  const data = JSON.parse(run.stdout || '{"findings":[]}');
  return data.findings
    .map((f) => ({ ...f, file: path.relative(project, path.resolve(project, f.file)) || f.file }))
    .filter((f) => f.file === '(project)' || !SKIP.test(f.file.split(path.sep).join('/')));
}

export function gate({ project = process.cwd(), home, count = true, browser = findBrowser } = {}) {
  if (/^(off|0|false)$/i.test(process.env.SAUCE_GATE || '')) return { pass: true, quiet: true };
  const buildFile = path.join(project, '.sauce', 'build.json');
  const build = readJson(buildFile, null);
  if (!build) return { pass: true, quiet: true };
  const { ok: waivers, refused } = readWaivers(project);
  const read = [...scan(project, build.src), ...readSpec(project)], marked = read.filter((f) => f.id === 'spec-unseen');
  const unseen = marked.length && !browser() ? marked : [];
  const findings = read.filter((f) => !unseen.includes(f)).map((f) => (f.id === 'spec-unseen' ? { ...f, match: `marked [?], but this machine has a browser, so look: ${f.match}` } : f));
  const repeat = check({ project, home });
  if (!repeat.ok) findings.push({ id: 'near-repeat', level: 'WARN', file: '.sauce/build.json', line: 0, match: `same ${repeat.same.join(', ')} as the build of ${repeat.past.at}` });
  const twin = lookAlike({ project, home });
  if (twin) findings.push({ id: 'look-alike', level: 'WARN', file: '.sauce/silhouette.json', line: 0, match: advice(twin) });
  const fails = findings.filter((f) => f.level === 'FAIL');
  const open = findings.filter((f) => f.level === 'WARN' && !waived(f, waivers));
  for (const w of waivers) if (fails.some((f) => f.id === w.id)) refused.push({ ...w, why: 'a FAIL is never waived' });
  const rounds = (build.rounds || 0) + (count ? 1 : 0);
  if (!fails.length && !open.length && !refused.length) {
    fs.writeFileSync(buildFile, JSON.stringify({ ...build, rounds: 0, passed: new Date().toISOString() }, null, 1) + '\n');
    return { pass: true, rounds, waived: findings.length, unseen };
  }
  if (count) fs.writeFileSync(buildFile, JSON.stringify({ ...build, rounds }, null, 1) + '\n');
  return { pass: count && rounds > MAX_ROUNDS, rounds, fails, open, refused };
}

export function message(result) {
  if (result.pass && !result.fails) return `Sauce finish gate passed${result.waived ? `, with ${result.waived} ${result.waived === 1 ? "warning" : "warnings"} waived` : ''}.${result.unseen?.length ? `\nNever seen, because there is no browser here. Say so in the hand-over, each by name:\n${result.unseen.map((f) => `  ${f.match}`).join('\n')}` : ''}`;
  const line = (f) => `  ${f.level} ${f.id}  ${f.file}${f.line ? `:${f.line}` : ''}  ${f.match}`;
  const spent = result.rounds > MAX_ROUNDS;
  const out = [spent ? `Sauce finish gate: ${MAX_ROUNDS} rounds are spent and these are still open.` : `Sauce finish gate${result.rounds ? `, round ${result.rounds} of ${MAX_ROUNDS}` : ''}. The build is not finished yet.`];
  if (result.fails.length) out.push(spent ? 'FAIL:' : 'Fix every FAIL (no FAIL can be waived):', ...result.fails.slice(0, 15).map(line));
  if (result.open.length) out.push(spent ? 'WARN, not waived:' : 'Fix each WARN, or waive it in .sauce/waivers.json as {"id", "file", "reason"} with a sentence a client would accept:', ...result.open.slice(0, 15).map(line));
  if (result.refused.length) out.push('Waivers refused:', ...result.refused.map((w) => `  ${w.id || '(no id)'}: ${w.why}`));
  const more = result.fails.length + result.open.length - 30;
  if (more > 0) out.push(`  and ${more} more: run sauce-critique/scripts/slop.mjs on the site for the full list`);
  if (!spent) out.push('Then look at the screenshots again (sauce-critique) before you stop.');
  return out.join('\n');
}

function main() {
  const hand = process.argv.indexOf('--check');
  if (hand > 0) {
    const project = path.resolve(process.argv[hand + 1] || '.');
    const result = gate({ project, count: false });
    console.log(result.quiet ? `Nothing was dealt in ${project}, so there is no gate to pass.` : message(result));
    process.exitCode = result.pass ? 0 : 1;
    return;
  }
  let input = {};
  try { input = JSON.parse(fs.readFileSync(0, 'utf8') || '{}'); } catch {}
  const result = gate({ project: input.cwd || process.cwd() });
  if (result.quiet) return;
  if (result.pass) return console.log(JSON.stringify({ systemMessage: message(result) }));
  console.log(JSON.stringify({ decision: 'block', reason: message(result) }));
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main();
