import { test } from 'node:test';
import assert from 'node:assert/strict';
import { FORMS } from './forms.js';

const SPECS = {
  strips: { x: [0, 1, 2, 3, 4], events: [{ at: 2, label: 'door' }], strips: [{ name: 'Heat', unit: '°', values: [8, 9, 14, 13, 9], band: [7, 11] }, { name: 'Damp', unit: '%', values: [92, 93, null, null, null], band: [90, 96] }] },
  causes: { from: 100, causes: [{ name: 'Rain', by: -30 }, { name: 'Fair', by: 12 }] },
  cone: { values: [0, 10, 18, 25], length: 12, target: 90, low: 60, likely: 78, high: 95 },
  stream: { steps: [{ name: 'Opened', count: 900 }, { name: 'Chose', count: 610 }, { name: 'Paid', count: 180 }] },
  lanes: { from: 9, to: 17, now: 12, step: 2, lanes: [{ name: 'Room 1', runs: [{ from: 9, to: 11, name: 'Hip' }, { from: 11, to: 13.5, due: 12.5, name: 'Knee' }] }] },
  days: { startsOn: 2, days: Array.from({ length: 30 }, (_, i) => ({ name: `day ${i + 1}`, full: i < 9 ? 1 : 0.3, shut: i === 9 })) },
  ranges: { rows: [{ name: 'Ada', usual: [60, 64], now: 63 }, { name: 'Bo', usual: [58, 60], now: 66 }], better: 'low' },
  cohorts: { groups: [{ name: 'March', size: 40, kept: [1, 0.9, 0.5, 0.48] }, { name: 'April', size: 60, kept: [1, 0.88, 0.52] }] },
};

test('every form has a spec here, and every one draws clean shapes and a table at phone and desktop width', () => {
  assert.deepEqual(Object.keys(SPECS).sort(), Object.keys(FORMS).sort());
  for (const [form, spec] of Object.entries(SPECS)) for (const [W, H] of [[340, 260], [900, 320]]) {
    const { shapes, table } = FORMS[form](spec, W, H);
    assert.ok(shapes.length > 3, form);
    for (const shape of shapes) assert.doesNotMatch(JSON.stringify(shape), /NaN|undefined|null|Infinity/, `${form} at ${W}: ${JSON.stringify(shape)}`);
    for (const shape of shapes.filter((s) => s.tag === 'rect')) assert.ok(shape.width >= 0 && shape.height >= 0, `${form} at ${W}: ${JSON.stringify(shape)}`);
    assert.ok(table.rows.every((row) => row.length === table.head.length), form);
  }
});

test('a strip colours only the stretch outside its band, cut where it crosses', () => {
  const out = FORMS.strips(SPECS.strips, 500, 240).shapes.filter((s) => s.class === 'sf-trace is-out');
  assert.equal(out.length, 1);
  const xs = [...out[0].d.matchAll(/[ML]([\d.]+)/g)].map((m) => Number(m[1]));
  const step = (500 - 76) / 4;
  assert.ok(xs[0] > step && xs[0] < step * 2 && xs.at(-1) > step * 3 && xs.at(-1) < step * 4, xs.join(' '));
});

test('a reading that has stopped says so and never repeats its last value', () => {
  const words = FORMS.strips(SPECS.strips, 500, 240).shapes.filter((s) => s.tag === 'text').map((s) => s.text);
  assert.ok(words.includes('silent') && !words.includes('93%'));
});

test('a long recording keeps its table short enough to listen to, and still reads at every point', () => {
  const x = Array.from({ length: 288 }, (_, i) => i);
  const plan = FORMS.strips({ x, strips: [{ name: 'Heat', unit: ' °', values: x.map((i) => i / 10), band: [2, 9] }] }, 900, 200);
  assert.ok(plan.table.rows.length <= 24);
  assert.deepEqual(plan.table.rows.at(-1), [287, 28.7]);
  assert.deepEqual(plan.at(100), [100, 10]);
});

test('the time labels under the strips keep one distance and end on the last reading', () => {
  const x = Array.from({ length: 73 }, (_, i) => i);
  for (const width of [340, 500, 762, 1500]) {
    const { shapes } = FORMS.strips({ x, xFormat: (i) => `0${i % 10}:00`, strips: [{ name: 'Heat', values: x, band: [2, 9] }] }, width, 300);
    const at = shapes.filter((shape) => shape.class === 'sf-axis').map((shape) => shape.x);
    const gaps = at.slice(1).map((v, i) => v - at[i]);
    assert.ok(at.length >= 3, `${width}: ${at.length} labels`);
    assert.ok(Math.max(...gaps) - Math.min(...gaps) < 1, `${width}: ${gaps}`);
    assert.ok(gaps[0] >= 66, `${width}: ${gaps[0]}`);
    assert.equal(shapes.filter((shape) => shape.class === 'sf-axis').at(-1).text, '02:00');
  }
});

test('the stream opens the step that loses the largest share, not the largest number', () => {
  const { worst } = FORMS.stream({ steps: [{ name: 'a', count: 1000 }, { name: 'b', count: 700 }, { name: 'c', count: 460 }, { name: 'd', count: 200 }] }, 900, 300);
  assert.equal(worst.i, 3);
});

test('the lineup puts first whoever is furthest from their own usual', () => {
  assert.deepEqual(FORMS.ranges(SPECS.ranges, 500, 200).order, ['Bo', 'Ada']);
});

test('the book names the next real gap and skips a day that is shut', () => {
  assert.equal(FORMS.days(SPECS.days, 700, 200).gap.name, 'day 11');
});

test('the causes add up to where the figure is now', () => {
  assert.ok(FORMS.causes(SPECS.causes, 600, 240).shapes.some((s) => s.text === '82'));
});

test('a name in a lane never sits under the line for now', () => {
  const lane = (now) => FORMS.lanes({ from: 8, to: 18, now, lanes: [{ name: 'Press', runs: [{ from: 13, to: 17, name: 'soles' }] }] }, 700, 200).shapes;
  const name = (shapes) => shapes.find((s) => s.text === 'soles').x, line = (shapes) => shapes.find((s) => s.class === 'sf-now').x1;
  const crossed = lane(13.4), clear = lane(16);
  assert.ok(name(crossed) > line(crossed));
  assert.ok(name(clear) + 35 < line(clear));
});

test('lateness reads as a round figure in the table', () => {
  const { table } = FORMS.lanes({ from: 8, to: 18, lanes: [{ name: 'Stitcher', runs: [{ from: 8, to: 14.6, due: 12.5, name: 'six pairs' }] }] }, 700, 200);
  assert.equal(table.rows[0][4], 2.1);
});

test('a few weeks spread across the drawing instead of huddling in a corner', () => {
  const widest = (weeks, W) => Math.max(...FORMS.days({ days: Array.from({ length: weeks * 7 }, (_, i) => ({ name: `day ${i}`, full: 0.7 })) }, W, 200).shapes.filter((s) => s.tag === 'rect').map((s) => s.x + s.width));
  assert.ok(widest(4, 520) > 260);
  for (const weeks of [2, 4, 9, 30]) assert.ok(widest(weeks, 340) <= 342, `${weeks}`);
});
