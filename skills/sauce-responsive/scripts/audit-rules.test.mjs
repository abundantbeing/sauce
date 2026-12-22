import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const source = fs.readFileSync(new URL('./audit.js', import.meta.url), 'utf8');
const reported = new Set([...source.matchAll(/add\((?:fails|warns|[^,]*\? fails : warns), '([a-z-]+)'/g)].map((m) => m[1]));
const gated = new Set([...source.matchAll(/\bon\(([^)]*)\)/g)].flatMap((m) => [...m[1].matchAll(/'([a-z-]+)'/g)].map((n) => n[1])));

test('every rule the audit reports can be asked for by name with { only: [...] }, and no name asks for nothing', () => {
  assert.ok(reported.size > 30);
  assert.deepEqual([...reported].filter((rule) => !gated.has(rule)), []);
  assert.deepEqual([...gated].filter((rule) => !reported.has(rule)), []);
});
