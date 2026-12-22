import { test } from 'node:test';
import assert from 'node:assert/strict';
import { MARKERS, contrast, coverage, inkAt, judge, letters, needed, pickMarker, say } from './ink.mjs';

const [MARKER] = MARKERS;

const image = (width, height, paint) => {
  const data = new Uint8Array(width * height * 3);
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) data.set(paint(x, y).map(Math.round), (y * width + x) * 3);
  return { width, height, data };
};
const mix = (under, over, share) => under.map((v, c) => v + (over[c] - v) * share);

function shoot({ ground, ink, cover, width = 120, height = 40 }) {
  return {
    hidden: image(width, height, ground),
    shown: image(width, height, (x, y) => mix(ground(x, y), ink, cover(x, y))),
    marked: image(width, height, (x, y) => mix(ground(x, y), MARKER, cover(x, y))),
  };
}

const bars = (x, y) => (y < 8 || y >= 32 || x < 10 || x >= 110 ? 0 : x % 10 < 5 ? 1 : x % 10 === 5 ? 0.4 : 0);
const title = { text: 'Cove 38', size: 64, weight: 400, opacity: 1, rects: [[10, 0, 100, 40]] };
const WHITE = [255, 255, 255], NIGHT = [20, 24, 32];

test('contrast is the web standard\'s arithmetic', () => {
  assert.equal(contrast(WHITE, [0, 0, 0]).toFixed(1), '21.0');
  assert.equal(contrast([118, 118, 118], WHITE).toFixed(2), '4.54');
  assert.equal(needed({ size: 24, weight: 400 }), 3);
  assert.equal(needed({ size: 19, weight: 700 }), 3);
  assert.equal(needed({ size: 19, weight: 400 }), 4.5);
});

test('how much of a pixel a letter covers is read from the marked picture, on any ground', () => {
  for (const ground of [NIGHT, WHITE, [240, 60, 160], [90, 140, 60]]) {
    for (const share of [0, 0.4, 1]) assert.ok(Math.abs(coverage(ground, mix(ground, MARKER, share).map(Math.round)) - share) < 0.04, `${ground} ${share}`);
  }
  assert.equal(coverage(MARKER, MARKER), 0, 'a ground in the marker\'s own colour says nothing, so another marker is picked');
  assert.deepEqual(pickMarker(image(20, 20, () => [250, 12, 240]), [[0, 0, 20, 20]]), MARKERS[1]);
  assert.deepEqual(pickMarker(image(20, 20, () => NIGHT), [[0, 0, 20, 20]]), MARKER);
  assert.equal(coverage([40, 40, 40], [220, 230, 90]), 0, 'a ground that moved between two pictures is no letter');
});

test('the ink is read back through a see-through edge and a faded word', () => {
  assert.deepEqual(inkAt(NIGHT, mix(NIGHT, WHITE, 0.6), 0.6), WHITE);
  const faded = shoot({ ground: () => NIGHT, ink: WHITE, cover: (x, y) => bars(x, y) * 0.6 });
  const read = letters(faded, title.rects, { opacity: 0.6 });
  assert.ok(read.length > 1000);
  const drawn = mix(NIGHT, WHITE, 0.6);
  assert.ok(read.every((p) => p.ink.every((v, c) => Math.abs(v - drawn[c]) <= 3)), 'a word at 60% is judged at the colour the eye gets');
});

test('white words over a night sky pass, and only the letters are read, not the box round them', () => {
  const shots = shoot({ ground: () => NIGHT, ink: WHITE, cover: bars });
  const read = letters(shots, title.rects);
  assert.equal(read.length, 10 * 5 * 24);
  assert.equal(judge(shots, title).level, null);
});

test('a bright patch behind part of the words is told as a share, a side and a fix that works', () => {
  const ground = (x) => (x >= 79 ? [236, 226, 205] : NIGHT);
  const shots = shoot({ ground, ink: WHITE, cover: bars });
  const found = judge(shots, title);
  assert.equal(found.level, 'FAIL');
  assert.equal(Math.round(found.share * 100), 30);
  assert.equal(found.side, 'at the right end');
  assert.equal(found.swap, false, 'dark words would be lost on the night');
  assert.equal(judge(shoot({ ground: (x) => (x < 60 ? [236, 226, 205] : NIGHT), ink: WHITE, cover: bars }), title).side, 'in the left half');
  assert.equal(judge(shoot({ ground: () => [236, 226, 205], ink: WHITE, cover: bars }), title).side, null, 'weak all over is not weak at one end');
  assert.ok(found.veil >= 30 && found.veil <= 60, String(found.veil));
  const veiled = shoot({ ground: (x, y) => ground(x, y).map((v) => v * (1 - found.veil / 100)), ink: WHITE, cover: bars });
  assert.equal(judge(veiled, title).level, null, 'the veil it asks for is enough');
  assert.match(say(title, found), /^30% of the letters of "Cove 38" fall under 3 to 1 against the picture behind them, mostly at the right end \(the worst reads 1\.\d to 1\)\. Fix: darken the picture under the words by \d+%/);
});

test('words in the wrong ink altogether are told to change ink', () => {
  const found = judge(shoot({ ground: (x, y) => [230 + (x % 7), 225, 210 + (y % 5)], ink: [250, 248, 240], cover: bars }), title);
  assert.equal(found.level, 'FAIL');
  assert.equal(found.swap, true);
  assert.match(say(title, found), /set the words dark, which clears 3 to 1/);
});

test('small words between 3 and 4.5 to 1 are a warning, and under 3 a fail', () => {
  const small = { ...title, size: 16 };
  const grey = (v) => shoot({ ground: () => [v, v, v], ink: WHITE, cover: bars });
  assert.equal(judge(grey(130), small).level, 'WARN');
  assert.equal(judge(grey(130), small).limit, 4.5);
  assert.equal(judge(grey(130), title).level, null);
  assert.equal(judge(grey(170), small).level, 'FAIL');
  assert.equal(judge(grey(100), small).level, null);
});

test('a phone screenshot at two pixels to one is read at its own scale, and hidden words are left out', () => {
  const twice = shoot({ ground: () => NIGHT, ink: WHITE, cover: (x, y) => bars(x / 2 | 0, y / 2 | 0), width: 240, height: 80 });
  assert.equal(letters(twice, title.rects, { scale: 2 }).length, 10 * 10 * 48);
  const covered = shoot({ ground: () => NIGHT, ink: WHITE, cover: () => 0 });
  assert.equal(judge(covered, title), null);
});
