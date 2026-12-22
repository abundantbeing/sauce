import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readKind, readTrade, stationWeights, styleWeights, STATIONS, TRADES } from './trades.mjs';
import { styles } from './deal.mjs';

const read = (brief, kind = 'site') => readTrade(brief, { kind }).trade?.id ?? null;

const BRIEFS = {
  'an emergency plumber in Leeds': 'repair-trades',
  'A 30-seat bistro in a former tram depot': 'restaurant',
  'an invoicing app for freelance designers': 'money-software',
  'a furniture designer in Lisbon': 'craft',
  'a jazz club below a street in Porto': 'live-event',
  'a bakery and cafe': 'bakery-cafe',
  'A night criterium cycling race series on closed city streets, with rider entries and spectator passes': 'race',
  'A Lisbon coffee roaster selling single-origin beans in printed tins, with a tasting bar': 'drinks-maker',
  'a swim school for nervous adults': 'lessons',
  'a law firm for tenants': 'law',
  'a family law office': 'law',
  'a law podcast': 'audio-publishing',
  'a landing page for our new API for sending email': 'developer-tools',
  "a children's hospice": 'funeral',
  'a food bank in Hull': 'charity',
  'a wedding photographer in Copenhagen': 'photo-film',
  'a hot sauce brand': 'packaged-food',
  'an AI agent that answers support tickets': 'ai',
  'a small brewery with a taproom': 'drinks-maker',
  'a startup that makes smart locks': 'hardware',
  'a small hotel in a former church': 'hotel',
  'a night ferry between two islands': 'travel',
  'an estate agent in Bath': 'property',
  'a museum of clocks': 'culture',
  'a physiotherapy clinic': 'health',
  'a solar panel installer': 'repair-trades',
  'a second-hand bike shop': 'shop',
  'a fish and chip van': 'restaurant',
  'a newsletter about climate': 'words',
};

test('thirty briefs are each read as the trade they name', () => {
  for (const [brief, trade] of Object.entries(BRIEFS)) assert.equal(read(brief), trade, brief);
});

test('a screen is read by who it is for, a site by what it is', () => {
  assert.equal(read('an analytics dashboard for a chain of bakeries', 'dashboard'), 'bakery-cafe');
  assert.equal(read('a dashboard for a delivery fleet', 'dashboard'), 'industry');
  assert.equal(read('a booking app for dog groomers', 'app'), 'animals');
  assert.equal(read('a booking app for dog groomers'), 'software');
});

test('words every brief shares never name a trade', () => {
  for (const brief of ['a website for my business', 'a modern landing page', 'a simple clean site with a contact form', '']) assert.equal(read(brief), null, brief);
});

test('the place something stands in is not its trade', () => {
  assert.equal(read('a gallery in a former bank'), 'culture');
  assert.equal(read('a yoga studio above the old library'), 'wellness');
});

test('the brief says whether it is a site, an app or a dashboard', () => {
  const briefs = {
    site: ['a harbour ferry timetable', 'a landing page for our analytics dashboard', 'Our dashboard needs a landing page', 'Tally is an invoicing app. Build a landing page for it', 'a site for a mobile app studio', 'an online shop for ceramics', 'a game console repair shop', 'a website for a control panel manufacturer', 'make the site for our app', ''],
    dashboard: ['a dashboard for a ferry harbour master', 'a dashboard for job sites', 'Redesign our dashboard', 'the admin for a bakery chain', 'a back office for a clinic', 'I want a wall screen for the kitchen', 'a control room for a dairy'],
    app: ['an app for dog walkers', 'a booking app for our ferry line', 'a client portal for accountants', 'a support inbox for a small team'],
  };
  for (const [kind, said] of Object.entries(briefs)) for (const brief of said) assert.equal(readKind(brief).kind, kind, brief);
});

test('a trade can be named outright, and a wrong name says where to look', () => {
  assert.equal(readTrade('anything', { trade: 'law' }).trade.id, 'law');
  assert.throws(() => readTrade('', { trade: 'lawyers' }), /deal\.mjs trades/);
});

test('a style a trade rules out has no chance, and one it lists always leads one it does not', () => {
  const ids = styles().map((s) => s.id);
  for (const trade of TRADES) {
    const weights = styleWeights({ trade, next: null }, ids);
    for (const id of trade.never || []) assert.equal(weights[id], 0, `${trade.id} ${id}`);
    const listed = Math.min(...Object.keys(trade.styles).map((id) => weights[id]));
    assert.ok(ids.filter((id) => !trade.styles[id]).every((id) => weights[id] < listed), trade.id);
  }
});

test('what a dashboard is asked for leads its station', () => {
  const lead = (brief, trade) => { const w = stationWeights(brief, TRADES.find((t) => t.id === trade)); return [...STATIONS].sort((a, b) => w(b) - w(a))[0].id; };
  assert.equal(lead('a dashboard for a bakery chain that wastes too much bread', 'bakery-cafe'), 'recipe');
  assert.equal(lead('see which stock runs out first', 'restaurant'), 'larder');
  assert.equal(lead('She decides how much to bake for each shop, from sales and leftovers', 'bakery-cafe'), 'portion');
  assert.equal(lead('a support inbox with tickets', 'software'), 'pass');
  assert.equal(lead('sensor readings and alerts for a greenhouse', 'gardens'), 'probe');
  assert.equal(lead('retention and churn by cohort', 'software'), 'stockpot');
});

test('a long brief is read fast', () => {
  const started = performance.now();
  readTrade('a studio that makes things for people who like other things, '.repeat(200));
  assert.ok(performance.now() - started < 400);
});
