import test from 'node:test';
import assert from 'node:assert/strict';
import { cpSync, existsSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { checkStyle, contrast, digestMarkdown, palette, proposeRoles, scopeTokens, themesOf } from './recipe.mjs';

const SKILL = fileURLToPath(new URL('../', import.meta.url));
const STYLES = fileURLToPath(new URL('../../sauce-styles/styles/', import.meta.url));
const SCRIPT = fileURLToPath(new URL('./recipe.mjs', import.meta.url));
const chrome = !!process.env.CHROME_PATH;

function scratch(t) {
  const dir = mkdtempSync(join(tmpdir(), 'sauce-recipe-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  return dir;
}

test('contrast follows WCAG and the palette finds two inks by area', () => {
  assert.equal(Math.round(contrast('#000000', '#FFFFFF')), 21);
  const pixels = [...Array(300).fill([247, 247, 244]), ...Array(90).fill([42, 33, 27]), ...Array(10).fill([245, 245, 242])];
  const found = palette(pixels);
  assert.deepEqual(found.map((c) => c.color), ['#F7F7F4', '#2A211B']);
  assert.equal(found[0].share, 0.775);
});

test('every library style passes the check, and the template does not', () => {
  for (const id of readdirSync(STYLES, { withFileTypes: true }).filter((d) => d.isDirectory() && d.name !== '_template').map((d) => d.name)) {
    assert.deepEqual(checkStyle(join(STYLES, id)), [], id);
  }
  assert.ok(checkStyle(join(STYLES, '_template')).some((p) => /kit\.json still has WRITE:/.test(p)));
});

test('the check names a weak ink, a default face, a lost role and a short kit', (t) => {
  const dir = scratch(t);
  cpSync(join(SKILL, 'examples', 'firing-chart'), dir, { recursive: true });
  const css = readFileSync(join(dir, 'tokens.css'), 'utf8').replace('--ink-3:#6C645C;', '--ink-3:#B6AA9C;').replace('"Barlow",Arial', '"Inter",Arial').replace('--hair:1px;', '');
  writeFileSync(join(dir, 'tokens.css'), css);
  const kit = JSON.parse(readFileSync(join(dir, 'kit.json'), 'utf8'));
  kit.signals = ['one'];
  writeFileSync(join(dir, 'kit.json'), JSON.stringify(kit));
  const problems = checkStyle(dir).join('\n');
  assert.match(problems, /light: --ink-3 on --bg is 2\.\d+:1, under 4\.5:1/);
  assert.match(problems, /--f-text is Inter/);
  assert.match(problems, /never sets --hair/);
  assert.match(problems, /three or four signals/);
});

test('themes and scoping read light-first and dark-first styles alike', () => {
  const light = ':root{color-scheme:light;--bg:#FFFFFF}:root[data-theme="dark"]{color-scheme:dark;--bg:#000000}@media (prefers-color-scheme:dark){:root:not([data-theme="light"]){--bg:#000000}}';
  assert.deepEqual(themesOf(light), { light: { '--bg': '#FFFFFF' }, dark: { '--bg': '#000000' } });
  const scoped = scopeTokens(light);
  assert.match(scoped, /^\.specimen\{/);
  assert.match(scoped, /\.specimen\.dark\{/);
  assert.doesNotMatch(scoped, /@media|:root/);
  const dark = ':root{color-scheme:dark;--bg:#111111}:root[data-theme="light"]{color-scheme:light;--bg:#EEEEEE}';
  assert.deepEqual(themesOf(dark), { dark: { '--bg': '#111111' }, light: { '--bg': '#EEEEEE' } });
});

test('the proposed roles take the strongest neutral ink, a muted brand accent and flag a tasteful face', () => {
  const digest = {
    kind: 'page',
    grounds: [{ color: '#F7F7F4', share: 0.6 }, { color: '#EEEFEB', share: 0.2 }, { color: 'picture', share: 0.1 }],
    inks: [{ color: '#5D544C', share: 0.4 }, { color: '#2A211B', share: 0.3 }, { color: '#336557', share: 0.05 }],
    borders: [{ key: '1px #3D7768', share: 0.9 }],
    faces: [{ family: 'Bricolage Grotesque', size: 40, chars: 12, weight: 600, lead: 1.1, track: -0.01, case: 'none' }, { family: 'Bricolage Grotesque', size: 16, chars: 900, weight: 400, lead: 1.5, track: 0, case: 'none' }],
    families: [{ key: 'Bricolage Grotesque', share: 1 }],
    radii: [{ key: '12px' }], moves: [{ key: '140ms ease' }], loaded: ['Bricolage Grotesque'],
  };
  const { roles, notes } = proposeRoles(digest);
  assert.equal(roles['--ink'], '#2A211B');
  assert.equal(roles['--ink-2'], '#5D544C');
  assert.equal(roles['--accent'], '#3D7768');
  assert.equal(roles['--on-accent'], '#F7F7F4');
  assert.equal(roles['--f-display'], 'Bricolage Grotesque');
  assert.equal(notes.filter((n) => /tasteful defaults/.test(n)).length, 1);
});

test('the example recipe is what the script writes from its numbers', () => {
  const folder = join(SKILL, 'examples', 'kiln-log');
  const digest = JSON.parse(readFileSync(join(folder, 'digest.json'), 'utf8'));
  assert.equal(readFileSync(join(folder, 'digest.md'), 'utf8').replace(/\r\n/g, '\n'), digestMarkdown(digest));
  assert.doesNotMatch(JSON.stringify(digest), /file:|[A-Z]:[\\/]|\/Users\//);
});

test('taste reads a page at both widths and a picture by area', { skip: !chrome && 'set CHROME_PATH to run' }, (t) => {
  const out = scratch(t);
  const page = fileURLToPath(new URL('../../sauce-reduce/examples/after.html', import.meta.url));
  const run = spawnSync(process.execPath, [SCRIPT, 'taste', page, '--name', 'kiln', '--out', out, '--wait', '300'], { encoding: 'utf8', timeout: 120000 });
  assert.equal(run.status, 0, run.stderr);
  const digest = JSON.parse(readFileSync(join(out, 'kiln', 'digest.json'), 'utf8'));
  assert.equal(digest.kind, 'page');
  assert.equal(digest.grounds[0].color, '#F7F7F4');
  assert.equal(digest.roles.roles['--ink'], '#2A211B');
  for (const shot of digest.shots) assert.ok(existsSync(join(out, 'kiln', shot)), shot);
  const picture = spawnSync(process.execPath, [SCRIPT, 'taste', join(out, 'kiln', 'first.jpg'), '--name', 'still', '--out', out], { encoding: 'utf8', timeout: 120000 });
  assert.equal(picture.status, 0, picture.stderr);
  const still = JSON.parse(readFileSync(join(out, 'still', 'digest.json'), 'utf8'));
  assert.equal(still.kind, 'picture');
  assert.ok(still.palette.length >= 2);
  assert.ok(existsSync(join(out, 'still', 'reference.jpg')));
});
