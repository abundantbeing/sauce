import { test } from 'node:test';
import assert from 'node:assert/strict';
import rule, { anchors } from './rules/doc-anchors.mjs';

function said(files) {
  return rule.run({ textFiles: Object.keys(files), exists: (file) => file in files, read: (file) => files[file] }).map((issue) => issue.message);
}

test('headings become the anchors a reader lands on', () => {
  assert.deepEqual([...anchors('# How it works\n\n## No two alike\n\n## `deal.mjs`, dealt\n\n## Notes\n\n## Notes\n')], ['how-it-works', 'no-two-alike', 'dealmjs-dealt', 'notes', 'notes-1']);
});

test('a link to a section that moved away is caught, in the same file and in another', () => {
  assert.match(said({ 'README.md': '<a href="#previews">Previews</a>\n\n## Styles\n' })[0], /#previews in README\.md/);
  assert.match(said({ 'README.md': '# A\n', 'docs/a.md': 'See [install](../README.md#install).\n' })[0], /#install in README\.md/);
});

test('a link that lands, a link to another site and an example in a code block are left alone', () => {
  assert.deepEqual(said({ 'README.md': '# A\n\n## Install\n\n[here](#install) [there](https://example.com/#nowhere)\n', 'docs/a.md': '[install](../README.md#install)\n\n```\n[x](#gone)\n```\n' }), []);
});
