import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { deal, roll, check, readHistory, remember, reset, nearRepeat, styles, sameHueFamily } from './deal.mjs';

function sandbox() {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'sauce-deal-'));
  return { home: path.join(root, 'home'), project: path.join(root, 'project') };
}

test('the same seed and the same history give the same hand', () => {
  const a = deal({ ...sandbox(), seed: 'same', dry: true });
  const b = deal({ ...sandbox(), seed: 'same', dry: true });
  assert.deepEqual([a.style, a.ground, a.mood, a.hero, a.plating, a.nav, a.tempo, a.bite, a.aftertaste, a.lenses], [b.style, b.ground, b.mood, b.hero, b.plating, b.nav, b.tempo, b.bite, b.aftertaste, b.lenses]);
});

test('a style that lists its moods is only ever dealt one of them', () => {
  const fits = JSON.parse(fs.readFileSync(path.join(path.dirname(fileURLToPath(import.meta.url)), '../../sauce-styles/styles/field-ready/kit.json'), 'utf8')).moods;
  assert.ok(fits.length && !fits.includes('bloom') && !fits.includes('candy'));
  for (let i = 0; i < 40; i++) {
    const h = deal({ ...sandbox(), seed: `fit-${i}`, dry: true, set: { style: 'field-ready', ground: 'paper' } });
    assert.ok(fits.includes(h.mood), `field-ready was dealt ${h.mood}`);
  }
});

test('every dealt style exists and every part is filled', () => {
  const ids = styles().map((s) => s.id);
  for (let i = 0; i < 30; i++) {
    const h = deal({ ...sandbox(), seed: `fill-${i}`, dry: true });
    assert.ok(ids.includes(h.style));
    for (const k of ['ground', 'hero', 'nav', 'tempo', 'voice']) assert.ok(h[k], `${k} is empty`);
    assert.equal(h.lenses.length, 3);
    assert.equal(new Set(h.lenses).size, 3);
  }
});

test('a deal is recorded in both histories and steers the next one away', () => {
  const box = sandbox();
  const seen = [];
  for (let i = 0; i < 6; i++) seen.push(deal({ ...box, seed: `run-${i}` }).style);
  assert.equal(readHistory(box).length, 6);
  assert.ok(fs.existsSync(path.join(box.home, 'history.json')));
  assert.ok(fs.existsSync(path.join(box.project, '.sauce', 'history.json')));
  assert.ok(new Set(seen.slice(-3)).size === 3, `the last three builds repeat a style: ${seen.join(', ')}`);
});

test('history can be switched off and reset', () => {
  const box = sandbox();
  deal({ ...box, seed: 'off', noHistory: true });
  assert.equal(readHistory(box).length, 0);
  process.env.SAUCE_HISTORY = 'off';
  deal({ ...box, seed: 'env-off' });
  delete process.env.SAUCE_HISTORY;
  assert.equal(readHistory(box).length, 0);
  deal({ ...box, seed: 'on' });
  assert.equal(readHistory(box).length, 1);
  assert.equal(reset(box).length, 2);
  assert.equal(readHistory(box).length, 0);
});

test('the same brief five times gives at least four styles and three grounds', () => {
  const briefs = ['an invoicing app for freelance designers', 'a 30-seat bistro in a former tram depot', 'a drain contractor covering three counties', 'a furniture designer in Lisbon', 'a jazz club below a street in Porto', ''];
  for (const brief of briefs) for (let run = 0; run < 8; run++) {
    const box = sandbox();
    const hands = Array.from({ length: 5 }, (_, i) => deal({ ...box, seed: `variety-${run}-${i}`, brief }));
    assert.ok(new Set(hands.map((h) => h.style)).size >= 4, `"${brief}" dealt ${hands.map((h) => h.style).join(', ')}`);
    assert.ok(new Set(hands.map((h) => h.ground)).size >= 3, `"${brief}" dealt grounds ${hands.map((h) => h.ground).join(', ')}`);
  }
});

test('a dry deal writes nothing', () => {
  const box = sandbox();
  deal({ ...box, seed: 'dry', dry: true });
  assert.equal(fs.existsSync(box.home), false);
  assert.equal(fs.existsSync(path.join(box.project, '.sauce')), false);
});

test('without image generation no hero needs art', () => {
  for (let i = 0; i < 40; i++) {
    const h = deal({ ...sandbox(), seed: `noart-${i}`, dry: true, noArt: true });
    assert.equal(h.detail.hero.art, false, `${h.hero} needs art`);
  }
});

test('the brief steers the style to one that fits', () => {
  let menu = 0;
  for (let i = 0; i < 20; i++) if (deal({ ...sandbox(), seed: `fit-${i}`, dry: true, brief: 'a bakery and cafe' }).style === 'menu-card') menu++;
  assert.ok(menu >= 8, `menu-card dealt ${menu} of 20 times for a bakery`);
});

test('a brief word every style shares does not outweigh the words that fit', () => {
  let floodlit = 0;
  const brief = 'A night criterium cycling race series on closed city streets, with rider entries and spectator passes';
  for (let i = 0; i < 20; i++) if (deal({ ...sandbox(), seed: `race-${i}`, dry: true, brief }).style === 'floodlit') floodlit++;
  assert.ok(floodlit >= 12, `floodlit dealt ${floodlit} of 20 times for a night race series`);
});

test('a plumber is never dealt a festival poster, and a hospice never a joke', () => {
  for (let i = 0; i < 60; i++) {
    const plumber = deal({ ...sandbox(), seed: `plumb-${i}`, dry: true, brief: 'an emergency plumber in Leeds' });
    assert.ok(!['flyer-wall', 'window-seat', 'gallery', 'darkroom', 'almanac'].includes(plumber.style), plumber.style);
    const hospice = deal({ ...sandbox(), seed: `calm-${i}`, dry: true, brief: "a children's hospice" });
    assert.notEqual(hospice.voice, 'dry');
    assert.notEqual(hospice.tempo, 'sprung');
    assert.ok(!['stamp'].includes(hospice.aftertaste) && hospice.bite !== 'refusal');
  }
});

test('ten builds in a row never share a layout, whatever they are for', () => {
  const briefs = ['a bakery', 'a law firm', 'an API for sending email', 'a jazz club', 'a ferry line', 'a hot sauce brand', 'a clinic', 'an architect', 'a marathon', 'a museum'];
  for (let run = 0; run < 6; run++) for (const plan of [briefs, briefs.map(() => briefs[run])]) {
    const box = sandbox();
    const fronts = plan.map((brief, i) => deal({ ...box, seed: `front-${run}-${i}`, brief })).map((h) => `${h.hero}/${h.plating}`);
    assert.equal(new Set(fronts).size, fronts.length, fronts.join(', '));
  }
});

test('words left and subject right is one plating of many', () => {
  let beside = 0;
  for (let i = 0; i < 200; i++) if (deal({ ...sandbox(), seed: `side-${i}`, dry: true }).plating === 'side-by-side') beside++;
  assert.ok(beside < 24, `${beside} of 200`);
});

test('a site gets a layout, an opening move and an ending; a screen gets a station instead', () => {
  const site = deal({ ...sandbox(), seed: 'front', dry: true, brief: 'a bakery' });
  for (const k of ['hero', 'plating', 'bite', 'aftertaste']) assert.ok(site[k], k);
  assert.equal(site.station, null);
  assert.ok(site.detail.then && site.detail.start);
  assert.ok(site.detail.plating.heroes.includes(site.hero));
  const screen = deal({ ...sandbox(), seed: 'back', dry: true, kind: 'dashboard', brief: 'a dashboard for a bakery' });
  assert.ok(screen.station && screen.detail.beside.id !== screen.station);
  for (const k of ['hero', 'plating', 'bite', 'aftertaste']) assert.equal(screen[k], null);
});

test('dashboards in a row open at different stations', () => {
  const box = sandbox();
  const seen = Array.from({ length: 6 }, (_, i) => deal({ ...box, seed: `station-${i}`, kind: 'dashboard', brief: 'a dashboard for a restaurant' }).station);
  assert.ok(new Set(seen).size >= 4, seen.join(', '));
});

test('one word that names the trade is enough to lead the deal', () => {
  let fits = 0;
  const brief = 'A Lisbon coffee roaster selling single-origin beans in printed tins, with a tasting bar';
  for (let i = 0; i < 20; i++) if (['seamless', 'menu-card'].includes(deal({ ...sandbox(), seed: `coffee-${i}`, dry: true, brief }).style)) fits++;
  assert.ok(fits >= 10, `a style made for coffee or printed menus dealt ${fits} of 20 times`);
});

test('a set part is kept and the rest is dealt', () => {
  const h = deal({ ...sandbox(), seed: 'set', dry: true, set: { style: 'ledger', ground: 'dark' } });
  assert.equal(h.style, 'ledger');
  assert.equal(h.ground, 'dark');
});

test('a near repeat of a recent build is caught', () => {
  const set = { style: 'ledger', ground: 'light', mood: 'steel', hero: 'type', nav: 'top-bar', tempo: 'brisk' };
  const past = { at: '2026-01-01', ...set };
  assert.ok(nearRepeat({ ...past }, [past]));
  assert.equal(nearRepeat({ ...past, style: 'gallery', ground: 'dark', hero: 'plan', mood: 'clay' }, [past]), null);
  const box = sandbox();
  deal({ ...box, project: `${box.project}-other`, seed: 'first', set });
  deal({ ...box, seed: 'second', set });
  assert.equal(check(box).ok, false);
});

test('a hand dealt again for the same project is not a repeat of the hand it replaced', () => {
  const past = { style: 'ledger', ground: 'light', mood: 'steel', hero: 'type', nav: 'top-bar', tempo: 'brisk' };
  const box = sandbox();
  deal({ ...box, seed: 'first', set: past });
  deal({ ...box, seed: 'again', set: past });
  assert.equal(check(box).ok, true);
});

test('taste moves the odds and a dislike undoes a like', () => {
  const box = sandbox();
  remember('like', ['gallery'], box);
  remember('like', ['gallery'], box);
  remember('dislike', ['gallery'], box);
  const t = JSON.parse(fs.readFileSync(path.join(box.home, 'taste.json'), 'utf8'));
  assert.equal(t.likes.gallery, 1);
  assert.equal(t.dislikes.gallery, 1);
});

test('an app is never dealt a voice made only for sites', () => {
  for (let i = 0; i < 30; i++) assert.ok(['plain', 'spec', 'dry'].includes(deal({ ...sandbox(), seed: `app-${i}`, dry: true, kind: 'app' }).voice));
});

test('a roll picks one of n, the same for the same seed', () => {
  const a = roll(3, 'r');
  assert.ok(a.pick >= 1 && a.pick <= 3);
  assert.equal(roll(3, 'r').pick, a.pick);
});

test('a roll never picks a struck candidate', () => {
  for (let i = 0; i < 40; i++) assert.notEqual(roll(3, `strike-${i}`, [2]).pick, 2);
  assert.equal(roll(3, 'last', [1, 3]).pick, 2);
  assert.equal(roll(2, 'none', [1, 2]).pick, null);
});

test('every site nav that keeps a bar keeps something live in it, as the hero rules ask', () => {
  const pools = JSON.parse(fs.readFileSync(path.join(path.dirname(fileURLToPath(import.meta.url)), 'pools.json'), 'utf8'));
  for (const nav of pools.navs.site.filter((n) => /\bbar\b/.test(n.says))) assert.match(nav.says, /\blive\b/, `${nav.id}: ${nav.says}`);
});

test('two builds in a row never share a hue family, so two purple sites cannot follow each other', () => {
  const box = sandbox();
  let last = null;
  for (let i = 0; i < 40; i++) {
    const hand = deal({ ...box, seed: `hue-${i}`, set: { ground: 'dark' } });
    if (last) assert.equal(sameHueFamily(hand.mood, last), false, `${last} then ${hand.mood}`);
    last = hand.mood;
  }
  assert.equal(sameHueFamily('night', 'bloom'), true);
  assert.equal(sameHueFamily('night', 'clay'), false);
});

test('the colourways cover the wheel, so no hue family is left out', () => {
  const moods = JSON.parse(fs.readFileSync(new URL('../../sauce-styles/scripts/moods.json', import.meta.url), 'utf8')).moods;
  const covered = new Array(360).fill(false);
  for (const { hues: [lo, hi] } of Object.values(moods)) for (let h = lo; h <= hi; h++) covered[h % 360] = true;
  let gap = 0;
  let worst = 0;
  for (let h = 0; h < 720; h++) { gap = covered[h % 360] ? 0 : gap + 1; worst = Math.max(worst, gap); }
  assert.ok(worst <= 12, `a ${worst} degree stretch of the wheel has no mood`);
});

test('a brief for a dashboard deals a station without being told, and --kind still wins', () => {
  const read = deal({ brief: 'a dashboard for a ferry harbour master', seed: 'k', dry: true, noHistory: true });
  assert.equal(read.kind, 'dashboard');
  assert.ok(read.station && !read.hero);
  assert.equal(read.trade, 'travel');
  const told = deal({ brief: 'a dashboard for a ferry harbour master', kind: 'site', seed: 'k', dry: true, noHistory: true });
  assert.ok(told.hero && !told.station);
});

test('changing one part keeps the rest of the hand', () => {
  const box = { ...sandbox(), brief: 'an emergency plumber in Leeds' };
  const first = deal({ ...box, seed: 'keep' });
  const mood = first.mood === 'ocean' ? 'brick' : 'ocean';
  const next = deal({ ...box, set: { mood } });
  assert.equal(next.mood, mood);
  for (const key of ['seed', 'trade', 'style', 'ground', 'hero', 'plating', 'nav', 'tempo', 'voice', 'bite', 'aftertaste']) assert.equal(next[key], first[key], key);
  assert.deepEqual([next.detail.then, next.detail.start, next.lenses, next.parts], [first.detail.then, first.detail.start, first.lenses, first.parts]);
  assert.equal(readHistory(box).length, 1);
  const bare = deal({ ...box, brief: undefined, set: { tempo: first.tempo === 'patient' ? 'brisk' : 'patient' } });
  assert.deepEqual([bare.mood, bare.style, bare.trade], [mood, first.style, first.trade]);
});

test('a part that no longer fits gives way, and nothing else moves', () => {
  const { platings } = JSON.parse(fs.readFileSync(new URL('./pools.json', import.meta.url), 'utf8'));
  for (let i = 0; i < 12; i++) {
    const box = { ...sandbox(), brief: 'a ceramics studio' };
    const first = deal({ ...box, seed: `clash-${i}` });
    const next = deal({ ...box, set: { hero: first.hero === 'type' ? 'object' : 'type' } });
    assert.ok(platings.find((p) => p.id === next.plating).heroes.includes(next.hero), `${next.hero} on ${next.plating}`);
    assert.deepEqual([next.style, next.mood, next.nav, next.bite], [first.style, first.mood, first.nav, first.bite]);
  }
});

test('a wrong name for a part says which names there are', () => {
  assert.throws(() => deal({ ...sandbox(), dry: true, set: { hero: 'banner' } }), /no hero called "banner": it is /);
  assert.throws(() => deal({ ...sandbox(), dry: true, set: { colour: 'red' } }), /no part called "colour"/);
  assert.throws(() => deal({ ...sandbox(), dry: true, kind: 'dashboard', set: { station: 'bake' } }), /no station called "bake"/);
});

test('an opening from the work is welcome', () => {
  const hand = deal({ ...sandbox(), dry: true, seed: 'own', kind: 'dashboard', set: { station: 'own' } });
  assert.equal(hand.station, 'own');
  assert.ok(hand.detail.beside.id);
});

test('a screen people work in is dealt as one: no shopfront parts, and mostly no menu on one screen', () => {
  const hands = Array.from({ length: 60 }, (_, i) => deal({ ...sandbox(), dry: true, seed: `desk-${i}`, brief: 'a dashboard for a bakery with four shops' }));
  assert.ok(hands.every((h) => !Object.keys(h.parts).length));
  const share = (test) => hands.filter(test).length / hands.length;
  assert.ok(share((h) => h.nav === 'no-menu') > 0.4);
  assert.ok(share((h) => h.style === 'seamless') < 0.2);
  assert.ok(new Set(hands.map((h) => h.style)).size >= 6);
});

test('four short texts in the corners never meet a name in the middle of the bar', () => {
  for (let i = 0; i < 40; i++) assert.notEqual(deal({ ...sandbox(), dry: true, seed: `corner-${i}`, set: { plating: 'four-corners' } }).nav, 'centre-mark');
});
