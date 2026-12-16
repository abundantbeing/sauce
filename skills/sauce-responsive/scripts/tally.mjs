export function tally(fails = []) {
  const n = new Map();
  for (const f of fails) n.set(f.rule, (n.get(f.rule) || 0) + 1);
  if (!n.size) return '';
  return ` [${[...n].map(([r, c]) => (c > 1 ? `${r} x${c}` : r)).join(', ')}]`;
}
