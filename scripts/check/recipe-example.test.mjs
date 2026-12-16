import test from 'node:test';
import assert from 'node:assert/strict';
import { cpSync, existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import rule from './rules/recipe-example.mjs';

const ROOT = fileURLToPath(new URL('../../', import.meta.url));
const EXAMPLES = 'skills/sauce-recipe/examples';

function copyOf(t) {
  const root = mkdtempSync(join(tmpdir(), 'sauce-recipe-lint-'));
  t.after(() => rmSync(root, { force: true, recursive: true }));
  cpSync(join(ROOT, EXAMPLES), join(root, EXAMPLES), { recursive: true });
  return {
    root,
    repo: {
      exists: (file) => existsSync(join(root, file)),
      read: (file) => readFileSync(join(root, file), 'utf8').replace(/\r\n/g, '\n'),
      json: (file) => JSON.parse(readFileSync(join(root, file), 'utf8')),
      path: (file) => join(root, file),
    },
  };
}

test('the committed recipe example is current', (t) => {
  assert.deepEqual(rule.run(copyOf(t).repo), []);
});

test('a board left behind by its style, a hand-edited digest and a weak ink are each named', (t) => {
  const { root, repo } = copyOf(t);
  const tokens = join(root, EXAMPLES, 'firing-chart', 'tokens.css');
  writeFileSync(tokens, readFileSync(tokens, 'utf8').replace('--ink-3:#6C645C;', '--ink-3:#B6AA9C;'));
  const digest = join(root, EXAMPLES, 'kiln-log', 'digest.md');
  writeFileSync(digest, readFileSync(digest, 'utf8') + '\nA line nobody measured.\n');
  const messages = rule.run(repo).map((p) => `${p.file} ${p.message}`).join('\n');
  assert.match(messages, /firing-chart\/ light: --ink-3 on --bg is 2\.\d+:1/);
  assert.match(messages, /digest\.md is not what digest\.json writes/);
  assert.match(messages, /board\.tokens\.css is out of date; redraw it with node skills\/sauce-recipe\/scripts\/recipe\.mjs board/);
});

test('a missing board is named rather than redrawn', (t) => {
  const { root, repo } = copyOf(t);
  rmSync(join(root, EXAMPLES, 'kiln-log', 'board.html'));
  const [missing] = rule.run(repo);
  assert.equal(missing.file, `${EXAMPLES}/kiln-log/board.html`);
  assert.match(missing.message, /is missing/);
});
