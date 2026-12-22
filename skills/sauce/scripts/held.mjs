const byId = (list, id) => list.find((x) => x.id === id);

export const OWN_STATION = {
  id: 'own', name: 'From the work', asks: 'the first question this person opens it with, in their words',
  lead: 'The one thing that answers it, drawn the way this trade already pictures it, true to scale, with the data in it.',
  desk: 'The answer first and largest; beside it only what changes the decision; the rest as a list under it.',
  phone: 'The answer and the first thing to do, then the drawing turned upright, then the list.',
  act: 'The best move, by name, done on the spot, with a way to take it back.',
  charts: ['the drawing that answers the question'], states: 'nothing yet, too little to judge, all is well', beside: [],
};

export function checkSet(set, pools) {
  for (const [key, value] of Object.entries(set)) {
    const known = pools[key];
    if (!known) throw new Error(`there is no part called "${key}"; a hand has ${Object.keys(pools).join(', ')}`);
    if (key !== 'nav' && !known.includes(value)) throw new Error(`no ${key} called "${value}": it is ${known.join(', ')}`);
  }
}

export function heldHand(build, { seed, kind, set = {} }) {
  if (!build?.seed || !Object.keys(set).length || (seed && String(seed) !== build.seed) || (kind && kind !== build.kind)) return null;
  return build;
}

export function keepRest(held, set, keys, pools) {
  const kept = Object.fromEntries(keys.filter((k) => held[k] && !(k in set)).map((k) => [k, held[k]]));
  const now = { ...kept, ...set };
  if (set.ground && (set.ground === 'photo') !== (held.ground === 'photo')) delete kept.mood;
  if (set.style && held.ground === 'photo') { delete kept.ground; delete kept.mood; }
  const plating = byId(pools.platings, now.plating);
  const clash = plating && (!plating.heroes.includes(now.hero) || plating.notNav?.includes(now.nav));
  if (clash) for (const k of set.plating ? ['hero', 'nav'] : ['plating']) delete kept[k];
  return { ...kept, ...set };
}

export function sameAsHeld(d, held) {
  const stays = (key, part) => d[part]?.id === held[key];
  return {
    ...d,
    lenses: held.lenses || d.lenses,
    ...(d.style.id === held.style && held.parts ? { parts: held.parts } : {}),
    ...(d.hero && stays('hero', 'hero') && held.then ? { then: held.then } : {}),
    ...(d.hero && held.start ? { start: held.start } : {}),
  };
}
