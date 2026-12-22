import { test } from 'node:test';
import assert from 'node:assert/strict';

await import('./audit.js');
const { judge } = globalThis.sauceAudit;

const set = (lines, { size = 20, forced = [] } = {}) => lines.flatMap((line, row) => {
  let left = 0;
  return line.split(' ').map((text, i) => {
    const word = { text, left, right: left + text.length * size / 2, top: row * size * 1.1, bottom: row * size * 1.1 + size * 1.2, forced: i === 0 && forced.includes(row) };
    left = word.right + size / 4;
    return word;
  });
});
const rows = (...given) => judge.rows(set(...given));

test('words are read back into the lines they were set on, tight leading included', () => {
  assert.deepEqual(rows(['Start a free', 'month']).map((r) => r.words.map((w) => w.text).join(' ')), ['Start a free', 'month']);
  const mirrored = set(['one two three', 'four']).map((w) => ({ ...w, left: 200 - w.right, right: 200 - w.left }));
  assert.deepEqual(judge.rows(mirrored).map((r) => r.words.length), [3, 1], 'a script that runs from right to left reads the same');
  const tight = set(['SIX SEATS', 'SET HOURS']).map((w) => (w.top ? { ...w, top: 15, bottom: 39 } : w));
  assert.equal(judge.rows(tight).length, 2);
});

test('a line that starts with a comma or a full stop has lost it, and one that starts with a quote or a figure has not', () => {
  assert.equal(judge.loose(rows(['Last week we sold 1,307 books', ', 10% fewer than the week before'])), ',');
  assert.equal(judge.loose(rows(['All of it is Quayside', '.'])), '.');
  assert.equal(judge.loose(rows(['Last week we sold 1,307 books,', '10% fewer than the week before'])), null);
  assert.equal(judge.loose(rows(['It started above the cooker', '“and now it runs down the light”'])), null);
  assert.equal(judge.loose(rows(['Sent at', '.5 of the usual'], { forced: [1] })), null);
});

test('one short word left on the last line is lonely, and a long one, a pair or an authored break is not', () => {
  assert.equal(judge.lonely(rows(['A case that fits what you', 'carry'])), 'carry');
  assert.equal(judge.lonely(rows(['Made in', 'Lisbon'])), null);
  assert.equal(judge.lonely(rows(['A case that fits what', 'you carry'])), null);
  assert.equal(judge.lonely(rows(['A case that fits what you', 'carry'], { forced: [1] })), null);
  assert.equal(judge.lonely(rows(['Holdline'])), null);
});

test('a short label on two lines, any label on three, or one word dropped is a bad wrap', () => {
  assert.equal(judge.label(rows(['Start a', 'free month'])), 'short');
  assert.equal(judge.label(rows(['Reserve a table', 'for the late', 'sitting tonight'])), 'tall');
  assert.equal(judge.label(rows(['Reserve a table for the', 'night'])), 'lonely');
  assert.equal(judge.label(rows(['Start a free month'])), null);
  assert.equal(judge.label(rows(['Reserve a table for the', 'late sitting tonight'])), null);
  assert.equal(judge.label(rows(['Open', 'fit deck'], { forced: [1] })), null);
});

test('prices and times are found whole, in the forms people write them', () => {
  const found = (text) => judge.values(text).map((v) => v.text);
  assert.deepEqual(found('Timor, € 13,50 a bag'), ['€ 13,50']);
  assert.deepEqual(found('from $1,200 to 1.450 €'), ['$1,200', '1.450 €']);
  assert.deepEqual(found('Doors 6:30 pm, kitchen till 11 pm'), ['6:30 pm', '11 pm']);
  assert.deepEqual(found('245 kr per person'), ['245 kr']);
  assert.deepEqual(found('Built in 2014 with 38 seats'), []);
});

test('a word a reader needs whole is told from an address or a hyphenated pair', () => {
  for (const word of ['Mönchengladbach', '(Graça)', 'O’Donnell', 'SKU48213']) assert.ok(judge.whole(word), word);
  for (const word of ['hello@forma.example', 'single-origin', 'https://a.example/b', 'a']) assert.equal(judge.whole(word), false, word);
});

test('a link seen in the desktop header is lost on a phone unless it shows or a button holds it', () => {
  const desk = [{ text: 'The shell', href: '/#shell' }, { text: 'Cut notes', href: '/#notes' }, { text: 'The shell', href: '/#shell' }];
  assert.deepEqual(judge.navLost(desk, ['/#top']).map((l) => l.text), ['The shell', 'Cut notes']);
  assert.deepEqual(judge.navLost(desk, ['/#shell']).map((l) => l.text), ['Cut notes']);
  assert.deepEqual(judge.navLost(desk, ['/#shell', '/#notes']), []);
});

test('a small label may go down to 12px and a line that is read to 13px, and no further', () => {
  assert.equal(judge.floor(11, 6), 12);
  assert.equal(judge.floor(12, 6), 0);
  assert.equal(judge.floor(12, 48), 13);
  assert.equal(judge.floor(13, 48), 0);
});

test('a line whose end runs under the piece beside it is told, with the side and about how much is gone', () => {
  const line = { left: 700, right: 920 };
  const behind = (edge) => judge.tucked(line, (x) => x < edge);
  assert.deepEqual(behind(872), { side: 'right', over: 48 });
  assert.equal(judge.tucked(line, (x) => x > 760).side, 'left');
  assert.equal(behind(2000), null, 'nothing covers it');
  assert.equal(behind(0), null, 'a line wholly out of sight is a reveal waiting, or a closed drawer behind an open one');
  assert.equal(judge.tucked(line, (x) => x < 780 || x > 840), null, 'a cursor or a badge that floats over the middle');
});
