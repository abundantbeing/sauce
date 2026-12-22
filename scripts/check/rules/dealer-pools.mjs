import { problem } from '../repo.mjs';

const POOLS = 'skills/sauce/scripts/pools.json';
const HERO = 'skills/sauce/references/hero.md';
const MOTION = 'skills/sauce-motion/SKILL.md';
const STYLES = 'skills/sauce-styles/styles';

function kitProblems(file, kit, folder, heroIds) {
  const out = [];
  if (kit.style !== folder) out.push(problem(file, `style is "${kit.style}", the folder is "${folder}"`));
  if (!Array.isArray(kit.heroes) || kit.heroes.length < 2) out.push(problem(file, 'heroes needs at least two forms'));
  for (const id of kit.heroes || []) if (!heroIds.has(id)) out.push(problem(file, `hero "${id}" is not in ${POOLS}`));
  const parts = Object.entries(kit.parts || {});
  if (parts.length < 2) out.push(problem(file, 'parts needs at least two slots'));
  for (const [slot, options] of parts) {
    if (!Array.isArray(options) || options.length < 2) out.push(problem(file, `part "${slot}" needs at least two versions`));
    else if (new Set(options).size !== options.length) out.push(problem(file, `part "${slot}" repeats a version`));
  }
  if (typeof kit.cliche !== 'string' || kit.cliche.split(' ').length < 6) out.push(problem(file, 'cliche needs one concrete sentence'));
  if (!Array.isArray(kit.signals) || kit.signals.length < 3) out.push(problem(file, 'signals needs at least three'));
  if (JSON.stringify(kit).includes('WRITE:')) out.push(problem(file, 'still holds a WRITE: placeholder'));
  return out;
}

const SCRIPTS = 'skills/sauce/scripts';

function known(file, owner, field, ids, pool) {
  return (ids || []).filter((id) => !pool.has(id)).map((id) => problem(file, `${owner} lists ${field} "${id}", which does not exist`));
}

function tradeProblems(repo, pools, styleIds) {
  const file = `${SCRIPTS}/trades.json`;
  const { trades } = repo.json(file);
  const { stations } = repo.json(`${SCRIPTS}/stations.json`);
  const ids = (list) => new Set(list.map((x) => x.id));
  const stationIds = ids(stations);
  const out = [];
  const owner = new Map();
  for (const t of trades) {
    out.push(...known(file, t.id, 'style', [...Object.keys(t.styles), ...(t.never || [])], styleIds), ...known(file, t.id, 'hero', t.heroes, ids(pools.heroes)), ...known(file, t.id, 'aftertaste', t.leaves, ids(pools.aftertastes)), ...known(file, t.id, 'first bite', t.bites, ids(pools.bites)), ...known(file, t.id, 'station', t.stations, stationIds));
    if (Object.keys(t.styles).length < 4) out.push(problem(file, `${t.id} fits fewer than four styles, so its sites repeat`));
    if (t.proof.length < 3 || !t.ask) out.push(problem(file, `${t.id} needs the visitor's question and three proofs`));
    for (const id of t.never || []) if (t.styles[id]) out.push(problem(file, `${t.id} both fits and rules out ${id}`));
    for (const word of t.words) {
      if (owner.has(word)) out.push(problem(file, `"${word}" names both ${owner.get(word)} and ${t.id}`));
      owner.set(word, t.id);
    }
  }
  for (const id of styleIds) if (!trades.some((t) => t.styles[id] >= 3)) out.push(problem(file, `no trade leads with ${id}, so it is only ever dealt by chance`));
  for (const s of stations) out.push(...known(`${SCRIPTS}/stations.json`, s.id, 'neighbour', s.beside, stationIds));
  for (const v of pools.voices) out.push(...known(POOLS, v.id, 'trade', v.suits, ids(trades)));
  return out;
}

function platingProblems(pools) {
  const heroIds = new Set(pools.heroes.map((h) => h.id));
  const out = pools.platings.flatMap((p) => [...known(POOLS, p.id, 'hero', p.heroes, heroIds), ...['says', 'phone', 'calm'].filter((k) => !p[k]).map((k) => problem(POOLS, `${p.id} does not say its ${k}`))]);
  for (const h of pools.heroes) {
    if (pools.platings.filter((p) => p.heroes.includes(h.id)).length < 4) out.push(problem(POOLS, `${h.id} can be plated fewer than four ways`));
    if (!(h.then?.length >= 3)) out.push(problem(POOLS, `${h.id} needs three moves for the second screen`));
  }
  return out;
}

export default {
  id: 'dealer-pools',
  about: 'The dealer\'s pools, its trades and stations, every style kit, and the hero, tempo and voice tables agree.',
  run(repo) {
    const out = [];
    const pools = repo.json(POOLS);
    const heroIds = new Set(pools.heroes.map((h) => h.id));
    const hero = repo.read(HERO);
    for (const id of heroIds) if (!hero.includes(`| \`${id}\` |`)) out.push(problem(HERO, `the pool table has no row for "${id}"`));
    const noArt = hero.match(/no photograph or generated art \(([^)]+)\)/);
    const listed = new Set(noArt ? [...noArt[1].matchAll(/`([a-z-]+)`/g)].map((m) => m[1]) : []);
    const artless = pools.heroes.filter((h) => !h.art).map((h) => h.id);
    if (listed.size !== artless.length || artless.some((id) => !listed.has(id))) out.push(problem(HERO, `the forms that need no art should be ${artless.join(', ')}`));
    const motion = repo.read(MOTION);
    for (const t of pools.tempos) if (!motion.includes(`| \`${t.id}\` |`)) out.push(problem(MOTION, `the tempo table has no row for "${t.id}"`));
    const copy = repo.read('skills/sauce/references/copy.md');
    for (const v of pools.voices || []) if (!copy.includes(`| \`${v.id}\` |`)) out.push(problem('skills/sauce/references/copy.md', `the voice table has no row for "${v.id}"`));
    const folders = new Set(repo.files.filter((f) => f.startsWith(`${STYLES}/`) && f.endsWith('/STYLE.md')).map((f) => f.split('/')[3]));
    for (const folder of folders) {
      if (folder.startsWith('_')) continue;
      const file = `${STYLES}/${folder}/kit.json`;
      if (!repo.exists(file)) { out.push(problem(file, 'every style needs a kit')); continue; }
      out.push(...kitProblems(file, repo.json(file), folder, heroIds));
    }
    out.push(...platingProblems(pools), ...tradeProblems(repo, pools, new Set([...folders].filter((f) => !f.startsWith('_')))));
    return out;
  },
};
