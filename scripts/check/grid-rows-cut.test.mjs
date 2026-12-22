import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cutGrids } from './rules/grid-rows-cut.mjs';

const CUT = '.band { display: grid; grid-template-columns: 1fr 46vw; height: 20rem; overflow: hidden; }';

test('a grid of a set height that hides its overflow and never sizes its rows is caught', () => {
  assert.deepEqual(cutGrids(CUT).map((c) => c.selector), ['.band']);
  assert.equal(cutGrids(`p { color: red }\n${CUT}`)[0].at, 17);
});

test('one that sizes its rows, grows with its words or lets them show is left alone', () => {
  for (const fine of [
    CUT.replace('height', 'grid-template-rows: minmax(0, 1fr); height'),
    CUT.replace('grid-template-columns: 1fr 46vw', 'grid-template: minmax(0, 1fr) / 1fr 46vw'),
    CUT.replace('height: 20rem', 'min-height: 20rem'),
    CUT.replace('height: 20rem', 'height: auto'),
    CUT.replace('overflow: hidden', ''),
  ]) assert.deepEqual(cutGrids(fine), [], fine);
});
