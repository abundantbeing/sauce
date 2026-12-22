import { test } from 'node:test';
import assert from 'node:assert/strict';
import { aside, compare } from './aside.js';

const SHOPS = [
  { id: 'quay', name: 'Quay', now: 2100, before: 4600 },
  { id: 'hill', name: 'Hill', now: 5200, before: 5000 },
  { id: 'arcade', name: 'Arcade', now: 3900, before: 4100 },
];

test('the change, its main cause and its share come out of the rows', () => {
  const r = compare(SHOPS);
  assert.equal(r.now, 11200);
  assert.equal(r.before, 13700);
  assert.equal(r.direction, 'down');
  assert.equal(r.main.id, 'quay');
  assert.equal(r.main.part, 1);
  assert.equal(r.against.id, 'hill');
});

test('a row set aside leaves both periods, never one', () => {
  const r = compare(SHOPS, { without: ['quay'] });
  assert.equal(r.now, 9100);
  assert.equal(r.before, 9100);
  assert.equal(r.direction, 'steady');
  assert.equal(r.main, null);
  assert.deepEqual(r.left.map((x) => x.id), ['quay']);
});

test('nothing before, or everything set aside, is said and never divided', () => {
  const fresh = compare([{ id: 'new', now: 40, before: 0 }]);
  assert.equal(fresh.change, null);
  assert.equal(fresh.enough, false);
  const none = compare(SHOPS, { without: SHOPS.map((s) => s.id) });
  assert.equal(none.enough, false);
  assert.equal(none.direction, 'steady');
});

test('listeners hear every change and a name that is gone stops counting', () => {
  const kept = aside(SHOPS);
  const heard = [];
  const stop = kept.listen((r) => heard.push(r.now));
  kept.toggle('quay');
  kept.toggle('quay');
  kept.toggle('hill');
  kept.replace(SHOPS.slice(0, 1));
  stop();
  kept.clear();
  assert.deepEqual(heard, [11200, 9100, 11200, 6000, 2100]);
});
