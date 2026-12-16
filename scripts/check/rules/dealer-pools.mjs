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

export default {
  id: 'dealer-pools',
  about: 'The dealer\'s pools, every style kit, and the hero, tempo and voice tables agree.',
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
    return out;
  },
};
