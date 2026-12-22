import fs from 'node:fs';

const { claims: CLAIMS, scale: SCALE } = JSON.parse(fs.readFileSync(new URL('./courses.json', import.meta.url), 'utf8'));
export { CLAIMS };

const draw = (next, items, weight) => {
  const weights = items.map(weight);
  let left = next() * weights.reduce((a, b) => a + b, 0);
  return items.find((_, i) => (left -= weights[i]) <= 0) || items[items.length - 1];
};

const ids = () => CLAIMS.map((c) => `${c.id} (${c.when.toLowerCase()})`).join(', ');

export function courses({ claims = [], next, past = [], noArt = false }) {
  if (claims.length < 2) throw new Error(`courses needs the claims in order, each by what proves it: ${ids()}`);
  const seen = new Set();
  const served = [];
  for (const id of claims) {
    const claim = CLAIMS.find((c) => c.id === id);
    if (!claim) throw new Error(`nothing proves a claim by "${id}": use ${ids()}`);
    const before = served.at(-1);
    const possible = noArt && claim.plates.some((p) => !p.photo) ? claim.plates.filter((p) => !p.photo) : claim.plates;
    const free = possible.filter((p) => !seen.has(`${id}/${p.id}`));
    const plate = draw(next, free.length ? free : possible, (p) => (p.width === before?.width ? 0.02 : 1) * (past.includes(`${id}/${p.id}`) ? 0.15 : 1));
    seen.add(`${id}/${plate.id}`);
    served.push({ claim: id, plate: plate.id, width: plate.width, says: plate.says });
  }
  const from = Math.max(1, Math.round(served.length * 0.4)), to = Math.max(from, Math.ceil(served.length * 0.75) - 1);
  const leap = { before: from + Math.floor(next() * (to - from + 1)), says: SCALE[Math.floor(next() * SCALE.length)] };
  const lines = served.flatMap((c, i) => [...(i === leap.before ? [`  leap       ${leap.says}`] : []), `  ${c.claim.padEnd(10)} ${c.plate.padEnd(14)} ${c.width.padEnd(7)} ${c.says}`]);
  const says = ['The courses, in order. A suggestion: keep the order of the claims, swap any plate that does not serve its claim, and keep neighbours different.', ...lines, 'Then name every section by its layout in one word: the same word twice in a row goes back.'].join('\n');
  return { courses: served, leap, says };
}
