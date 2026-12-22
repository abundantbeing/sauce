import test from 'node:test';
import assert from 'node:assert/strict';
import rule from './rules/audit-explained.mjs';

const repo = (guide) => ({
  read: (file) => (file.endsWith('.md') ? guide : file.endsWith('audit.js') ? "add(fails, 'overflow', 'x');\nadd(phone ? fails : warns, 'tap-target', 'y');" : "runs.push({ rule: 'pour', msg });"),
});

test('a rule a report can print and the guide never explains fails, and so does an explanation of nothing', () => {
  assert.deepEqual(rule.run(repo('- `overflow`: wide.\n- `tap-target`, `pour`, on a phone: small.\n')), []);
  assert.match(rule.run(repo('- `overflow`: wide.\n- `pour`: early.\n'))[0].message, /reports tap-target/);
  assert.match(rule.run(repo('- `overflow`: wide.\n- `tap-target`, `pour`: small.\n- `ghost`: nothing.\n'))[0].message, /explains ghost/);
});
