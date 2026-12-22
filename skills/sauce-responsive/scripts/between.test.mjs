import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CHEAP, DEVICES, HOLDS_WHEN_LARGER, flatten, ignoresSetting, lines, ranges, walk, whenLarger } from './between.mjs';

const spill = (over) => ({ level: 'FAIL', rule: 'text-spill', at: '.ticket > p.code', text: 'Rua da Prata 118', over });
const breaksBetween = (from, to) => (w) => (w >= from && w <= to ? [spill(w - from + 1)] : []);

test('the list covers 320 to 1920 in 24 steps, each device on its own load, and never strides far', () => {
  const all = DEVICES.flatMap((d) => d.widths).sort((a, b) => a - b);
  assert.equal(all.length, 24);
  assert.equal(new Set(all).size, 24);
  assert.equal(all[0], 320);
  assert.equal(all[23], 1920);
  for (let i = 1; i < all.length; i++) assert.ok(all[i] / all[i - 1] <= 1.15, `${all[i - 1]} to ${all[i]}`);
  assert.ok(DEVICES.find((d) => d.id === 'phone').widths.every((w) => w <= 480));
  assert.ok(DEVICES.find((d) => d.id === 'tablet').widths.every((w) => w > 480 && w <= 1024));
});

test('a break between two steps is closed in on, and told as one range', async () => {
  const seen = await walk([680, 744, 768, 820, 912], breaksBetween(744, 818));
  const [found] = ranges(seen);
  const [[from, to]] = found.spans;
  assert.equal(from, 744);
  assert.ok(to >= 814 && to <= 818, String(to));
  assert.equal(found.over, to - from + 1, 'the worst reading in the range is the one told');
  assert.match(found.where, /^from 744 to 81\d$/);
});

test('ranges that touch an end, fill the list, stand alone or come twice say so', async () => {
  const told = async (probe) => ranges(await walk([320, 390, 480], probe, { budget: 0 }))[0].where;
  assert.equal(await told((w) => (w <= 390 ? [spill(2)] : [])), 'from 320 up to 390');
  assert.equal(await told((w) => (w >= 390 ? [spill(2)] : [])), 'from 390 up');
  assert.equal(await told(() => [spill(2)]), 'at every width');
  assert.equal(await told((w) => (w === 390 ? [spill(2)] : [])), 'at 390');
  assert.equal(await told((w) => (w !== 390 ? [spill(2)] : [])), 'at 320 and at 480');
});

test('closing in stops at its budget however much changes', async () => {
  let looks = 0;
  await walk([320, 1920], (w) => { looks += 1; return [{ ...spill(1), text: `at ${w}` }]; }, { budget: 10 });
  assert.equal(looks, 12);
});

test('a report is flattened to one finding per element, and a mouse screen is not held to thumb sizes', () => {
  const report = { width: 390, fails: [{ rule: 'overflow', msg: 'wide', culprits: [{ at: '.a', over: 12 }, { at: '.b', over: 4 }] }, { rule: 'tap-target', msg: 'small', items: [{ at: '.x', size: '30x30', text: 'Bag' }] }], warns: [{ rule: 'lonely-word', msg: 'lonely', at: 'h2', text: 'A long way home', word: 'home' }] };
  assert.deepEqual(flatten(report).map((f) => [f.level, f.rule, f.at]), [['FAIL', 'overflow', '.a'], ['FAIL', 'overflow', '.b'], ['FAIL', 'tap-target', '.x'], ['WARN', 'lonely-word', 'h2']]);
  assert.ok(!flatten({ ...report, width: 1280 }).some((f) => f.rule === 'tap-target'));
});

test('every line names the widths, the element and a fix ready to paste', async () => {
  const [line] = lines(ranges(await walk([680, 744, 768, 820], breaksBetween(744, 820), { budget: 0 })));
  assert.equal(line.level, 'FAIL');
  assert.equal(line.msg, 'from 744 up: "Rua da Prata 118" runs 77px past the border of its box. Fix: `.ticket > p.code { min-width: 0; overflow-wrap: anywhere; }`.');
  const one = (f) => lines([{ level: 'FAIL', where: 'at 390', at: '.x', text: 'Words', ...f }])[0].msg;
  for (const rule of CHEAP) assert.match(one({ rule, over: 6, side: 'off the bottom', lines: 2, word: 'Words', size: '30x30', now: 58, fit: 11.4 }), /Fix: /, rule);
  assert.match(one({ rule: 'ink-clipped', over: 6, side: 'off the bottom', clip: '.mask' }), /`\.mask \{ padding-bottom: 8px; margin-bottom: -8px; \}`/);
  assert.match(one({ rule: 'ink-clipped', over: 6, side: 'off the bottom', at: 'html > body > h1' }), /`h1 \{ padding-bottom/);
  assert.match(one({ rule: 'text-spill', over: 6, nowrap: true }), /white-space: normal; overflow-wrap: anywhere/);
  assert.match(one({ rule: 'breaks-apart', text: '€ 13,50', alone: true }), /`\.x \{ white-space: nowrap; \}`/);
  assert.match(one({ rule: 'breaks-apart', text: '€ 13,50' }), /`€&nbsp;13,50`/, 'a price inside a sentence is tied, not the sentence');
  assert.match(one({ rule: 'lonely-word', word: 'home', balanced: true }), /Fix: tie the last two words together/);
});

test('ten of the same thing are told once with a count, and a flood of one kind is cut short', () => {
  const tap = (n, at = '.tag') => ({ level: 'FAIL', rule: 'tap-target', at, text: `Tag ${n}`, size: '60x32', where: 'at every width' });
  const same = lines(Array.from({ length: 10 }, (_, n) => tap(n)));
  assert.equal(same.length, 1);
  assert.match(same[0].msg, /and 9 more like it/);
  const flood = lines(Array.from({ length: 12 }, (_, n) => tap(n, `.tag${n}`)));
  assert.equal(flood.length, 9);
  assert.match(flood[8].msg, /^4 more tap-target places/);
});

test('larger browser text reports only what it broke, from the smallest size that breaks it', () => {
  const price = { level: 'FAIL', rule: 'breaks-apart', at: '.price', text: '€ 13,50' };
  const usual = new Map([[390, new Map()], [320, new Map([[`text-spill|.ticket > p.code|Rua da Prata 118`, spill(3)]])]]);
  const found = whenLarger([
    { size: 20, width: 390, findings: [] },
    { size: 20, width: 320, findings: [spill(9), price, { level: 'WARN', rule: 'lonely-word', at: 'h2', text: 'x' }] },
    { size: 24, width: 390, findings: [price] },
    { size: 24, width: 320, findings: [spill(12), price] },
  ], usual);
  assert.deepEqual(found.map((f) => [f.rule, f.where]), [['breaks-apart', "with the browser's text at 20px and up, 320 and 390 wide"]]);
  assert.ok(HOLDS_WHEN_LARGER.every((rule) => CHEAP.includes(rule)));
});

test('type that hardly grows when the visitor asks for larger text is ignoring the setting', () => {
  assert.equal(ignoresSetting(17, 17, 24), true);
  assert.equal(ignoresSetting(17, 25.5, 24), false);
  assert.equal(ignoresSetting(17, 21, 24), false);
  assert.equal(ignoresSetting(0, 0, 24), false);
});
