import { test } from 'node:test';
import assert from 'node:assert/strict';
import { autoContrast } from './nav.js';

const COLOURS = { 'rgb(244, 240, 230)': [244, 240, 230, 255], 'rgb(13, 23, 78)': [13, 23, 78, 255], 'rgb(255, 255, 255)': [255, 255, 255, 255] };

function page(stack) {
  let fill = [0, 0, 0, 0];
  const ctx = { clearRect() {}, fillRect() {}, set fillStyle(c) { fill = COLOURS[c] || [0, 0, 0, 0]; }, getImageData: () => ({ data: fill }) };
  globalThis.document = { createElement: () => ({ getContext: () => ctx }), elementsFromPoint: () => stack, body: { background: 'rgb(255, 255, 255)' } };
  globalThis.getComputedStyle = (node) => ({ backgroundColor: node.background || 'transparent' });
  globalThis.innerWidth = 1280;
  globalThis.innerHeight = 800;
  globalThis.addEventListener = () => {};
  globalThis.removeEventListener = () => {};
  globalThis.requestAnimationFrame = () => 1;
  globalThis.cancelAnimationFrame = () => {};
}

const node = (tagName, { background, ground, parentGround } = {}) => ({
  tagName, background, dataset: ground ? { ground } : {},
  closest: (sel) => (sel === '[data-ground]' && parentGround ? { dataset: { ground: parentGround } } : null),
});

const header = () => ({ dataset: {}, contains: () => false, getBoundingClientRect: () => ({ left: 0, top: 0, width: 1280, height: 60 }) });

test('a dark picture on a light-backed canvas reads as the ground it sits in, not its own background', () => {
  page([node('CANVAS', { background: 'rgb(244, 240, 230)', parentGround: 'dark' })]);
  const el = header();
  autoContrast(el);
  assert.equal(el.dataset.on, 'dark');
});

test('a plain box still reads by its own background', () => {
  page([node('DIV', { background: 'rgb(13, 23, 78)' })]);
  const el = header();
  autoContrast(el);
  assert.equal(el.dataset.on, 'dark');
  page([node('DIV', { background: 'rgb(244, 240, 230)' })]);
  const light = header();
  autoContrast(light);
  assert.equal(light.dataset.on, 'light');
});

test('a small dark print passing under the header does not flip its ink', () => {
  const print = { ...node('DIV', { ground: 'dark' }), getBoundingClientRect: () => ({ width: 300 }) };
  const section = { ...node('SECTION', { background: 'rgb(244, 240, 230)' }), getBoundingClientRect: () => ({ width: 1280 }) };
  page([print, section]);
  const el = header();
  autoContrast(el);
  assert.equal(el.dataset.on, 'light');
});

test('a header straddling two sections keeps its ink until it is fully across', () => {
  const light = node('SECTION', { background: 'rgb(244, 240, 230)' });
  const dark = node('SECTION', { background: 'rgb(13, 23, 78)' });
  page([light]);
  const el = header();
  const watch = autoContrast(el);
  assert.equal(el.dataset.on, 'light');
  document.elementsFromPoint = (x, y) => [y < 30 ? light : dark];
  watch.update();
  assert.equal(el.dataset.on, 'light');
  document.elementsFromPoint = () => [dark];
  watch.update();
  assert.equal(el.dataset.on, 'dark');
});

test('a wide paper print inside a dark section reads as the section, not as paper', () => {
  page([node('DIV', { background: 'rgb(244, 240, 230)', parentGround: 'dark' })]);
  const el = header();
  autoContrast(el);
  assert.equal(el.dataset.on, 'dark');
});

test('the ink is read again once the page has loaded and its fonts are in', async () => {
  const light = node('SECTION', { background: 'rgb(244, 240, 230)' });
  const dark = node('SECTION', { background: 'rgb(13, 23, 78)' });
  page([light]);
  let fontsIn;
  const on = {};
  document.fonts = { ready: new Promise((r) => { fontsIn = r; }) };
  globalThis.addEventListener = (type, fn) => { on[type] = fn; };
  const frames = [];
  globalThis.requestAnimationFrame = (fn) => { frames.push(fn); return 1; };
  const frame = async () => { await new Promise((r) => setImmediate(r)); frames.splice(0).forEach((fn) => fn(0)); };
  const el = header();
  autoContrast(el);
  assert.equal(el.dataset.on, 'light');
  document.elementsFromPoint = () => [dark];
  fontsIn();
  await frame();
  assert.equal(el.dataset.on, 'dark');
  document.elementsFromPoint = () => [light];
  on.load();
  await frame();
  assert.equal(el.dataset.on, 'light');
});

function attrs() {
  const set = new Set();
  return { set, toggleAttribute: (k, on) => { if (on) set.add(k); else set.delete(k); }, setAttribute: (k) => set.add(k), removeAttribute: (k) => set.delete(k), hasAttribute: (k) => set.has(k) };
}

test('the root carries the header\'s hidden state and height, so sticky bars can follow it up', async () => {
  const { initNav } = await import('./nav.js');
  const html = { ...attrs(), scrollHeight: 9000, style: { props: {}, setProperty(k, v) { this.props[k] = v; } } };
  const handlers = [];
  const scroll = () => handlers.forEach(([k, f]) => k === 'scroll' && f());
  const root = { ...attrs(), offsetHeight: 64, contains: () => false, querySelector: () => null, addEventListener: () => {} };
  globalThis.document = { documentElement: html, querySelector: () => null, querySelectorAll: () => [], activeElement: null, getElementById: () => null };
  globalThis.location = { pathname: '/', href: 'https://example.com/' };
  globalThis.innerHeight = 800;
  globalThis.scrollY = 0;
  globalThis.addEventListener = (k, f) => handlers.push([k, f]);
  globalThis.matchMedia = () => ({ matches: false, addEventListener() {} });
  globalThis.IntersectionObserver = class { observe() {} disconnect() {} };
  globalThis.ResizeObserver = class { observe() {} };
  initNav({ root, spy: false });
  assert.equal(html.style.props['--nav-h'], '64px');
  globalThis.scrollY = 2000;
  scroll();
  assert.ok(root.hasAttribute('data-hidden'));
  assert.ok(html.hasAttribute('data-nav-hidden'));
  globalThis.scrollY = 1500;
  scroll();
  assert.ok(!root.hasAttribute('data-hidden'));
  assert.ok(!html.hasAttribute('data-nav-hidden'));
});
