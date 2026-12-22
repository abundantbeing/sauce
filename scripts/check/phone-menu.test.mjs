import { test } from 'node:test';
import assert from 'node:assert/strict';
import { openRepo } from './repo.mjs';
import rule from './rules/phone-menu.mjs';

const TIDE = 'showcase/volume-1/sites/tide/';

function site(html, css = '') {
  const files = { 'showcase/demo/index.html': html, 'showcase/demo/site.css': css };
  const repo = { textFiles: Object.keys(files), exists: (file) => file in files, read: (file) => files[file] };
  return rule.run(repo).map((issue) => issue.message);
}

function altered(file, change) {
  const repo = openRepo();
  return rule.run({ ...repo, textFiles: [`${TIDE}index.html`], read: (path) => (path === file ? change(repo.read(path)) : repo.read(path)) }).map((issue) => issue.message);
}

const HIDES = '@media(max-width:760px){header nav{display:none}}';
const page = (rest) => `<html><head><link rel="stylesheet" href="site.css"></head><body><header><nav><a href="#work">Work</a><a href="#hire">Hire</a></nav>${rest}</header></body></html>`;
const sheet = '<dialog id="menu"><button>Close</button><a href="#work">Work</a><a href="#hire">Hire</a></dialog>';

test('every demo keeps its bar in reach on a phone', () => {
  assert.deepEqual(rule.run(openRepo()), []);
});

test('a bar that stays on phones needs no menu', () => {
  assert.deepEqual(site(page('')), []);
});

test('a bar hidden on phones with nothing in its place is caught, link by link', () => {
  assert.match(site(page(''), HIDES)[0], /loses #work, #hire on a phone/);
  assert.match(site(page('<a class="cta" href="#hire">Hire</a>'), HIDES)[0], /loses #work on a phone/);
});

test('a named button that opens a sheet with the same links passes', () => {
  assert.deepEqual(site(page(`<button aria-controls="menu" aria-expanded="false">Menu</button>${sheet}`), HIDES), []);
});

test('a button-like link beside the nav counts as part of the bar', () => {
  const cta = '<a class="cta" href="#plan">Get the plan</a><button aria-controls="menu" aria-expanded="false" aria-label="Menu"></button>';
  const css = `${HIDES}@media(max-width:540px){.cta{display:none}}`;
  assert.match(site(page(`${cta}${sheet}`), css)[0], /leaves out #plan/);
  assert.deepEqual(site(page(`${cta}${sheet.replace('</dialog>', '<a href="#plan">Get the plan</a></dialog>')}`), css), []);
});

test('a menu that leaves out a link, has no name, no state or no close is caught', () => {
  const short = sheet.replace('<a href="#hire">Hire</a>', '');
  assert.match(site(page(`<button aria-controls="menu" aria-expanded="false">Menu</button>${short}`), HIDES)[0], /leaves out #hire/);
  assert.match(site(page(`<button aria-controls="menu" aria-expanded="false"><svg></svg></button>${sheet}`), HIDES)[0], /no name/);
  assert.match(site(page(`<button aria-controls="menu">Menu</button>${sheet}`), HIDES)[0], /aria-expanded/);
  assert.match(site(page(`<button aria-controls="menu" aria-expanded="false">Menu</button>${sheet.replace('<button>Close</button>', '')}`), HIDES)[0], /no close button/);
});

test('a menu button that is itself hidden on phones does not count', () => {
  assert.match(site(page(`<button aria-controls="menu" aria-expanded="false">Menu</button>${sheet}`), `${HIDES}button{display:none}`)[0], /no button there opens a menu/);
});

test('a class the page puts on itself once its script runs counts as on', () => {
  const scripted = page(`<button aria-controls="menu" aria-expanded="false">Menu</button>${sheet}<script>document.documentElement.classList.add('ready')</script>`);
  assert.deepEqual(site(scripted, `${HIDES}header button{display:none}.ready header button{display:flex}`), []);
});

test('taking Tide\'s phone button away is caught in the real files', () => {
  assert.match(altered(`${TIDE}menu.css`, (css) => css.replace('header .open-menu{display:inline-flex}', ''))[0], /#details/);
});
