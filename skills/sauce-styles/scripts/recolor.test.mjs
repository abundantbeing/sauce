import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const script = fileURLToPath(new URL('./recolor.py', import.meta.url));
const accentHue = (style, mood, seed) => {
  const out = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'sauce-recolor-')), 'brand.css');
  const r = spawnSync('python3', [script, style, '--generate', '--mood', mood, '--ground', 'dark', '--seed', seed, '--out', out], { encoding: 'utf8' });
  assert.equal(r.status, 0, r.stderr);
  return +r.stdout.match(/accent\s+oklch\([\d.]+ [\d.]+ (\d+)\)/)[1];
};

test('a generated accent never lands on a hue the style bans', () => {
  for (let i = 0; i < 12; i++) {
    const h = accentHue('floodlit', 'bloom', `ban-${i}`);
    assert.ok(h < 100 || h > 155, `floodlit was given an accent at hue ${h}, inside its banned lime`);
  }
});

test('a style with no ban keeps the mood\'s own accent family', () => {
  const h = accentHue('ledger', 'bloom', 'keep');
  assert.ok(h >= 115 && h <= 130, `bloom on ledger gave hue ${h}`);
});

const paper = (style, ground, seed) => {
  const out = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'sauce-recolor-')), 'brand.css');
  const r = spawnSync('python3', [script, style, '--generate', '--mood', 'ocean', '--ground', ground, '--seed', seed, '--out', out], { encoding: 'utf8' });
  assert.equal(r.status, 0, r.stderr);
  const [, L, C] = r.stdout.match(/paper\s+oklch\(([\d.]+) ([\d.]+)/);
  return { L: +L, C: +C };
};

test('a style whose ground is a colour field keeps a tinted paper on a light ground, not near white', () => {
  for (let i = 0; i < 6; i++) {
    const p = paper('seamless', 'light', `pale-${i}`);
    assert.ok(p.L <= 0.95 && p.C >= 0.03, `seamless on light gave L ${p.L} C ${p.C}`);
  }
  const plain = paper('ledger', 'light', 'plain');
  assert.ok(plain.L >= 0.97, `ledger on light should stay near white, gave L ${plain.L}`);
});

test('a run without --out stops and writes nothing into the folder it runs in', () => {
  const cwd = fs.mkdtempSync(path.join(os.tmpdir(), 'sauce-recolor-cwd-'));
  const r = spawnSync('python3', [script, 'ledger', '--generate', '--mood', 'ocean', '--ground', 'dark', '--seed', 'x1'], { encoding: 'utf8', cwd });
  assert.notEqual(r.status, 0);
  assert.match(r.stderr, /--out/);
  assert.deepEqual(fs.readdirSync(cwd), []);
});

test('--roles still lists the style\'s own colours without --out', () => {
  const r = spawnSync('python3', [script, 'flyer-wall', '--roles'], { encoding: 'utf8' });
  assert.equal(r.status, 0, r.stderr);
});

test('a style whose accent is part of its idea keeps that accent in any mood', () => {
  for (const mood of ['rouge', 'ocean', 'bloom']) {
    const h = accentHue('darkroom', mood, `safelight-${mood}`);
    assert.ok(h >= 22 && h <= 34, `darkroom in ${mood} gave an accent at hue ${h}, not its safelight red`);
  }
});

test('every palette it deals carries its own words, on any ground, in any mood', () => {
  const code = `
import importlib.util, json, sys
spec = importlib.util.spec_from_file_location('recolor', ${JSON.stringify(script)}); r = importlib.util.module_from_spec(spec); spec.loader.exec_module(r)
low = []
for mood in r.MOODS:
    for ground in ('paper', 'light', 'colour', 'dark'):
        for seed in range(12):
            paper, ink, accent, theme, _ = r.generate(mood, ground, seed)
            t = r.derive(paper, ink, accent)[1 if theme == 'dark' else 0]
            for f, b in (('ink', 'bg'), ('ink-2', 'bg'), ('ink-3', 'bg'), ('ink', 'bg-2'), ('ink', 'bg-3'), ('accent-ink', 'bg'), ('on-accent', 'accent')):
                if r.contrast(t[f], t[b]) < 4.5: low.append(f'{mood}/{ground}/{seed} {f} on {b} {r.contrast(t[f], t[b]):.2f}')
print(json.dumps(low))`;
  const run = spawnSync('python3', ['-c', code], { encoding: 'utf8' });
  assert.equal(run.status, 0, run.stderr);
  assert.deepEqual(JSON.parse(run.stdout), []);
});
