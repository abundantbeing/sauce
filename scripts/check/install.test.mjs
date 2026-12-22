import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, readlinkSync, rmSync, symlinkSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { ROOT } from './repo.mjs';

const ROOM = mkdtempSync(join(tmpdir(), 'install-'));
after(() => rmSync(ROOM, { recursive: true, force: true }));
const SKILLS = readdirSync(join(ROOT, 'skills')).filter((name) => existsSync(join(ROOT, 'skills', name, 'SKILL.md')));
const NO_BASH = process.platform === 'win32' ? 'the shell installer is for macOS and Linux' : false;

function home(...folders) {
  const dir = mkdtempSync(join(ROOM, 'home-'));
  for (const folder of folders) mkdirSync(join(dir, folder), { recursive: true });
  return dir;
}

function install(dir, ...args) {
  const { CLAUDE_CONFIG_DIR, CODEX_HOME, HERMES_HOME, ...env } = process.env;
  const run = spawnSync('bash', [join(ROOT, 'install.sh'), ...args], { encoding: 'utf8', env: { ...env, HOME: dir } });
  return { status: run.status, out: run.stdout, err: run.stderr, linked: (folder) => (existsSync(join(dir, folder)) ? readdirSync(join(dir, folder)).sort() : []) };
}

test('every skill is linked into the agents that are here, and the count and the folder are said', { skip: NO_BASH }, () => {
  const dir = home('.claude');
  const run = install(dir);
  assert.equal(run.status, 0, run.err);
  assert.deepEqual(run.linked('.claude/skills'), [...SKILLS].sort());
  assert.equal(readlinkSync(join(dir, '.claude/skills/sauce')), join(ROOT, 'skills/sauce'));
  assert.ok(run.out.includes(`${SKILLS.length} of ${SKILLS.length} skills are linked in ${join(dir, '.claude/skills')}`));
  assert.match(run.out, /Done\./);
  assert.equal(existsSync(join(dir, '.codex')), false, 'an agent that is not here gets no folder');
  assert.equal(install(dir).status, 0, 'a second run links them again');
});

test('with no agent folder it links nothing, says where it looked and how to choose, and fails', { skip: NO_BASH }, () => {
  const run = install(home());
  assert.equal(run.status, 1);
  assert.match(run.err, /Nothing was linked: no agent folder was found/);
  for (const line of ['.claude', '--targets claude', '--dest <folder>']) assert.ok(run.err.includes(line), line);
  assert.doesNotMatch(run.out, /Done/);
});

test('a folder that is named is made', { skip: NO_BASH }, () => {
  const dir = home();
  assert.deepEqual(install(dir, '--targets', 'agents', '--only', 'sauce').linked('.agents/skills'), ['sauce']);
  assert.equal(install(dir, '--dest', join(dir, 'a/b'), '--only', 'sauce, sauce-brand').status, 0);
  assert.deepEqual(readdirSync(join(dir, 'a/b')).sort(), ['sauce', 'sauce-brand']);
});

test('a mistyped skill is named with the closest real one, and nothing is linked', { skip: NO_BASH }, () => {
  for (const [typed, meant] of [['sauce-motoin', 'sauce-motion'], ['motion', 'sauce-motion'], ['souce', 'sauce'], ['sauce-scrollbars', 'sauce-scrollbar']]) {
    const run = install(home('.claude'), '--only', `sauce-brand,${typed}`);
    assert.equal(run.status, 2, typed);
    assert.ok(run.err.includes(`no skill called "${typed}". Did you mean ${meant}?`), run.err);
    assert.deepEqual(run.linked('.claude/skills'), []);
  }
});

test('an option with no value, an unknown target and an unknown option each say so', { skip: NO_BASH }, () => {
  for (const [args, said] of [[['--targets'], '--targets needs a value'], [['--only', '--list'], '--only needs a value'], [['--targets', 'cluade'], 'no target called "cluade"'], [['--force'], 'unknown option: --force']]) {
    const run = install(home('.claude'), ...args);
    assert.equal(run.status, 2, args.join(' '));
    assert.ok(run.err.includes(said), run.err);
  }
});

test('a real folder or another link in the way is left alone; when that is all there is, it fails', { skip: NO_BASH }, () => {
  const dir = home('.claude/skills/sauce', 'elsewhere');
  symlinkSync(join(dir, 'elsewhere'), join(dir, '.claude/skills/sauce-brand'));
  const run = install(dir, '--only', 'sauce,sauce-brand');
  assert.equal(run.status, 1);
  assert.match(run.out, /skip .*sauce \(a real folder is there/);
  assert.match(run.out, /skip .*sauce-brand \(links somewhere else/);
  assert.match(run.err, /Nothing was linked/);
  assert.equal(readlinkSync(join(dir, '.claude/skills/sauce-brand')), join(dir, 'elsewhere'));
});

test('uninstall takes away its own links and nothing else', { skip: NO_BASH }, () => {
  const dir = home('.claude/skills/mine');
  install(dir);
  const run = install(dir, '--uninstall');
  assert.equal(run.status, 0);
  assert.ok(run.out.includes(`Removed ${SKILLS.length} links`));
  assert.deepEqual(run.linked('.claude/skills'), ['mine']);
  assert.match(install(dir, '--uninstall').out, /Nothing to remove/);
});

test('list prints every skill with the start of its description', { skip: NO_BASH }, () => {
  const lines = install(home(), '--list').out.trim().split('\n');
  assert.equal(lines.length, SKILLS.length);
  assert.ok(lines.every((line) => /^sauce\S*\s+\S/.test(line)));
});

test('the Windows installer makes the same promises in the same words', () => {
  const windows = readFileSync(join(ROOT, 'install.ps1'), 'utf8'), shell = readFileSync(join(ROOT, 'install.sh'), 'utf8');
  for (const said of ['Nothing was linked: no agent folder was found.', 'Nothing was linked: every place was taken', 'Did you mean', 'There is no target called', 'skills are linked in', 'Nothing to remove', 'It ends with an error when nothing was linked.']) {
    assert.ok(shell.includes(said), `install.sh: ${said}`);
    assert.ok(windows.includes(said), `install.ps1: ${said}`);
  }
});
