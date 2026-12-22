const sum = (rows, key) => rows.reduce((total, row) => total + (row[key] || 0), 0);
const share = (part, whole) => (whole ? part / whole : null);

export function compare(rows, { without = [], usual = 0.02 } = {}) {
  const kept = rows.filter((row) => !without.includes(row.id));
  const left = rows.filter((row) => without.includes(row.id));
  const now = sum(kept, 'now'), before = sum(kept, 'before'), by = now - before, change = share(by, before);
  const causes = kept.map((row) => ({ ...row, by: (row.now || 0) - (row.before || 0) })).map((row) => ({ ...row, change: share(row.by, row.before), part: share(row.by, by) })).sort((a, b) => Math.abs(b.by) - Math.abs(a.by));
  const same = causes.filter((row) => Math.sign(row.by) === Math.sign(by));
  const steady = change === null ? before === now : Math.abs(change) <= usual;
  return { now, before, by, change, direction: steady ? 'steady' : by > 0 ? 'up' : 'down', causes, main: steady ? null : same[0] || null, against: causes.find((row) => row.by && Math.sign(row.by) !== Math.sign(by)) || null, left, enough: kept.length > 0 && before > 0 };
}

export function aside(rows, options = {}) {
  let without = [...(options.without || [])];
  const heard = new Set();
  const result = () => compare(rows, { ...options, without });
  const tell = () => { const next = result(); for (const hear of heard) hear(next); return next; };
  return {
    get result() { return result(); },
    toggle(id) { without = without.includes(id) ? without.filter((x) => x !== id) : [...without, id]; return tell(); },
    clear() { without = []; return tell(); },
    replace(next) { rows = next; without = without.filter((id) => rows.some((row) => row.id === id)); return tell(); },
    listen(hear) { heard.add(hear); hear(result()); return () => heard.delete(hear); },
  };
}
