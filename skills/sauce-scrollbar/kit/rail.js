const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches || document.documentElement.dataset.reduceMotion === 'true';
const forced = () => matchMedia('(forced-colors: active)').matches;

export function initRail(o = {}) {
  if (forced()) return null;
  const html = document.documentElement;
  const el = document.createElement('div');
  el.className = 'rail';
  el.dataset.skin = o.skin || 'default';
  el.setAttribute('aria-hidden', 'true');
  el.innerHTML = '<div class="rail-track"></div><span class="rail-line"></span><div class="rail-marks"></div><div class="rail-thumb"><span class="rail-grip"></span><span class="rail-head"></span></div><div class="rail-tag"><b></b><span></span></div>';
  if (o.marker) { el.querySelector('.rail-thumb').innerHTML = `<span class="rail-marker">${o.marker}</span><span class="rail-head"></span>`; el.dataset.marker = ''; }
  if (o.phone) el.dataset.phone = o.phone;
  for (const c of o.parts || []) { const p = document.createElement('div'); p.className = c; el.prepend(p); }
  if (o.end !== false) { const e = document.createElement('div'); e.className = 'rail-end'; el.append(e); }
  document.body.append(el);
  html.classList.add('has-rail');
  const track = el.querySelector('.rail-track'), thumb = el.querySelector('.rail-thumb');
  const marksBox = el.querySelector('.rail-marks'), tagB = el.querySelector('.rail-tag b'), tagS = el.querySelector('.rail-tag span');
  const minThumb = o.minThumb ?? 44, idleMs = o.idle ?? 1200;
  let marks = [], H = 1, docH = 1, viewH = 1, thumbH = 44, y = 0, vy = 0, target = 0, raf = 0, hideT = 0, drag = null, lastP = -1;

  const header = o.header === false ? null : document.querySelector(o.header || '[data-nav]');
  let topNow = '';
  function avoidHeader() {
    if (!header) return false;
    const cs = getComputedStyle(header), pos = cs.position;
    let t = 0, reserve = 0, floor = 0;
    const extra = parseFloat(cs.getPropertyValue('--nav-extra')) || 0;
    const below = Math.max(0, Math.round(header.getBoundingClientRect().bottom + extra));
    const row = Math.max(0, Math.round((parseFloat(cs.top) || 0) + header.offsetHeight + extra));
    if (pos === 'fixed' && o.lane !== false && !matchMedia('(pointer: coarse), (max-width: 760px)').matches) { reserve = el.offsetWidth || 22; floor = row && row + 8; }
    else if (pos === 'fixed' || pos === 'sticky') t = below;
    const key = t + ':' + reserve + ':' + floor;
    if (key !== topNow) {
      topNow = key;
      el.style.setProperty('--rail-top', t + 'px');
      el.style.setProperty('--tag-floor', floor + 'px');
      html.style.setProperty('--rail-reserve', reserve + 'px');
      return true;
    }
    return false;
  }
  if (header) header.addEventListener('transitionend', () => { if (avoidHeader()) measure(); });

  function measure() {
    avoidHeader();
    viewH = innerHeight;
    docH = Math.max(document.documentElement.scrollHeight, viewH + 1);
    H = el.clientHeight || viewH;
    const fixed = parseFloat(getComputedStyle(el).getPropertyValue('--rail-thumb-size'));
    thumbH = fixed > 0 ? fixed : Math.max(minThumb, Math.round(H * viewH / docH));
    el.style.setProperty('--rail-thumb-h', thumbH + 'px');
    el.toggleAttribute('data-short', docH <= viewH + 4);
    marksBox.textContent = '';
    marks = [...document.querySelectorAll(o.marks || '[data-rail-label]')].map(s => {
      const top = s.getBoundingClientRect().top + scrollY;
      const label = s.dataset.railLabel || (s.querySelector('h1, h2, h3') || {}).textContent || '';
      const m = document.createElement('span');
      m.className = 'rail-mark';
      const at = Math.min(1, top / Math.max(1, docH - viewH));
      m.style.setProperty('--at', at.toFixed(4));
      m.dataset.label = label.trim();
      marksBox.append(m);
      return { el: m, at, top, label: label.trim() };
    });
    onScroll();
  }

  const progress = () => Math.min(1, Math.max(0, scrollY / Math.max(1, docH - viewH)));

  function current(p) {
    let c = null;
    for (const m of marks) if (m.top <= scrollY + viewH * 0.35) c = m;
    return c;
  }

  function show() {
    el.setAttribute('data-active', '');
    clearTimeout(hideT);
    hideT = setTimeout(() => { if (!drag && !el.matches(':hover')) el.removeAttribute('data-active'); }, idleMs);
  }

  const TOKENS = ['--bg', '--bg-2', '--bg-3', '--ink', '--ink-2', '--ink-3', '--rule', '--rule-soft', '--accent', '--accent-ink', '--on-accent'];
  let painted = '';
  function tint() {
    if (o.tint === false) return;
    const x = Math.max(0, el.getBoundingClientRect().left - 2), at = document.elementsFromPoint(x, innerHeight / 2).find(n => !el.contains(n) && !(header && header.contains(n)));
    const from = at && at.closest('section, footer, header, main, [data-ground]') || document.body;
    const cs = getComputedStyle(from);
    const values = TOKENS.map(t => cs.getPropertyValue(t).trim());
    const key = values.join('|');
    if (key === painted) return;
    painted = key;
    TOKENS.forEach((t, i) => { if (values[i]) el.style.setProperty(t, values[i]); else el.style.removeProperty(t); });
  }

  function onScroll() {
    if (avoidHeader()) { measure(); return; }
    tint();
    const p = progress();
    target = p * (H - thumbH);
    if (p !== lastP) {
      lastP = p;
      el.style.setProperty('--rail-progress', p.toFixed(4));
      el.toggleAttribute('data-at-end', p >= 0.995);
      marks.forEach(m => m.el.classList.toggle('past', m.at <= p + 0.001));
      const c = current(p);
      tagB.textContent = c ? c.label : '';
      tagS.textContent = Math.round(p * 100) + '%';
      el.toggleAttribute('data-has-label', !!c);
      show();
    }
    kick();
  }

  function kick() { if (!raf) raf = requestAnimationFrame(frame); }
  let last = 0;
  function frame(now) {
    raf = 0;
    const dt = Math.min(0.05, Math.max(0, (now - (last || now)) / 1000)); last = now;
    const mode = reduced() || drag ? 'none' : (o.follow || 'ease');
    if (mode === 'none') { y = target; vy = 0; }
    else if (mode === 'spring') { const k = 220, c = 18; vy += (k * (target - y) - c * vy) * dt; y += vy * dt; }
    else y += (target - y) * (1 - Math.exp(-18 * dt));
    el.style.setProperty('--rail-thumb-y', y.toFixed(2) + 'px');
    el.style.setProperty('--rail-swing', (mode === 'spring' ? Math.max(-12, Math.min(12, vy * 0.02)) : 0).toFixed(2) + 'deg');
    if (o.roll) el.style.setProperty('--rail-roll', (y / (Math.PI * Math.max(8, thumbH)) * 360).toFixed(1) + 'deg');
    if (Math.abs(target - y) > 0.3 || Math.abs(vy) > 0.5) raf = requestAnimationFrame(frame); else last = 0;
  }

  const toScroll = py => (py / Math.max(1, H - thumbH)) * (docH - viewH);
  thumb.addEventListener('pointerdown', e => {
    e.preventDefault();
    drag = { start: e.clientY, from: y, id: e.pointerId };
    thumb.setPointerCapture(e.pointerId);
    el.setAttribute('data-drag', '');
    show();
  });
  thumb.addEventListener('pointermove', e => {
    if (!drag || e.pointerId !== drag.id) return;
    const ny = Math.max(0, Math.min(H - thumbH, drag.from + e.clientY - drag.start));
    scrollTo({ top: toScroll(ny), behavior: 'instant' });
  });
  const endDrag = e => { if (!drag || e.pointerId !== drag.id) return; drag = null; el.removeAttribute('data-drag'); show(); };
  thumb.addEventListener('pointerup', endDrag);
  thumb.addEventListener('pointercancel', endDrag);
  track.addEventListener('click', e => {
    const r = el.getBoundingClientRect();
    scrollTo({ top: toScroll(Math.max(0, Math.min(H - thumbH, e.clientY - r.top - thumbH / 2))), behavior: reduced() ? 'auto' : 'smooth' });
  });
  marksBox.addEventListener('click', e => {
    const m = marks.find(x => x.el === e.target);
    if (m) scrollTo({ top: Math.max(0, m.top - 72), behavior: reduced() ? 'auto' : 'smooth' });
  });
  el.addEventListener('pointerenter', show);
  el.addEventListener('pointerleave', show);

  addEventListener('scroll', onScroll, { passive: true });
  addEventListener('resize', measure);
  const ro = new ResizeObserver(() => measure());
  ro.observe(document.body);
  (document.fonts ? document.fonts.ready : Promise.resolve()).then(measure);
  measure();

  return {
    el, measure, tint,
    skin(id) { el.dataset.skin = id; measure(); },
    destroy() {
      removeEventListener('scroll', onScroll); removeEventListener('resize', measure); ro.disconnect();
      cancelAnimationFrame(raf); el.remove(); html.classList.remove('has-rail'); html.style.removeProperty('--rail-reserve');
    },
  };
}

export function initStrip(el) {
  if (forced() || el.dataset.stripReady) return null;
  el.dataset.stripReady = '1';
  const bar = document.createElement('div');
  bar.className = 'strip-bar';
  bar.setAttribute('aria-hidden', 'true');
  bar.innerHTML = '<span class="strip-thumb"></span>';
  el.after(bar);
  const th = bar.firstChild;
  let drag = null;
  const update = () => {
    const max = el.scrollWidth - el.clientWidth;
    bar.hidden = max <= 1;
    const w = el.clientWidth / el.scrollWidth;
    bar.style.setProperty('--strip-w', (w * 100).toFixed(2) + '%');
    bar.style.setProperty('--strip-x', ((max > 0 ? el.scrollLeft / max : 0) * (1 - w) * 100).toFixed(2) + '%');
    el.toggleAttribute('data-start', el.scrollLeft <= 1);
    el.toggleAttribute('data-end', el.scrollLeft >= max - 1);
  };
  el.addEventListener('scroll', update, { passive: true });
  new ResizeObserver(update).observe(el);
  th.addEventListener('pointerdown', e => { e.preventDefault(); drag = { x: e.clientX, from: el.scrollLeft, id: e.pointerId }; th.setPointerCapture(e.pointerId); });
  th.addEventListener('pointermove', e => {
    if (!drag || e.pointerId !== drag.id) return;
    const ratio = el.scrollWidth / bar.clientWidth;
    el.scrollLeft = drag.from + (e.clientX - drag.x) * ratio;
  });
  th.addEventListener('pointerup', () => { drag = null; });
  bar.addEventListener('click', e => {
    if (e.target === th) return;
    const r = bar.getBoundingClientRect();
    el.scrollTo({ left: ((e.clientX - r.left) / r.width) * el.scrollWidth - el.clientWidth / 2, behavior: reduced() ? 'auto' : 'smooth' });
  });
  update();
  return { bar, update };
}
