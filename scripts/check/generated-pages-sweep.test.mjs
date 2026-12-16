import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, mkdtempSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { readSheet, renderSheet } from '../../skills/sauce-reduce/scripts/proof-sheet.mjs';

const ROOT = fileURLToPath(new URL('../../', import.meta.url));
const SWEEP = join(ROOT, 'skills/sauce-responsive/scripts/sweep.mjs');
const chrome = !!process.env.CHROME_PATH;

function pages(dir) {
  const sheets = readdirSync(join(ROOT, 'skills/sauce-reduce/examples')).filter((name) => name.endsWith('.proof.json')).map((name) => {
    const file = join(dir, name.replace('.proof.json', '.html'));
    writeFileSync(file, renderSheet(readSheet(join(ROOT, 'skills/sauce-reduce/examples', name))));
    return file;
  });
  const recipes = join(ROOT, 'skills/sauce-recipe/examples');
  const boards = readdirSync(recipes, { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => join(recipes, d.name, 'board.html')).filter(existsSync);
  return [...sheets, ...boards];
}

test('every page a Sauce script writes passes the responsive sweep on a phone and a desktop, in both themes', { skip: !chrome && 'set CHROME_PATH to run' }, (t) => {
  const dir = mkdtempSync(join(tmpdir(), 'sauce-generated-sweep-'));
  t.after(() => rmSync(dir, { force: true, recursive: true }));
  const found = pages(dir);
  assert.ok(found.length >= 2);
  for (const page of found) {
    const run = spawnSync(process.execPath, [SWEEP, pathToFileURL(page).href, '--widths', '1440,390', '--themes', 'light,dark', '--out', join(dir, 'sweep'), '--wait', '400'], { encoding: 'utf8', timeout: 180000 });
    assert.equal(run.status, 0, `${page}\n${run.stdout}${run.stderr}`);
  }
});
