import { test } from 'node:test';
import assert from 'node:assert/strict';

const WIDE = 1280, TALL = 900;

function piece(tagName, [left, top, right, bottom], css = {}, kids = []) {
  const el = {
    tagName, css, nodeType: 1, id: '', className: '', classList: [], dataset: {},
    getBoundingClientRect: () => ({ left, top, right, bottom, width: right - left, height: bottom - top }),
    contains(other) { for (let n = other; n; n = n.parentElement) if (n === el) return true; return false; },
    closest: () => null,
  };
  for (const kid of kids) kid.parentElement = el;
  return el;
}

function desk(panelLeft, position = 'relative') {
  const clock = piece('P', [700, 20, 920, 44]);
  const panel = piece('ASIDE', [panelLeft, 0, WIDE, TALL], { backgroundColor: 'rgb(255, 247, 242)', position });
  const body = piece('BODY', [0, 0, WIDE, TALL], { backgroundColor: 'rgb(255, 185, 198)' }, [clock, panel]);
  const html = Object.assign(piece('HTML', [0, 0, WIDE, TALL], {}, [body]), { clientWidth: WIDE, clientHeight: TALL, scrollWidth: WIDE, scrollHeight: TALL });
  const words = { data: 'Tuesday 22 December, 12:04', parentElement: clock };
  const plain = { position: 'static', display: 'block', visibility: 'visible', opacity: '1', overflowX: 'visible', pointerEvents: 'auto', backgroundImage: 'none', backgroundColor: 'rgba(0, 0, 0, 0)' };
  Object.assign(globalThis, {
    NodeFilter: { SHOW_TEXT: 4, SHOW_ELEMENT: 1 }, scrollX: 0, scrollY: 0, innerWidth: WIDE, innerHeight: TALL, devicePixelRatio: 1,
    location: { href: 'http://127.0.0.1/' }, matchMedia: () => ({ matches: false }), getComputedStyle: (el) => ({ ...plain, ...el.css }),
    document: {
      documentElement: html, body, images: [], fonts: { ready: Promise.resolve(), size: 0, forEach() {}, [Symbol.iterator]: () => [][Symbol.iterator]() },
      querySelector: () => null, querySelectorAll: () => [],
      createTreeWalker: () => { const left = [words]; return { nextNode: () => left.shift() ?? null }; },
      createRange: () => { let held; return { selectNodeContents(node) { held = node; }, getClientRects: () => [held.parentElement.getBoundingClientRect()] }; },
      elementFromPoint: (x, y) => (x >= panelLeft ? panel : x >= 700 && x <= 920 && y >= 20 && y <= 44 ? clock : body),
    },
  });
}

async function told(...page) {
  desk(...page);
  await import('./audit.js');
  const { fails } = await globalThis.sauceAudit({ only: ['half-hidden'] });
  return fails.filter(({ rule }) => rule === 'half-hidden').map(({ msg }) => msg);
}

test('a clock that ends under the panel beside it is told, with the panel, the side and the width that is gone', async () => {
  const [message, ...more] = await told(872);
  assert.match(message, /"Tuesday 22 December, 12:04" runs under html > body > aside: its right end is covered by about 48px/);
  assert.deepEqual(more, []);
});

test('a panel that starts where the clock ends hides nothing, and a fixed bar is something a page scrolls under', async () => {
  assert.deepEqual(await told(940), []);
  assert.deepEqual(await told(872, 'fixed'), []);
});
