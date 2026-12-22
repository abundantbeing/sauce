const NS = 'http://www.w3.org/2000/svg';
const round = (n) => Math.round(n * 10) / 10;
const clamp = (n, lo, hi) => Math.min(hi, Math.max(lo, n));
const say = (spec, value) => (spec.format ? spec.format(value) : value.toLocaleString());

const line = (points) => points.map(([x, y], i) => `${i ? 'L' : 'M'}${round(x)} ${round(y)}`).join('');
const text = (x, y, words, kind = 'note', anchor = 'start') => ({ tag: 'text', class: `sf-${kind}`, x: round(x), y: round(y), 'text-anchor': anchor, text: words });

function splitAt(points, limit, above) {
  const outside = ([, , value]) => (above ? value > limit : value < limit);
  const runs = [];
  let run = null;
  points.forEach((point, i) => {
    const before = points[i - 1];
    if (before && outside(before) !== outside(point)) {
      const t = (limit - before[2]) / (point[2] - before[2]);
      const edge = [before[0] + (point[0] - before[0]) * t, before[1] + (point[1] - before[1]) * t, limit];
      if (outside(point)) run = [edge];
      else { run.push(edge); runs.push(run); run = null; }
    }
    if (outside(point)) (run ||= []).push(point);
  });
  if (run) runs.push(run);
  return runs;
}

export function labelStep(last, room) {
  const least = Math.max(1, Math.ceil(last / room));
  for (let step = least; step <= least * 1.6; step += 1) if (last % step === 0) return step;
  return least;
}

function strips(spec, W, H) {
  const { x, strips: rows, events = [] } = spec;
  const T = events.length ? 22 : 4, B = 24, gap = 18, right = 76;
  const each = (H - T - B - gap * (rows.length - 1)) / rows.length;
  const at = (i) => (i / (x.length - 1)) * (W - right);
  const shapes = [];
  rows.forEach((row, r) => {
    const top = T + r * (each + gap);
    const known = row.values.filter((v) => v != null);
    const lo = row.min ?? Math.min(row.band[0], ...known), hi = row.max ?? Math.max(row.band[1], ...known), pad = (hi - lo) * 0.08;
    const y = (v) => top + (1 - (v - lo + pad) / (hi - lo + pad * 2)) * each;
    shapes.push({ tag: 'rect', class: 'sf-band', x: 0, y: round(y(row.band[1])), width: round(W - right), height: round(y(row.band[0]) - y(row.band[1])) });
    let run = [];
    const runs = [run];
    row.values.forEach((v, i) => { if (v == null) { if (run.length) runs.push(run = []); } else run.push([at(i), y(v), v]); });
    for (const points of runs.filter((p) => p.length > 1)) {
      shapes.push({ tag: 'path', class: 'sf-trace', d: line(points) });
      for (const [limit, above] of [[row.band[1], true], [row.band[0], false]]) {
        for (const out of splitAt(points, limit, above)) {
          shapes.push({ tag: 'path', class: 'sf-out-fill', d: `${line(out)}L${round(out.at(-1)[0])} ${round(y(limit))}L${round(out[0][0])} ${round(y(limit))}Z` });
          shapes.push({ tag: 'path', class: 'sf-trace is-out', d: line(out) });
        }
      }
    }
    const last = row.values.findLast((v) => v != null), silent = row.values.at(-1) == null;
    const out = !silent && (last > row.band[1] || last < row.band[0]);
    shapes.push(text(0, top - 5, row.name, 'name'), text(W, y(silent ? (lo + hi) / 2 : last) + 6, silent ? 'silent' : `${say(row, last)}${row.unit || ''}`, out ? 'value is-out' : 'value', 'end'));
  });
  const every = labelStep(x.length - 1, Math.max(2, Math.floor((W - right) / (W < 520 ? 74 : 112))));
  x.forEach((v, i) => { if (i % every === 0) shapes.push(text(at(i), H - 6, spec.xFormat ? spec.xFormat(v) : String(v), 'axis', i ? 'middle' : 'start')); });
  const read = (i) => [spec.xFormat ? spec.xFormat(x[i]) : x[i], ...rows.map((r) => r.values[i] ?? 'no reading')];
  for (const event of events) shapes.push({ tag: 'line', class: 'sf-event', x1: round(at(event.at)), x2: round(at(event.at)), y1: 16, y2: H - B }, text(clamp(at(event.at), 0, W - right), 11, event.label, 'note', at(event.at) > W - right - 60 ? 'end' : 'start'));
  return { shapes, cursor: { count: x.length, at, top: T, foot: H - B }, at: read, table: { head: [spec.xName || 'Time', ...rows.map((r) => `${r.name}${r.unit ? ` (${r.unit.trim()})` : ''}`)], rows: x.map((v, i) => i).filter((i) => (x.length - 1 - i) % Math.ceil(x.length / 24) === 0).map(read) } };
}

function causes(spec, W, H) {
  const rows = [{ name: spec.before || 'Before', total: spec.from }, ...spec.causes, { name: spec.after || 'Now', total: spec.from + spec.causes.reduce((sum, c) => sum + c.by, 0) }];
  let running = spec.from;
  const spans = rows.map((row) => {
    if (row.total != null) return [Math.min(spec.floor || 0, row.total), row.total];
    const start = running;
    running += row.by;
    return [Math.min(start, running), Math.max(start, running)];
  });
  const lo = spec.floor ?? 0, hi = Math.max(...spans.flat()), each = H / rows.length, bar = Math.min(26, each * 0.5), labels = Math.min(180, W * 0.36), right = 70;
  const x = (v) => labels + ((v - lo) / (hi - lo)) * (W - labels - right);
  const shapes = [];
  running = spec.from;
  rows.forEach((row, i) => {
    const middle = each * (i + 0.5), [a, b] = spans[i], whole = row.total != null;
    if (!whole) running += row.by;
    shapes.push(text(0, middle + 5, row.name, whole ? 'name' : 'note'));
    shapes.push({ tag: 'rect', class: `sf-bar${whole ? ' is-whole' : row.by < 0 ? ' is-less' : ' is-more'}`, x: round(x(Math.max(lo, a))), y: round(middle - bar / 2), width: round(Math.max(2, x(b) - x(Math.max(lo, a)))), height: round(bar) });
    if (i < rows.length - 1) shapes.push({ tag: 'line', class: 'sf-tie', x1: round(x(running)), x2: round(x(running)), y1: round(middle + bar / 2), y2: round(middle + each - bar / 2) });
    shapes.push(text(x(b) + 8, middle + 5, whole ? say(spec, row.total) : `${row.by > 0 ? '+' : '\u2212'}${say(spec, Math.abs(row.by))}`, whole ? 'value' : 'figure'));
  });
  return { shapes, table: { head: ['Step', 'Change', 'Running total'], rows: rows.map((r, i) => [r.name, r.by ?? '', say(spec, r.total ?? spec.from + spec.causes.slice(0, i).reduce((s, c) => s + c.by, 0))]) } };
}

function cone(spec, W, H) {
  const { values, length, target, low, likely, high } = spec;
  const T = 18, B = 24, right = 92, now = values.length - 1;
  const top = Math.max(target, high, ...values) * 1.04, foot = Math.min(spec.floor ?? 0, ...values);
  const x = (i) => (i / (length - 1)) * (W - right), y = (v) => T + (1 - (v - foot) / (top - foot)) * (H - T - B);
  const from = [x(now), y(values[now])], end = x(length - 1);
  const met = likely >= target;
  const shapes = [
    { tag: 'path', class: 'sf-cone', d: `${line([from, [end, y(high)], [end, y(low)]])}Z` },
    { tag: 'line', class: 'sf-target', x1: 0, x2: round(end), y1: round(y(target)), y2: round(y(target)) },
    text(0, y(target) - 7, `${spec.targetName || 'Target'} ${say(spec, target)}`),
    { tag: 'path', class: 'sf-trace is-lead', d: line(values.map((v, i) => [x(i), y(v)])) },
    { tag: 'path', class: 'sf-likely', d: line([from, [end, y(likely)]]) },
    { tag: 'circle', class: 'sf-dot', cx: round(from[0]), cy: round(from[1]), r: 5 },
    text(end + 10, y(likely) + 6, say(spec, likely), met ? 'value is-good' : 'value is-out'),
    text(from[0], H - 6, spec.nowName || 'today', 'axis', now < length * 0.15 ? 'start' : 'middle'),
    text(end, H - 6, spec.endName || 'the end', 'axis', 'end'),
  ];
  return { shapes, table: { head: ['Point', 'Value'], rows: [...values.map((v, i) => [spec.xFormat ? spec.xFormat(i) : i + 1, say(spec, v)]), ['Likely ending', say(spec, likely)], ['Low', say(spec, low)], ['High', say(spec, high)], ['Target', say(spec, target)]] } };
}

function stream(spec, W, H) {
  const { steps } = spec, most = steps[0].count, upright = W < 560;
  const along = upright ? H : W, across = upright ? W * 0.5 : H - 64, each = along / steps.length;
  const size = (n) => Math.max(2, (n / most) * across);
  const at = (a, c) => (upright ? [c, a] : [a, 40 + c]);
  const worst = steps.slice(1).reduce((w, s, i) => { const lost = steps[i].count - s.count; return lost / steps[i].count > w.share ? { share: lost / steps[i].count, i: i + 1, lost } : w; }, { share: 0, i: 0, lost: 0 });
  const shapes = [];
  steps.forEach((step, i) => {
    const start = i * each, flat = start + each * 0.52, next = steps[i + 1], here = size(step.count), after = next ? size(next.count) : here;
    const [a, b, c, d, e, f] = [at(start, 0), at(flat, 0), at(start + each, 0), at(start + each, after), at(flat, here), at(start, here)];
    const bend = (from, to) => (upright ? `C${round(from[0])} ${round((from[1] + to[1]) / 2)} ${round(to[0])} ${round((from[1] + to[1]) / 2)} ${round(to[0])} ${round(to[1])}` : `C${round((from[0] + to[0]) / 2)} ${round(from[1])} ${round((from[0] + to[0]) / 2)} ${round(to[1])} ${round(to[0])} ${round(to[1])}`);
    shapes.push({ tag: 'path', class: 'sf-stream', d: `${line([a, b, c])}L${round(d[0])} ${round(d[1])}${bend(d, e)}L${round(f[0])} ${round(f[1])}Z` });
    if (i + 1 === worst.i) {
      const out = at(start + each, here);
      shapes.push({ tag: 'path', class: 'sf-lost', d: `${line([e])}${bend(e, d)}L${round(out[0])} ${round(out[1])}Z` });
    }
    const label = upright ? [W * 0.56, start + 18] : [start + 2, 14];
    shapes.push(text(...label, step.name, 'name'), text(label[0], label[1] + 18, say(spec, step.count), i + 1 === worst.i || i === worst.i ? 'figure is-strong' : 'figure'));
  });
  if (worst.i) {
    const [x, y] = upright ? [W * 0.56, (worst.i - 0.5) * each + 44] : [(worst.i - 0.42) * each, 40 + size(steps[worst.i - 1].count) + 18];
    shapes.push(text(x, Math.min(y, H - 4), `${say(spec, worst.lost)} leave here`, 'note is-out'));
  }
  return { shapes, worst, table: { head: ['Step', 'Reached', 'Left before the next'], rows: steps.map((s, i) => [s.name, say(spec, s.count), steps[i + 1] ? say(spec, s.count - steps[i + 1].count) : '']) } };
}

function lanes(spec, W, H) {
  const { from, to, now } = spec, B = 24, names = Math.min(120, W * 0.24), each = (H - B) / spec.lanes.length, tall = Math.min(34, each * 0.66);
  const x = (t) => names + ((clamp(t, from, to) - from) / (to - from)) * (W - names);
  const shapes = [];
  spec.lanes.forEach((lane, i) => {
    const top = each * i + (each - tall) / 2;
    shapes.push(text(0, top + tall / 2 + 5, lane.name, 'name'), { tag: 'line', class: 'sf-tie', x1: names, x2: W, y1: round(each * (i + 1)), y2: round(each * (i + 1)) });
    for (const run of lane.runs) {
      const late = Math.max(0, run.to - (run.due ?? run.to)), solid = run.to - late;
      shapes.push({ tag: 'rect', class: `sf-run${run.to <= now ? ' is-done' : run.from <= now ? ' is-on' : ''}`, x: round(x(run.from)) + 1, y: round(top), width: round(Math.max(3, x(solid) - x(run.from) - 2)), height: round(tall), rx: 3 });
      if (late) shapes.push({ tag: 'rect', class: 'sf-late', x: round(x(solid)) - 1, y: round(top), width: round(x(run.to) - x(solid)), height: round(tall), rx: 3 });
      const wide = (run.name || '').length * 7, starts = x(run.from) + 9, crossed = now != null && x(now) > starts - 6 && x(now) < starts + wide + 4, at = crossed ? x(now) + 8 : starts;
      if (x(solid) - at > wide + 5) shapes.push(text(at, top + tall / 2 + 4.5, run.name || '', run.from <= now && run.to > now ? 'in is-on' : 'in'));
    }
  });
  const step = spec.step || (to - from) / 6;
  for (let t = from; t <= to + 1e-9; t += step) shapes.push(text(x(t), H - 6, spec.xFormat ? spec.xFormat(t) : String(t), 'axis', t === from ? 'start' : t >= to - 1e-9 ? 'end' : 'middle'));
  if (now != null) shapes.push({ tag: 'line', class: 'sf-now', x1: round(x(now)), x2: round(x(now)), y1: 0, y2: H - B });
  const show = (t) => (spec.xFormat ? spec.xFormat(t) : t);
  return { shapes, table: { head: ['Lane', 'What', 'From', 'To', 'Late by'], rows: spec.lanes.flatMap((l) => l.runs.map((r) => [l.name, r.name || '', show(r.from), show(r.to), round(Math.max(0, r.to - (r.due ?? r.to))) || ''])) } };
}

function days(spec, W, H) {
  const { days: all, startsOn = 0 } = spec, columns = Math.ceil((all.length + startsOn) / 7), top = 20, left = 34;
  const cell = Math.min((W - left) / columns, (H - top) / 7), inner = cell - 3, across = Math.min((W - left) / columns, cell * 2.4), wide = across - 3;
  const gapAt = all.findIndex((d) => !d.shut && d.full < (spec.gapUnder ?? 0.5));
  const shapes = ['M', 'T', 'W', 'T', 'F', 'S', 'S'].flatMap((d, i) => (i % 2 ? [] : [text(0, top + i * cell + inner * 0.7, spec.weekdays?.[i] || d, 'axis')]));
  all.forEach((day, i) => {
    const slot = i + startsOn, x = left + Math.floor(slot / 7) * across, y = top + (slot % 7) * cell, fill = inner * clamp(day.full, 0, 1);
    shapes.push({ tag: 'rect', class: `sf-day${day.shut ? ' is-shut' : ''}`, x: round(x), y: round(y), width: round(wide), height: round(inner), title: `${day.name}: ${day.shut ? 'closed' : `${Math.round(day.full * 100)}% full`}` });
    if (fill && !day.shut) shapes.push({ tag: 'rect', class: `sf-full${day.full > 1 ? ' is-over' : day.full >= 0.98 ? ' is-full' : ''}`, x: round(x), y: round(y + inner - fill), width: round(wide), height: round(fill) });
    if (i === gapAt) shapes.push({ tag: 'rect', class: 'sf-gap', x: round(x) - 2, y: round(y) - 2, width: round(wide) + 4, height: round(inner) + 4 });
    if (day.month) shapes.push(text(x, 12, day.month, 'axis'));
  });
  return { shapes, gap: all[gapAt], table: { head: ['Day', 'Full'], rows: all.map((d) => [d.name, d.shut ? 'closed' : `${Math.round(d.full * 100)}%`]) } };
}

function ranges(spec, W, H) {
  const strange = (row) => { const [lo, hi] = row.usual, wide = hi - lo || 1; return row.now > hi ? (row.now - hi) / wide : row.now < lo ? (lo - row.now) / wide : 0; };
  const rows = [...spec.rows].sort((a, b) => strange(b) - strange(a)), each = H / rows.length, names = Math.min(150, W * 0.34), right = 64;
  const ends = rows.flatMap((r) => [...r.usual, r.now]), lo = spec.min ?? Math.min(...ends), hi = spec.max ?? Math.max(...ends), pad = (hi - lo) * 0.04;
  const x = (v) => names + ((v - lo + pad) / (hi - lo + pad * 2)) * (W - names - right);
  const shapes = rows.flatMap((row, i) => {
    const y = each * (i + 0.5), odd = strange(row) > 0, better = (row.now > row.usual[1]) === (spec.better !== 'low');
    return [
      text(0, y + 5, row.name, 'name'),
      { tag: 'line', class: 'sf-tie', x1: round(names), x2: round(W - right), y1: round(y), y2: round(y) },
      { tag: 'rect', class: 'sf-usual', x: round(x(row.usual[0])), y: round(y - 5), width: round(x(row.usual[1]) - x(row.usual[0])), height: 10, rx: 5 },
      { tag: 'circle', class: `sf-at${odd ? (better ? ' is-good' : ' is-out') : ''}`, cx: round(x(row.now)), cy: round(y), r: odd ? 7 : 5 },
      text(W, y + 5, say(spec, row.now), odd ? (better ? 'figure is-good' : 'figure is-out') : 'figure', 'end'),
    ];
  });
  return { shapes, order: rows.map((r) => r.name), table: { head: ['Name', 'Now', 'Usual from', 'Usual to'], rows: rows.map((r) => [r.name, say(spec, r.now), say(spec, r.usual[0]), say(spec, r.usual[1])]) } };
}

function cohorts(spec, W, H) {
  const { groups } = spec, longest = Math.max(...groups.map((g) => g.kept.length)), names = Math.min(120, W * 0.28), B = 22, each = (H - B) / groups.length, step = (W - names) / longest;
  const drop = Array.from({ length: longest - 1 }, (_, i) => { const both = groups.filter((g) => g.kept[i + 1] != null); return both.reduce((sum, g) => sum + g.kept[i] - g.kept[i + 1], 0) / (both.length || 1); });
  const worst = drop.indexOf(Math.max(...drop)) + 1;
  const shapes = [{ tag: 'rect', class: 'sf-moment', x: round(names + worst * step - step * 0.5), y: 0, width: round(step), height: round(H - B) }];
  const biggest = Math.max(...groups.map((g) => g.size));
  groups.forEach((group, i) => {
    const middle = each * (i + 0.5), half = (each * 0.42) * Math.sqrt(group.size / biggest), last = group.kept.length - 1;
    const top = group.kept.map((k, j) => [names + j * step, middle - half * k]), under = group.kept.map((k, j) => [names + j * step, middle + half * k]).reverse();
    shapes.push({ tag: 'path', class: `sf-group${i === 0 ? ' is-lead' : ''}`, d: `${line([...top, ...under])}Z` }, text(0, middle + 5, group.name, 'name'));
    if (last) shapes.push(text(names + last * step + 8, middle + 5, `${Math.round(group.kept[last] * 100)}%`, 'figure'));
  });
  for (let j = 0; j < longest; j += Math.ceil(longest / 6)) shapes.push(text(names + j * step, H - 5, j ? `${j}` : spec.startName || 'start', 'axis'));
  return { shapes, worst, table: { head: ['Group', ...Array.from({ length: longest }, (_, j) => `${spec.period || 'Period'} ${j}`)], rows: groups.map((g) => [g.name, ...Array.from({ length: longest }, (_, j) => (g.kept[j] == null ? '' : `${Math.round(g.kept[j] * 100)}%`))]) } };
}

export const FORMS = { strips, causes, cone, stream, lanes, days, ranges, cohorts };

function paint(parent, { tag, text: words, title, ...attrs }) {
  const el = document.createElementNS(NS, tag);
  for (const [name, value] of Object.entries(attrs)) el.setAttribute(name, value);
  if (words != null) el.textContent = words;
  if (title) { const t = document.createElementNS(NS, 'title'); t.textContent = title; el.append(t); }
  parent.append(el);
  return el;
}

function tableOf({ head, rows }, caption) {
  const table = document.createElement('table');
  table.createCaption().textContent = caption;
  const put = (row, cells, tag) => cells.forEach((cell, i) => { const el = document.createElement(i && tag === 'td' ? 'td' : 'th'); el.scope = tag === 'td' ? 'row' : 'col'; el.textContent = cell; row.append(el); });
  put(table.createTHead().insertRow(), head, 'th');
  const body = table.createTBody();
  for (const cells of rows) put(body.insertRow(), cells, 'td');
  return table;
}

export function draw(host, spec) {
  const form = FORMS[spec.form];
  if (!form) throw new Error(`no form called "${spec.form}": ${Object.keys(FORMS).join(', ')}`);
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('role', 'img');
  const data = document.createElement('div');
  data.className = 'sf-data';
  host.classList.add('sf');
  host.append(svg, data);
  let plan = null, at = null, width = 0;

  function point(i) {
    at = i;
    const mark = svg.querySelector('.sf-cursor');
    if (!plan?.cursor) return;
    if (i == null) mark.setAttribute('visibility', 'hidden');
    else { const x = plan.cursor.at(i); mark.setAttribute('x1', x); mark.setAttribute('x2', x); mark.setAttribute('visibility', 'visible'); }
    host.dispatchEvent(new CustomEvent('sauce:point', { detail: i == null ? null : { index: i, row: plan.at(i) }, bubbles: true }));
  }

  function render() {
    const W = Math.round(host.clientWidth), H = Math.round(host.clientHeight) || 280;
    if (!W) return;
    plan = form(spec, W, H);
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    svg.setAttribute('width', W);
    svg.setAttribute('height', H);
    svg.setAttribute('aria-label', spec.label || '');
    svg.replaceChildren();
    for (const shape of plan.shapes) paint(svg, shape);
    if (plan.cursor) paint(svg, { tag: 'line', class: 'sf-cursor', x1: 0, x2: 0, y1: plan.cursor.top, y2: plan.cursor.foot, visibility: 'hidden' });
    data.replaceChildren(tableOf(plan.table, spec.label || ''));
    if (at != null) point(at);
  }

  const near = (event) => clamp(Math.round(((event.clientX - svg.getBoundingClientRect().left) / plan.cursor.at(plan.cursor.count - 1)) * (plan.cursor.count - 1)), 0, plan.cursor.count - 1);
  const onMove = (event) => plan?.cursor && point(near(event));
  const onLeave = () => point(null);
  const onKey = (event) => {
    if (!plan?.cursor) return;
    const last = plan.cursor.count - 1, here = at ?? last;
    const next = { ArrowLeft: here - 1, ArrowRight: here + 1, Home: 0, End: last }[event.key];
    if (event.key === 'Escape') return point(null);
    if (next == null) return;
    event.preventDefault();
    point(clamp(next, 0, last));
  };
  render();
  if (plan?.cursor || spec.form === 'strips') {
    host.tabIndex = 0;
    host.addEventListener('pointermove', onMove);
    host.addEventListener('pointerleave', onLeave);
    host.addEventListener('keydown', onKey);
  }
  const watch = new ResizeObserver(() => { if (host.clientWidth !== width) { width = host.clientWidth; render(); } });
  watch.observe(host);
  return {
    update(next) { Object.assign(spec, next); render(); return plan; },
    get plan() { return plan; },
    destroy() { watch.disconnect(); host.removeEventListener('pointermove', onMove); host.removeEventListener('pointerleave', onLeave); host.removeEventListener('keydown', onKey); svg.remove(); data.remove(); },
  };
}
