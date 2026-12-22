import { test } from 'node:test';
import assert from 'node:assert/strict';
import zlib from 'node:zlib';
import { decode } from './png.mjs';

const chunk = (type, body) => {
  const out = Buffer.alloc(12 + body.length);
  out.writeUInt32BE(body.length, 0);
  out.write(type, 4, 'latin1');
  body.copy(out, 8);
  return out;
};

const head = (width, height, colour, { depth = 8, interlace = 0 } = {}) => {
  const body = Buffer.alloc(13);
  body.writeUInt32BE(width, 0);
  body.writeUInt32BE(height, 4);
  body.set([depth, colour, 0, 0, interlace], 8);
  return chunk('IHDR', body);
};

const png = (parts) => Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), ...parts, chunk('IEND', Buffer.alloc(0))]);
const packed = (rows) => zlib.deflateSync(Buffer.concat(rows.map((row) => Buffer.from(row))));

test('every row filter a browser may write is undone', () => {
  const file = png([head(2, 5, 2), chunk('IDAT', packed([
    [0, 10, 20, 30, 40, 50, 60],
    [1, 10, 20, 30, 30, 30, 30],
    [2, 1, 1, 1, 1, 1, 1],
    [3, 5, 10, 15, 14, 9, 4],
    [4, 1, 2, 3, 4, 5, 6],
  ]))]);
  const { width, height, data } = decode(file);
  assert.deepEqual([width, height], [2, 5]);
  assert.deepEqual([...data.slice(0, 6)], [10, 20, 30, 40, 50, 60]);
  assert.deepEqual([...data.slice(6, 12)], [10, 20, 30, 40, 50, 60]);
  assert.deepEqual([...data.slice(12, 18)], [11, 21, 31, 41, 51, 61]);
  assert.deepEqual([...data.slice(18, 24)], [10, 20, 30, 39, 44, 49]);
  assert.deepEqual([...data.slice(24, 30)], [11, 22, 33, 43, 49, 55]);
});

test('alpha is dropped, greys and palettes become colours, and split data is joined', () => {
  const body = packed([[0, 1, 2, 3, 255, 4, 5, 6, 0]]);
  assert.deepEqual([...decode(png([head(2, 1, 6), chunk('IDAT', body.subarray(0, 5)), chunk('IDAT', body.subarray(5))])).data], [1, 2, 3, 4, 5, 6]);
  assert.deepEqual([...decode(png([head(2, 1, 0), chunk('IDAT', packed([[0, 7, 9]]))])).data], [7, 7, 7, 9, 9, 9]);
  assert.deepEqual([...decode(png([head(2, 1, 3), chunk('PLTE', Buffer.from([9, 8, 7, 6, 5, 4])), chunk('IDAT', packed([[0, 1, 0]]))])).data], [6, 5, 4, 9, 8, 7]);
});

test('a file it cannot read says so instead of guessing', () => {
  assert.throws(() => decode(Buffer.from('GIF89a, not this')), /not a PNG/);
  assert.throws(() => decode(png([head(2, 1, 2, { depth: 16 }), chunk('IDAT', packed([[0]]))])), /depth 16/);
  assert.throws(() => decode(png([head(2, 1, 2, { interlace: 1 }), chunk('IDAT', packed([[0]]))])), /interlacing/);
});
