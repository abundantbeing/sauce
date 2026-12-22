import { test } from 'node:test';
import assert from 'node:assert/strict';
import { openRepo } from './repo.mjs';
import rule, { addressOf, headTags, pictureSize } from './rules/share-absolute.mjs';

const TIDE = 'showcase/volume-1/sites/tide/index.html';

function altered(file, change) {
  const repo = openRepo();
  return { ...repo, read: (path) => (path === file ? change(repo.read(path)) : repo.read(path)) };
}

const messages = (change) => rule.run(altered(TIDE, change)).map((issue) => issue.message).join('\n');

test('every page of the gallery shares a picture that exists', () => {
  assert.deepEqual(rule.run(openRepo()), []);
});

test('a relative share picture is caught', () => {
  assert.match(messages((page) => page.replace(/(og:image" content=")[^"]+/, '$1brand/og.png')), /og:image is "brand\/og\.png"/);
});

test('a share picture that is not in the repo is caught', () => {
  assert.match(messages((page) => page.replaceAll('brand/og.png', 'brand/gone.png')), /not there: .*brand\/gone\.png/);
});

test('a share picture in a format some apps refuse is caught', () => {
  assert.match(messages((page) => page.replaceAll('brand/og.png', 'art/cove.webp')), /not a JPG or PNG/);
});

test('a stated size the file does not have is caught', () => {
  assert.match(messages((page) => page.replace('og:image:height" content="630"', 'og:image:height" content="600"')), /the file is 1200 by 630/);
});

test('a page that gives another address as its own is caught', () => {
  assert.match(messages((page) => page.replace(/(rel="canonical" href=")[^"]+/, '$1https://tide.example.com/')), /canonical is https:\/\/tide\.example\.com\//);
});

test('a picture with no words is caught', () => {
  assert.match(messages((page) => page.replace(/<meta property="og:image:alt"[^>]*>/, '')), /has no og:image:alt/);
});

test('an index page lives at its folder and any other page at its file', () => {
  assert.equal(addressOf('showcase/skarv/index.html'), 'https://abundantbeing.github.io/sauce/showcase/skarv/');
  assert.equal(addressOf('showcase/nachtronde/rules.html'), 'https://abundantbeing.github.io/sauce/showcase/nachtronde/rules.html');
});

test('tags are read whatever the order of their attributes, and a file with no picture header has no size', () => {
  assert.equal(headTags('<meta content="a" property="og:url">').get('og:url'), 'a');
  assert.equal(pictureSize(Buffer.from('RIFF0000WEBPVP8 000000000000000000')), null);
});
