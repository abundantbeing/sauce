import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileFor, symbol, sprite, namesIn, SETS, rank, untar, choice } from './icons.mjs';

test('each look maps to its file in its pinned set', () => {
  assert.equal(fileFor('phosphor', 'regular', 'phone'), 'assets/regular/phone.svg');
  assert.equal(fileFor('phosphor', 'duotone', 'phone'), 'assets/duotone/phone-duotone.svg');
  assert.equal(fileFor('tabler', 'outline', 'phone'), 'icons/outline/phone.svg');
  assert.equal(fileFor('iconoir', 'regular', 'phone'), 'icons/regular/phone.svg');
  assert.equal(fileFor('pixel', 'pixel', 'phone'), 'svg/phone.svg');
  assert.throws(() => fileFor('tabler', 'duotone', 'phone'), /unknown look/);
  for (const def of Object.values(SETS)) assert.match(def.version, /^\d+\.\d+\.\d+$/, `${def.pkg} is pinned to a version`);
});

test('the site\'s words lead the pick and a style only leans', () => {
  assert.deepEqual(rank({ vibe: 'a retro arcade bar' })[0], { set: 'pixel', look: 'pixel', score: 4 });
  assert.equal(rank({ style: 'datasheet' })[0].set, 'tabler');
  const warm = rank({ vibe: 'warm and friendly, for families', style: 'datasheet' })[0];
  assert.deepEqual([warm.set, warm.look], ['phosphor', 'duotone']);
  assert.equal(rank({}).length, Object.values(SETS).reduce((n, d) => n + Object.keys(d.looks).length, 0));
});

test('a set\'s package is read without any tool but node', () => {
  const block = (name, body) => {
    const head = Buffer.alloc(512);
    head.write(name, 0);
    head.write(body.length.toString(8).padStart(11, '0'), 124);
    head.write('0', 156);
    return Buffer.concat([head, Buffer.from(body), Buffer.alloc((512 - (body.length % 512)) % 512)]);
  };
  const tar = Buffer.concat([block('package/svg/phone.svg', '<svg/>'), block('package/LICENSE', 'MIT'), Buffer.alloc(1024)]);
  const files = untar(zlib.gunzipSync(zlib.gzipSync(tar)));
  assert.equal(files.get('svg/phone.svg').toString(), '<svg/>');
  assert.equal(files.size, 2);
});

test('a site keeps one set and one look unless it asks to redraw them all', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'icons-'));
  const record = path.join(dir, 'icons.json');
  assert.equal(choice(record, 'tabler', 'outline', false), null);
  fs.writeFileSync(record, JSON.stringify({ set: 'tabler', look: 'outline', icons: ['phone'] }));
  assert.equal(choice(record, 'tabler', 'outline', false).set, 'tabler');
  assert.throws(() => choice(record, 'phosphor', 'bold', false), /one set and one look per site/);
  assert.equal(choice(record, 'phosphor', 'bold', true).look, 'outline');
});

test('an icon becomes a symbol that keeps its view box and inner shapes', () => {
  const out = symbol('phone', '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 256 256" fill="currentColor"><path d="M1 1"/><path d="M2 2" opacity="0.2"/></svg>');
  assert.equal(out, '<symbol id="i-phone" viewBox="0 0 256 256" fill="currentColor"><path d="M1 1"/><path d="M2 2" opacity="0.2"/></symbol>');
  assert.match(sprite([out]), /^<svg xmlns="http:\/\/www\.w3\.org\/2000\/svg" style="display:none">\n<symbol id="i-phone"/);
});

test('a line icon keeps its own stroke, width, caps and joins, and loses the set\'s empty frame path', () => {
  const tabler = `<svg
  xmlns="http://www.w3.org/2000/svg"
  width="24"
  height="24"
  viewBox="0 0 24 24"
  fill="none"
  stroke="currentColor"
  stroke-width="2"
  stroke-linecap="round"
  stroke-linejoin="round"
>
  <path stroke="none" d="M0 0h24v24H0z" fill="none" />
  <path d="M5 4h4l2 5" />
</svg>`;
  assert.equal(symbol('phone', tabler), '<symbol id="i-phone" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 4h4l2 5" /></symbol>');
});

test('scan finds every icon a page names, once each', () => {
  assert.deepEqual(namesIn('<i data-icon="wrench"></i><svg data-icon=\'flame\'></svg><b data-icon="wrench"></b>'), ['wrench', 'flame']);
});
