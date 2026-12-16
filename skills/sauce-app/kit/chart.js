const NS = 'http://www.w3.org/2000/svg';

function niceStep(range, target = 5) {
  const raw = range / target, mag = 10 ** Math.floor(Math.log10(raw)), n = raw / mag;
  return (n >= 5 ? 10 : n >= 2 ? 5 : n >= 1 ? 2 : 1) * mag;
}

function svgEl(name, attrs = {}, parent) {
  const e = document.createElementNS(NS, name);
  for (const k in attrs) if (attrs[k] != null) e.setAttribute(k, attrs[k]);
  if (parent) parent.appendChild(e);
  return e;
}

const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

export function chart(host, spec) {
  host.classList.add('sa-chart');
  if (getComputedStyle(host).position === 'static') host.style.position = 'relative';
  const svg = svgEl('svg', { role: 'img', 'aria-label': spec.label || '' }, host);
  const tip = document.createElement('div');
  tip.className = 'sa-chart__tip'; tip.hidden = true;
  host.appendChild(tip);
  const hidden = document.createElement('div');
  hidden.className = 'sa-chart__data';
  const table = document.createElement('table');
  hidden.appendChild(table);
  host.appendChild(hidden);
  host.tabIndex = host.tabIndex >= 0 ? host.tabIndex : 0;
  let drawn = false, focusIndex = null, geo = null;

  function fmtY(v) { return spec.yFormat ? spec.yFormat(v) : v.toLocaleString(); }
  function fmtX(v) { return spec.xFormat ? spec.xFormat(v) : String(v); }

  function draw() {
    const W = Math.round(host.clientWidth), H = Math.round(host.clientHeight) || 280;
    if (!W) return;
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    svg.setAttribute('width', W); svg.setAttribute('height', H);
    svg.textContent = '';
    const all = spec.series.flatMap(s => s.values.filter(v => v != null));
    const yMin = spec.y?.min ?? Math.min(0, ...all), yMax0 = spec.y?.max ?? Math.max(...all, ...(spec.marks || []).map(m => m.y));
    const step = spec.y?.step || niceStep(yMax0 - yMin);
    const yMax = spec.y?.max ?? Math.ceil(yMax0 / step) * step;
    const labelW = Math.max(...[yMin, yMax].map(v => fmtY(v).length)) * 7 + 12;
    const L = labelW, R = 12, T = 16, B = 28;
    const n = spec.x.length, bars = spec.type === 'bars';
    const band = (W - L - R) / n;
    const x = i => bars ? L + band * (i + 0.5) : L + (n > 1 ? i / (n - 1) : 0.5) * (W - L - R);
    const y = v => T + (1 - (v - yMin) / (yMax - yMin)) * (H - T - B);
    geo = { x, y, n, T, B, H, W, L, R };

    for (let v = yMin; v <= yMax + 1e-9; v += step) {
      svgEl('line', { class: 'sa-chart__grid', x1: L, x2: W - R, y1: y(v), y2: y(v) }, svg);
      svgEl('text', { class: 'sa-chart__axis', x: L - 8, y: y(v) + 4, 'text-anchor': 'end' }, svg).textContent = fmtY(v);
    }
    const every = Math.max(1, Math.ceil(n / Math.floor((W - L - R) / 56)));
    spec.x.forEach((v, i) => {
      if ((n - 1 - i) % every) return;
      svgEl('text', { class: 'sa-chart__axis', x: x(i), y: H - 8, 'text-anchor': 'middle' }, svg).textContent = fmtX(v);
    });
    for (const m of spec.marks || []) {
      svgEl('line', { class: 'sa-chart__mark', x1: L, x2: W - R, y1: y(m.y), y2: y(m.y) }, svg);
      if (m.label) svgEl('text', { class: 'sa-chart__mark-label', x: L + 6, y: y(m.y) - 6 }, svg).textContent = m.label;
    }

    const ordered = [...spec.series].sort((a, b) => (a.lead ? 1 : 0) - (b.lead ? 1 : 0));
    ordered.forEach(s => {
      const cls = 'sa-chart__series' + (s.lead ? ' is-lead' : '') + (s.dashed ? ' is-dashed' : '');
      const style = !s.lead && s.trace ? `--series:var(--trace-${s.trace}, var(--ink-3))` : '';
      if (bars) {
        const w = Math.max(4, Math.min(40, band * 0.56 / spec.series.length));
        s.values.forEach((v, i) => {
          if (v == null) return;
          const off = (spec.series.indexOf(s) - (spec.series.length - 1) / 2) * (w + 2);
          const hi = spec.highlight === i && s.lead !== false;
          svgEl('rect', { class: 'sa-chart__bar' + (hi ? ' is-lead' : ''), x: x(i) + off - w / 2, y: y(Math.max(v, 0)), width: w, height: Math.abs(y(v) - y(0)), rx: Math.min(3, w / 4) }, svg);
        });
        return;
      }
      const pts = s.values.map((v, i) => v == null ? null : [x(i), y(v)]).filter(Boolean);
      if (!pts.length) return;
      const d = pts.map((p, i) => (i ? 'L' : 'M') + p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join(' ');
      if ((spec.type === 'area' || s.area) && s.lead) {
        const last = pts[pts.length - 1];
        svgEl('path', { class: 'sa-chart__area', d: `${d} L ${last[0]} ${y(Math.max(yMin, 0))} L ${pts[0][0]} ${y(Math.max(yMin, 0))} Z` }, svg);
      }
      const path = svgEl('path', { class: cls, d, style }, svg);
      if (!drawn && s.lead && spec.animate !== false && !reduced()) {
        const len = path.getTotalLength();
        path.style.strokeDasharray = len; path.style.strokeDashoffset = len;
        path.animate([{ strokeDashoffset: len }, { strokeDashoffset: 0 }], { duration: 700, easing: 'cubic-bezier(.2,.7,.2,1)', fill: 'forwards' })
          .finished.then(() => { path.style.strokeDasharray = ''; path.style.strokeDashoffset = ''; }).catch(() => {});
      }
    });

    if (spec.now != null && !bars) {
      const lead = spec.series.find(s => s.lead) || spec.series[0], v = lead.values[spec.now];
      if (v != null) {
        svgEl('line', { class: 'sa-chart__now', x1: x(spec.now), x2: x(spec.now), y1: T, y2: H - B }, svg);
        svgEl('circle', { class: 'sa-chart__ring', cx: x(spec.now), cy: y(v), r: 9 }, svg);
        svgEl('circle', { class: 'sa-chart__dot', cx: x(spec.now), cy: y(v), r: 4.5 }, svg);
      }
    }
    svgEl('line', { class: 'sa-chart__cursor', x1: 0, x2: 0, y1: T, y2: H - B, visibility: 'hidden' }, svg);
    drawn = true;
    if (focusIndex != null) readout(focusIndex);
  }

  function readout(i) {
    const cursor = svg.querySelector('.sa-chart__cursor');
    if (i == null || !geo) { tip.hidden = true; cursor?.setAttribute('visibility', 'hidden'); return; }
    focusIndex = i;
    const px = geo.x(i);
    cursor.setAttribute('x1', px); cursor.setAttribute('x2', px); cursor.setAttribute('visibility', 'visible');
    tip.innerHTML = `<b>${fmtX(spec.x[i])}</b>` + spec.series.map(s => s.values[i] == null ? '' :
      `<span><i class="${s.lead ? 'is-lead' : ''}${s.dashed ? ' is-dashed' : ''}"></i>${s.name || ''}<em>${fmtY(s.values[i])}${spec.y?.unit || ''}</em></span>`).join('');
    tip.hidden = false;
    const tw = tip.offsetWidth;
    tip.style.left = Math.min(Math.max(px - tw / 2, 0), geo.W - tw) + 'px';
    tip.style.top = '0px';
  }

  function nearest(e) {
    if (!geo) return null;
    const r = svg.getBoundingClientRect(), px = e.clientX - r.left;
    let best = 0, bd = Infinity;
    for (let i = 0; i < geo.n; i++) { const d = Math.abs(geo.x(i) - px); if (d < bd) { bd = d; best = i; } }
    return best;
  }

  function fillTable() {
    table.innerHTML = `<caption>${spec.label || ''}</caption><thead><tr><th scope="col">${spec.xName || ''}</th>${spec.series.map(s => `<th scope="col">${s.name || ''}</th>`).join('')}</tr></thead><tbody>` +
      spec.x.map((v, i) => `<tr><th scope="row">${fmtX(v)}</th>${spec.series.map(s => `<td>${s.values[i] == null ? '' : fmtY(s.values[i]) + (spec.y?.unit || '')}</td>`).join('')}</tr>`).join('') + '</tbody>';
  }

  const onMove = e => readout(nearest(e));
  const onLeave = () => { focusIndex = null; readout(null); };
  const onKey = e => {
    if (!['ArrowLeft', 'ArrowRight', 'Home', 'End', 'Escape'].includes(e.key)) return;
    e.preventDefault();
    if (e.key === 'Escape') return onLeave();
    const last = spec.x.length - 1, cur = focusIndex ?? (spec.now ?? last);
    readout(e.key === 'Home' ? 0 : e.key === 'End' ? last : Math.min(last, Math.max(0, cur + (e.key === 'ArrowRight' ? 1 : -1))));
  };
  host.addEventListener('pointermove', onMove);
  host.addEventListener('pointerleave', onLeave);
  host.addEventListener('keydown', onKey);
  host.addEventListener('blur', onLeave);

  let w = 0;
  const ro = new ResizeObserver(() => { if (host.clientWidth !== w) { w = host.clientWidth; draw(); } });
  ro.observe(host);
  fillTable();
  draw();

  return {
    update(next) { Object.assign(spec, next); fillTable(); draw(); },
    destroy() { ro.disconnect(); host.removeEventListener('pointermove', onMove); host.removeEventListener('pointerleave', onLeave); host.removeEventListener('keydown', onKey); svg.remove(); tip.remove(); hidden.remove(); }
  };
}
