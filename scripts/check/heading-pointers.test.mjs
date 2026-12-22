import { test } from 'node:test';
import assert from 'node:assert/strict';
import rule from './rules/heading-pointers.mjs';

function said(files) {
  return rule.run({ textFiles: Object.keys(files), exists: (file) => file in files, read: (file) => files[file] }).map((issue) => issue.message);
}

test('a pointer to a heading that is not there is caught, wherever the file sits', () => {
  const files = (line) => ({ 'skills/a/references/one.md': `# One\n\n${line}\n`, 'skills/a/references/two.md': '# Two\n\n## The theme control\n', 'skills/a/SKILL.md': '# A\n' });
  assert.match(said(files('See `two.md`, "Phones".'))[0], /"Phones" in two\.md/);
  assert.match(said(files('The line in SKILL.md, under "Use", says.'))[0], /"Use" in SKILL\.md/);
  assert.deepEqual(said(files('See `two.md`, "The theme control".')), []);
  assert.deepEqual(said(files('See `elsewhere.md`, "Anything".')), []);
});
