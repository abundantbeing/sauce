import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { gate, message, MAX_ROUNDS } from './finish-gate.mjs';

const CLEAN = '<!doctype html><html><head><style>:focus-visible{outline:2px solid}::selection{background:#111}</style></head><body><h1>Harbour ferries</h1><p>The next boat leaves Pier 3 at 14:20.</p></body></html>';

const SPEC = ['# Harbour ferries', '', '## Acceptance', '', ...Array.from({ length: 8 }, (_, i) => `- [x] check ${i + 1} holds at 1440 x 900 and 390 x 844`), ''].join('\n');

function project(html, build = { seed: 'gate', style: 'ledger', ground: 'dark', mood: 'steel', hero: 'type', nav: 'top-bar', tempo: 'brisk', rounds: 0 }, spec = SPEC) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'sauce-gate-'));
  fs.writeFileSync(path.join(root, 'index.html'), html);
  if (build) {
    fs.mkdirSync(path.join(root, '.sauce'));
    fs.writeFileSync(path.join(root, '.sauce', 'build.json'), JSON.stringify(build));
    if (spec !== null) fs.writeFileSync(path.join(root, '.sauce', 'spec.md'), spec);
  }
  return { project: root, home: path.join(root, 'home') };
}

const waive = (box, list) => fs.writeFileSync(path.join(box.project, '.sauce', 'waivers.json'), JSON.stringify(list));
const build = (box) => JSON.parse(fs.readFileSync(path.join(box.project, '.sauce', 'build.json'), 'utf8'));

test('a project with no deal is left alone', () => {
  assert.equal(gate(project('<p>one \u2014 two</p>', null)).quiet, true);
});

test('a clean build passes and its rounds start again', () => {
  const box = project(CLEAN);
  const r = gate(box);
  assert.equal(r.pass, true);
  assert.equal(build(box).rounds, 0);
  assert.ok(build(box).passed);
});

test('a FAIL blocks the stop and can never be waived', () => {
  const box = project(CLEAN.replace('Harbour ferries', 'Harbour \u2014 ferries'));
  waive(box, [{ id: 'em-dash', file: 'index.html', reason: 'The client asked for the dash in the title of the page.' }]);
  const r = gate(box);
  assert.equal(r.pass, false);
  assert.ok(r.fails.some((f) => f.id === 'em-dash'));
  assert.ok(r.refused.some((w) => /never waived/.test(w.why)));
  assert.match(message(r), /round 1 of 3/);
});

test('scratch copies, backups and build output beside the site never cost a round', () => {
  const box = project(CLEAN);
  const dash = CLEAN.replace('Harbour ferries', 'Harbour \u2014 ferries');
  for (const dir of ['work', 'scratch', 'tmp', 'backup', 'archive', 'site-r2', 'site-round1', 'site-v3', 'dist', 'build', 'out', 'serve']) {
    fs.mkdirSync(path.join(box.project, dir));
    fs.writeFileSync(path.join(box.project, dir, 'old.html'), dash);
  }
  for (const file of ['index.html.bak', 'index.orig.html', 'index.html~']) fs.writeFileSync(path.join(box.project, file), dash);
  const r = gate(box);
  assert.equal(r.pass, true, JSON.stringify(r.fails));
  assert.equal(build(box).rounds, 0);
});

test('a WARN passes only with a waiver that gives a real reason', () => {
  const box = project(CLEAN.replace('The next boat', 'Available for new projects. The next boat'));
  waive(box, [{ id: 'tasteful-copy', reason: 'intentional' }]);
  assert.equal(gate(box).pass, false);
  waive(box, [{ id: 'tasteful-copy', file: 'index.html', reason: 'The yard takes commissions twice a year, so this line is the news.' }]);
  assert.equal(gate(box).pass, true);
});

test('the checker itself cannot be waived', () => {
  const box = project(CLEAN.replace('The next boat', 'Available for new projects. The next boat'));
  waive(box, [{ id: 'slop', reason: 'We do not want the checker to run on this build at all.' }, { id: '*', reason: 'Everything on this page was chosen on purpose by the client.' }]);
  const r = gate(box);
  assert.equal(r.pass, false);
  assert.equal(r.refused.length, 2);
});

test('after three rounds the stop goes through and says what is still open', () => {
  const box = project(CLEAN.replace('Harbour ferries', 'Harbour \u2014 ferries'));
  for (let i = 1; i <= MAX_ROUNDS; i++) assert.equal(gate(box).pass, false);
  const last = gate(box);
  assert.equal(last.pass, true);
  assert.match(message(last), /rounds are spent/);
});

test('SAUCE_GATE=off switches the gate off for the person', () => {
  const box = project('<p>one \u2014 two</p>');
  process.env.SAUCE_GATE = 'off';
  try { assert.equal(gate(box).quiet, true); } finally { delete process.env.SAUCE_GATE; }
});

test('a pass says so in one line', () => {
  const box = project(CLEAN);
  assert.equal(message(gate(box)), 'Sauce finish gate passed.');
  assert.equal(message({ pass: true, rounds: 1, waived: 4 }), 'Sauce finish gate passed, with 4 warnings waived.');
});

const DEAL = { seed: 'gate', style: 'ledger', ground: 'dark', mood: 'steel', hero: 'type', nav: 'top-bar', tempo: 'brisk', rounds: 0 };

test('a build with no spec cannot stop, and the missing spec is never waived', () => {
  const box = project(CLEAN, DEAL, null);
  waive(box, [{ id: 'spec-missing', reason: 'The person asked for the page before any spec was written.' }]);
  const r = gate(box);
  assert.equal(r.pass, false);
  assert.ok(r.fails.some((f) => f.id === 'spec-missing'));
  assert.ok(r.refused.some((w) => w.id === 'spec-missing'));
});

test('each acceptance check left unticked holds the stop until it is seen or waived', () => {
  const box = project(CLEAN, DEAL, SPEC.replace('- [x] check 3', '- [ ] check 3'));
  const r = gate(box);
  assert.equal(r.pass, false);
  const open = r.open.filter((f) => f.id === 'spec-open');
  assert.equal(open.length, 1);
  assert.equal(open[0].line, 7);
  assert.match(open[0].match, /check 3 holds/);
  const reason = 'The phone check needs a real iPhone, which the person will run before launch.';
  waive(box, [{ id: 'spec-open', file: '.sauce/spec.md', reason }]);
  assert.match(gate(box).refused[0].why, /which acceptance check/);
  waive(box, [{ id: 'spec-open', file: '.sauce/spec.md', check: 'check 5 holds', reason }]);
  assert.equal(gate(box).pass, false);
  waive(box, [{ id: 'spec-open', file: '.sauce/spec.md', check: 'check 3 holds', reason }]);
  assert.equal(gate({ ...box, count: false }).pass, true);
});

test('a check marked unseen passes where there is no browser, is named in the pass, and is held where there is one', () => {
  const box = project(CLEAN, DEAL, SPEC.replace('- [x] check 3', '- [?] check 3'));
  const blind = gate({ ...box, browser: () => null });
  assert.equal(blind.pass, true);
  assert.match(message(blind), /Never seen[^]*check 3 holds/);
  const held = gate({ ...box, browser: () => '/usr/bin/chromium' });
  assert.equal(held.pass, false);
  assert.match(held.open[0].match, /has a browser, so look/);
});

test('run by hand it prints in plain words, spends no round and ends with a code', () => {
  const box = project(CLEAN, DEAL, SPEC.replace('- [x] check 3', '- [ ] check 3'));
  const hand = () => spawnSync(process.execPath, [fileURLToPath(new URL('./finish-gate.mjs', import.meta.url)), '--check', box.project], { encoding: 'utf8', env: { ...process.env, SAUCE_HOME: box.home } });
  const open = hand();
  assert.equal(open.status, 1);
  assert.match(open.stdout, /check 3 holds/);
  assert.equal(build(box).rounds ?? 0, 0);
  fs.writeFileSync(path.join(box.project, '.sauce', 'spec.md'), SPEC);
  assert.equal(hand().status, 0);
});

test('a spec with too few acceptance checks, or none, is thin', () => {
  const few = gate(project(CLEAN, DEAL, '# A\n\n## Acceptance\n\n- [x] the name fits\n- [x] the lid clears\n\n## Notes\n\n- [x] not a check\n'));
  assert.ok(few.open.some((f) => f.id === 'spec-thin' && /2 acceptance checks/.test(f.match)));
  const none = gate(project(CLEAN, DEAL, '# A\n\nThe idea.\n'));
  assert.ok(none.open.some((f) => f.id === 'spec-thin'));
});

test('a first screen laid out like the last builds warns until it is waived with a reason', () => {
  const box = project(CLEAN);
  const wide = ['m....mm...mm', 'wwww.ssssss.', 'wwwwwssssss.', 'wwwwwssssss.', 'wwww.ssssss.', '.....ssssss.', 'aa...ssssss.', '............'];
  fs.mkdirSync(box.home, { recursive: true });
  fs.writeFileSync(path.join(box.home, 'history.json'), JSON.stringify([2, 1].map((n) => ({ at: `2026-12-0${n}`, seed: `s${n}`, dir: `/builds/${n}`, silhouette: { wide } }))));
  fs.writeFileSync(path.join(box.project, '.sauce', 'silhouette.json'), JSON.stringify({ wide }));
  const r = gate(box);
  assert.equal(r.pass, false);
  assert.match(message(r), /WARN look-alike .*words left, subject right, same as your last two builds/);
  waive(box, [{ id: 'look-alike', reason: 'The three ferry sites are one series and share a first screen on purpose.' }]);
  assert.equal(gate(box).pass, true);
});
