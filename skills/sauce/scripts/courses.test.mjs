import { test } from 'node:test';
import assert from 'node:assert/strict';
import { courses, CLAIMS } from './courses.mjs';
import { rng } from './deal.mjs';

const serve = (claims, seed, past) => courses({ claims, next: rng(seed), past });

test('every claim can be plated at least four ways, in at least two widths', () => {
  for (const claim of CLAIMS) {
    assert.ok(claim.plates.length >= 4, claim.id);
    assert.ok(new Set(claim.plates.map((p) => p.width)).size >= 2, claim.id);
  }
});

test('neighbours almost never share a width, and a claim made twice is plated two ways', () => {
  let same = 0, pairs = 0;
  for (let i = 0; i < 60; i++) {
    const { courses: out } = serve(['place', 'list', 'price', 'person', 'list', 'question'], `c${i}`);
    out.slice(1).forEach((c, j) => { pairs += 1; if (c.width === out[j].width) same += 1; });
    assert.notEqual(out[1].plate, out[4].plate);
  }
  assert.ok(same / pairs < 0.06, `${same} of ${pairs} neighbours share a width`);
});

test('one leap of scale, in the middle of the page and never first', () => {
  for (let i = 0; i < 40; i++) {
    const { leap, courses: out } = serve(['picture', 'compare', 'try', 'figure', 'steps'], `l${i}`);
    assert.ok(leap.before >= 1 && leap.before < out.length);
  }
});

test('what the last builds served is mostly left alone', () => {
  const past = ['list/stack', 'price/receipt'];
  let again = 0;
  for (let i = 0; i < 60; i++) again += serve(['list', 'price'], `p${i}`, past).courses.filter((c) => past.includes(`${c.claim}/${c.plate}`)).length;
  assert.ok(again < 18, `${again} of 120`);
});

test('a claim nothing proves is sent back with what can', () => {
  assert.throws(() => serve(['list', 'vibes'], 'x'), /vibes.*picture/s);
  assert.throws(() => serve(['list'], 'x'), /in order/);
});

test('with no pictures to be had, no course needs a photograph while another proves the claim', () => {
  const photo = new Set(CLAIMS.flatMap((c) => c.plates.filter((p) => p.photo).map((p) => `${c.id}/${p.id}`)));
  for (let i = 0; i < 30; i++) {
    const { courses: served } = courses({ claims: ['place', 'person', 'list'], next: rng(`bare-${i}`), noArt: true });
    for (const c of served) assert.ok(!photo.has(`${c.claim}/${c.plate}`), `${c.claim}/${c.plate}`);
  }
});
