import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { SCREENS, compare, family, gridOf, keep, likeness, lookAlike, plan, silhouette } from './silhouette.mjs';

const box = (kind, x, y, w, h) => ({ kind, x, y, w, h });
const bar = [box('menu', 40, 20, 130, 40), box('menu', 640, 24, 200, 24), box('menu', 1260, 24, 130, 24)];
const screen = (...boxes) => ({ width: 1440, height: 900, boxes: [...bar, ...boxes] });

const LAYOUTS = {
  caseRight: screen(box('words', 40, 190, 450, 250), box('words', 45, 505, 360, 30), box('action', 45, 710, 160, 60), box('subject', 560, 90, 720, 700)),
  chairRight: screen(box('words', 75, 245, 430, 170), box('words', 75, 450, 240, 60), box('action', 75, 560, 230, 65), box('subject', 0, 0, 1440, 900)),
  lampRight: screen(box('words', 75, 230, 400, 120), box('words', 75, 370, 320, 60), box('action', 75, 460, 420, 230), box('subject', 500, 0, 940, 900)),
  caseLeft: screen(box('words', 950, 190, 450, 250), box('action', 950, 710, 160, 60), box('subject', 60, 90, 720, 700)),
  nameAcross: screen(box('words', 60, 95, 1320, 310), box('words', 55, 420, 310, 70), box('action', 55, 515, 310, 65), box('subject', 0, 400, 1440, 500)),
  pictureOnTop: screen(box('subject', 0, 80, 1440, 460), box('words', 200, 600, 1040, 200), box('action', 600, 830, 240, 50)),
  posterInTheMiddle: screen(box('subject', 0, 70, 1440, 830), box('words', 460, 230, 520, 330), box('action', 480, 660, 430, 90)),
  toolBench: screen(box('words', 40, 100, 110, 480), box('subject', 195, 100, 800, 560), box('words', 1025, 80, 340, 400), box('action', 1025, 635, 375, 75)),
  typeAlone: screen(box('words', 60, 200, 1300, 400), box('action', 60, 700, 240, 60)),
};
const wide = (name) => ({ wide: gridOf(LAYOUTS[name], SCREENS.wide) });

test('a first screen is kept as twelve by eight marks of menu, words, subject, action and empty ground', () => {
  assert.deepEqual(wide('caseRight').wide, [
    'm....mm...mm',
    'wwww.ssssss.',
    'wwwwwssssss.',
    'wwwwwssssss.',
    'wwww.ssssss.',
    '.....ssssss.',
    'aa...ssssss.',
    '............',
  ]);
  const phone = gridOf({ width: 390, height: 844, boxes: [box('menu', 16, 16, 60, 44), box('words', 16, 90, 358, 140), box('subject', 0, 280, 390, 400), box('action', 16, 740, 358, 56)] }, SCREENS.phone);
  assert.equal(phone.length, 12);
  assert.equal(phone[0], 'm.....');
  assert.equal(phone[6], 'ssssss');
  assert.equal(phone[10], 'aaaaaa');
});

test('the plan is said in words', () => {
  const says = Object.fromEntries(Object.keys(LAYOUTS).map((name) => [name, plan(wide(name).wide)]));
  assert.deepEqual(says, {
    caseRight: 'words left, subject right',
    chairRight: 'words left, subject right',
    lampRight: 'words left, subject right',
    caseLeft: 'subject left, words right',
    nameAcross: 'words on top, subject below',
    pictureOnTop: 'subject on top, words below',
    posterInTheMiddle: 'words in the middle of the subject',
    toolBench: 'words on both sides of the subject',
    typeAlone: 'words alone, across the middle',
  });
});

test('three subjects on the right of a column of words are one plan, and a mirrored or stacked one is another', () => {
  for (const [a, b] of [['caseRight', 'chairRight'], ['chairRight', 'lampRight'], ['caseRight', 'lampRight']]) assert.ok(compare(wide(a), wide(b)).alike, `${a} and ${b}`);
  for (const other of ['caseLeft', 'nameAcross', 'pictureOnTop', 'posterInTheMiddle', 'toolBench', 'typeAlone']) assert.equal(compare(wide('caseRight'), wide(other)).alike, false, other);
  assert.equal(likeness(wide('caseRight').wide, wide('caseRight').wide), 1);
  assert.ok(likeness(wide('caseRight').wide, wide('caseLeft').wide) < 0.5);
});

test('a likeness is told as a run, as a count, or not at all', () => {
  const entry = (name) => ({ silhouette: wide(name) });
  assert.equal(family(wide('caseRight'), [entry('chairRight'), entry('lampRight'), entry('nameAcross')]).says, 'words left, subject right, same as your last two builds');
  assert.equal(family(wide('caseRight'), [entry('chairRight')]).says, 'words left, subject right, same as your last build');
  assert.equal(family(wide('caseRight'), [entry('nameAcross'), entry('chairRight'), entry('caseLeft'), entry('lampRight')]).says, 'words left, subject right, same as two of your last four builds');
  assert.equal(family(wide('caseRight'), [entry('nameAcross'), entry('chairRight')]), null, 'one like it further back is no family');
  assert.equal(family(wide('caseRight'), []), null);
});

const room = () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'sauce-silhouette-'));
  const home = path.join(root, 'home');
  const site = (name) => ({ project: path.join(root, name), home });
  const deal = (name, at) => {
    const entry = { at, seed: name + at, style: 'ledger', project: name, dir: path.join(root, name) };
    for (const file of [path.join(home, 'history.json'), path.join(root, name, '.sauce', 'history.json')]) {
      fs.mkdirSync(path.dirname(file), { recursive: true });
      const list = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')) : [];
      fs.writeFileSync(file, JSON.stringify([entry, ...list]));
    }
  };
  return { site, deal, history: () => JSON.parse(fs.readFileSync(path.join(home, 'history.json'), 'utf8')) };
};

test('a silhouette is kept beside the newest deal of its own project, and nothing else in the history changes', () => {
  const { site, deal, history } = room();
  deal('harbour', '2026-12-01');
  deal('harbour', '2026-12-03');
  deal('quarry', '2026-12-05');
  assert.equal(keep(silhouette({ wide: LAYOUTS.caseRight }), site('harbour')), 2);
  const [quarry, second, first] = history();
  assert.equal(quarry.silhouette, undefined);
  assert.equal(first.silhouette, undefined);
  assert.deepEqual(second.silhouette, wide('caseRight'));
  assert.deepEqual({ ...second, silhouette: undefined }, { at: '2026-12-03', seed: 'harbour2026-12-03', style: 'ledger', project: 'harbour', dir: site('harbour').project, silhouette: undefined });
});

test('a build is compared with the newest build of every other project, never with itself', () => {
  const { site, deal } = room();
  for (const [i, [name, layout]] of [['one', 'nameAcross'], ['two', 'chairRight'], ['three', 'lampRight']].entries()) {
    deal(name, `2026-12-0${i + 1}`);
    keep(silhouette({ wide: LAYOUTS[layout] }), site(name));
  }
  deal('four', '2026-12-04');
  assert.equal(lookAlike(site('four')), null, 'nothing was swept yet');
  keep(silhouette({ wide: LAYOUTS.caseRight }), site('four'));
  assert.equal(lookAlike(site('four')).says, 'words left, subject right, same as your last two builds');
  keep(silhouette({ wide: LAYOUTS.posterInTheMiddle }), site('four'));
  assert.equal(lookAlike(site('four')), null);
});

test('a project that was never dealt, or a history in another shape, still keeps its own file', () => {
  const { site } = room();
  const box = site('loose');
  assert.equal(keep(silhouette({ wide: LAYOUTS.typeAlone }), box), 0);
  assert.equal(JSON.parse(fs.readFileSync(path.join(box.project, '.sauce', 'silhouette.json'), 'utf8')).plan, 'words alone, across the middle');
  fs.mkdirSync(box.home, { recursive: true });
  fs.writeFileSync(path.join(box.home, 'history.json'), '{"builds":[]}');
  assert.equal(keep(silhouette({ wide: LAYOUTS.typeAlone }), box), 0);
  assert.equal(fs.readFileSync(path.join(box.home, 'history.json'), 'utf8'), '{"builds":[]}');
});
