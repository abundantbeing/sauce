import { test } from 'node:test';
import assert from 'node:assert/strict';
import { all, matches, mediaHolds, nameOf, parsePage, rulesFor, shown, weight, winner } from './page-cascade.mjs';

const PHONE = { width: 390, height: 844, touch: true };
const DESKTOP = { width: 1440, height: 900, touch: false };
const one = (page, tag) => all(page, (node) => node.tag === tag)[0];

test('a page is read into nested nodes, with void and raw tags kept apart', () => {
  const page = parsePage('<!doctype html><html><head><meta charset="utf-8"><style>a > b{color:red}</style></head><body><p>One<br>two <b>three</b></p><img src="x.png" alt=""><nav><a href="#a">A</a></nav></body></html>');
  assert.equal(one(page, 'style').text, 'a > b{color:red}');
  assert.equal(one(page, 'nav').parent.tag, 'body');
  assert.equal(one(page, 'a').attributes.href, '#a');
  assert.equal(nameOf(one(page, 'p')), 'One two three');
});

test('markup inside noscript is not part of the page a script-on visitor gets', () => {
  assert.equal(all(parsePage('<body><noscript><a href="#x">x</a></noscript></body>'), (node) => node.tag === 'a').length, 0);
});

test('a media query is judged at the screen it is asked about', () => {
  assert.ok(mediaHolds('(max-width:760px),(pointer:coarse)', PHONE));
  assert.ok(!mediaHolds('(max-width:760px) and (orientation:landscape)', PHONE));
  assert.ok(mediaHolds('(min-width:50em)', DESKTOP));
  assert.ok(mediaHolds('(min-aspect-ratio:9/10)', DESKTOP));
  assert.ok(!mediaHolds('print', PHONE));
  assert.ok(!mediaHolds('(prefers-reduced-motion:reduce)', PHONE));
});

test('selectors match through descendants, children, siblings, places and lists', () => {
  const page = parsePage('<html class="js"><body><header id="top"><nav class="bar wide"><a href="#a">A</a><a href="#b">B</a></nav><button>Menu</button></header></body></html>');
  const [first, second] = all(page, (node) => node.tag === 'a');
  assert.ok(matches(second, 'header nav.bar > a:nth-child(2)'));
  assert.ok(matches(second, '.js a[href="#a"] + a'));
  assert.ok(matches(one(page, 'button'), 'nav ~ button'));
  assert.ok(matches(first, ':is(footer,header) a:not([href="#b"])'));
  assert.ok(!matches(first, 'a:hover'));
  assert.ok(!matches(first, 'footer a'));
});

test('the heavier selector wins, then the later one, and important beats both', () => {
  assert.deepEqual(weight('#top nav.bar a:first-child'), [1, 2, 2]);
  assert.deepEqual(weight(':where(#top) a'), [0, 0, 1]);
  const nav = one(parsePage('<header id="top"><nav class="bar"></nav></header>'), 'nav');
  const display = (css) => winner(nav, 'display', rulesFor(css, PHONE));
  assert.equal(display('.bar{display:flex}nav{display:none}'), 'flex');
  assert.equal(display('nav{display:flex}nav{display:none}'), 'none');
  assert.equal(display('nav{display:none!important}#top .bar{display:flex}'), 'none');
  assert.equal(display('@media(min-width:800px){nav{display:flex}}'), undefined);
});

test('a node is shown only when nothing above it is hidden', () => {
  const page = parsePage('<header><nav><a href="#a">A</a></nav></header><dialog><a href="#b">B</a></dialog><p hidden><a href="#c">C</a></p>');
  const [bar, sheet, tucked] = all(page, (node) => node.tag === 'a');
  const phone = rulesFor('@media(max-width:700px){header nav{display:none}}', PHONE);
  assert.ok(shown(bar, []));
  assert.ok(!shown(bar, phone));
  assert.ok(!shown(sheet, phone));
  assert.ok(!shown(tucked, phone));
});

test('a brace inside a quoted value does not end a rule early', () => {
  const rules = rulesFor('a::after{content:"}"}nav{display:none}', PHONE);
  assert.equal(rules.length, 2);
  assert.equal(rules[1].body, 'display:none');
});
