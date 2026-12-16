import { initRail } from './rail.js';

const html = document.documentElement;
const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches || html.dataset.reduceMotion === 'true';
const forced = () => matchMedia('(forced-colors: active)').matches;
const coarse = () => matchMedia('(pointer: coarse), (max-width: 760px)').matches;
const clamp01 = v => Math.min(1, Math.max(0, v));
const SVGNS = 'http://www.w3.org/2000/svg';
const svg = (tag, attrs, parent) => {
  const n = document.createElementNS(SVGNS, tag);
  for (const k in attrs || {}) n.setAttribute(k, attrs[k]);
  if (parent) parent.append(n);
  return n;
};
const box = (cls, parent, tag = 'div') => { const n = document.createElement(tag); n.className = cls; if (parent) parent.append(n); return n; };

export const SCROLL_TYPES = ['rail', 'line', 'segments', 'fill', 'map', 'dial', 'walker'];

export function initScrollbar(o = {}) {
  const type = o.type || 'rail';
  if (type === 'rail') return initRail(o);
  const make = TYPES[type];
  if (!make) throw new Error(`sauce-scrollbar: unknown type "${type}" (${SCROLL_TYPES.join(', ')})`);
  if (forced()) return null;

  const el = box('sbar');
  el.dataset.type = type;
  el.dataset.skin = o.skin || 'default';
  el.setAttribute('aria-hidden', 'true');
  const tag = box('sbar-tag'), tagB = box('', tag, 'b'), tagS = box('', tag, 'span');
  const header = o.header === false ? null : document.querySelector(o.header || '[data-nav]');
  const S = { p: 0, max: 1, docH: 1, viewH: 1, top: -1, marks: [], cur: null, vel: 0 };
  let hideT = 0, raf = 0, lastT = 0, lastY = scrollY, lastScrollT = 0, lastP = -1, view = null;

  function show() {
    el.setAttribute('data-active', '');
    clearTimeout(hideT);
    hideT = setTimeout(() => {
      if (!el.hasAttribute('data-drag') && !el.hasAttribute('data-open') && !el.matches(':hover')) el.removeAttribute('data-active');
    }, o.idle ?? (type === 'dial' ? 2400 : 1200));
  }

  function drag(target, h) {
    let d = null;
    target.addEventListener('pointerdown', e => {
      if (e.button !== 0) return;
      e.preventDefault();
      e.stopPropagation();
      d = { id: e.pointerId, x: e.clientX, y: e.clientY, moved: false };
      target.setPointerCapture(e.pointerId);
      el.setAttribute('data-drag', '');
      show();
      h.down?.(e, d);
    });
    target.addEventListener('pointermove', e => {
      if (!d || e.pointerId !== d.id) return;
      if (Math.abs(e.clientX - d.x) + Math.abs(e.clientY - d.y) > 4) d.moved = true;
      h.move?.(e, d);
    });
    const end = e => {
      if (!d || e.pointerId !== d.id) return;
      const was = d; d = null;
      el.removeAttribute('data-drag');
      show();
      if (e.type === 'pointerup' && !was.moved) h.tap?.(e, was);
    };
    target.addEventListener('pointerup', end);
    target.addEventListener('pointercancel', end);
  }

  const core = {
    el, o, S, reduced, show, drag,
    scrub(p) { scrollTo({ top: clamp01(p) * S.max, behavior: 'instant' }); },
    glide(p) { scrollTo({ top: clamp01(p) * S.max, behavior: reduced() ? 'instant' : 'smooth' }); },
    goto(m) { const hb = header ? Math.max(0, header.getBoundingClientRect().bottom) : 0; scrollTo({ top: Math.max(0, m.top - hb - 16), behavior: reduced() ? 'instant' : 'smooth' }); },
    markAt(p) { let c = null; for (const m of S.marks) if (m.at <= p + 1e-4) c = m; return c; },
    label(text, p) {
      tagB.textContent = text || '';
      tagS.textContent = Math.round(p * 100) + '%';
      el.toggleAttribute('data-has-label', !!text);
    },
    kick,
  };

  const LANE = new Set(['segments', 'fill', 'walker']);
  function place() {
    let t = 0, reserve = 0, floor = 0;
    if (header) {
      const cs = getComputedStyle(header), pos = cs.position;
      const below = Math.max(0, Math.round(header.getBoundingClientRect().bottom + (parseFloat(cs.getPropertyValue('--nav-extra')) || 0)));
      if (pos === 'fixed' && LANE.has(type) && o.lane !== false && !coarse()) { reserve = el.offsetWidth || 24; floor = below && below + 8; }
      else if (pos === 'fixed' || pos === 'sticky') t = below;
      else if (below > 0) floor = below + 8;
    }
    if (header && floor !== S.floor) { S.floor = floor; el.style.setProperty('--tag-floor', floor + 'px'); }
    const key = t + ':' + reserve;
    if (key === S.key) return false;
    S.key = key; S.top = t;
    if (header) { el.style.setProperty('--sb-top', t + 'px'); html.style.setProperty('--rail-reserve', reserve + 'px'); }
    return true;
  }

  function measure() {
    place();
    S.viewH = innerHeight;
    S.docH = Math.max(html.scrollHeight, S.viewH + 1);
    S.max = Math.max(1, S.docH - S.viewH);
    S.marks = [...document.querySelectorAll(o.marks || '[data-rail-label]')]
      .filter(n => !n.closest('.sbar, .rail'))
      .map(n => {
        const top = n.getBoundingClientRect().top + scrollY;
        const label = (n.dataset.railLabel || (n.querySelector('h1, h2, h3') || {}).textContent || '').trim();
        return { node: n, top, label, at: clamp01((top - S.viewH * 0.35) / S.max) };
      })
      .sort((a, b) => a.top - b.top);
    S.marks.forEach((m, i, a) => { m.i = i; m.a = i ? m.at : 0; m.b = i < a.length - 1 ? a[i + 1].at : 1; });
    el.toggleAttribute('data-short', S.docH <= S.viewH + 4);
    view.measure?.();
    lastP = -1;
    onScroll();
  }

  function onScroll() {
    if (place()) { measure(); return; }
    const now = performance.now();
    if (lastScrollT) S.vel = (scrollY - lastY) / Math.max(8, now - lastScrollT) * 1000;
    lastY = scrollY; lastScrollT = now;
    const p = clamp01(scrollY / S.max);
    S.p = p;
    if (p !== lastP) {
      lastP = p;
      el.style.setProperty('--sb-progress', p.toFixed(4));
      el.toggleAttribute('data-at-end', p >= 0.995);
      S.cur = core.markAt(p);
      if (!el.hasAttribute('data-hover')) core.label(S.cur && S.cur.label, p);
      view.update(p);
      show();
    }
    kick();
  }

  function kick() { if (!raf && view.frame) raf = requestAnimationFrame(frame); }
  function frame(now) {
    raf = 0;
    const dt = Math.min(0.05, Math.max(0, (now - (lastT || now)) / 1000)); lastT = now;
    if (performance.now() - lastScrollT > 100) S.vel = 0;
    if (view.frame(dt, reduced())) raf = requestAnimationFrame(frame); else lastT = 0;
  }

  view = make(core);
  el.append(tag);
  document.body.append(el);
  html.classList.add('has-rail');
  el.addEventListener('pointerenter', show);
  el.addEventListener('pointerleave', show);
  if (header) header.addEventListener('transitionend', () => { if (place()) measure(); });
  addEventListener('scroll', onScroll, { passive: true });
  addEventListener('resize', measure);
  const ro = new ResizeObserver(() => measure());
  ro.observe(document.body);
  (document.fonts ? document.fonts.ready : Promise.resolve()).then(measure);
  measure();

  return {
    el, measure,
    skin(id) { el.dataset.skin = id; measure(); view.recolour?.(); },
    destroy() {
      removeEventListener('scroll', onScroll); removeEventListener('resize', measure); ro.disconnect();
      cancelAnimationFrame(raf); clearTimeout(hideT); view.destroy?.(); el.remove(); html.classList.remove('has-rail'); html.style.removeProperty('--rail-reserve');
    },
  };
}

function hoverTag(c, target, pAt, place) {
  target.addEventListener('pointermove', e => {
    const p = pAt(e);
    c.el.setAttribute('data-hover', '');
    place(e, p);
    const m = c.markAt(p);
    c.label(m && m.label, p);
  });
  target.addEventListener('pointerleave', () => {
    if (c.el.hasAttribute('data-drag')) return;
    c.el.removeAttribute('data-hover');
    place(null, c.S.p);
    c.label(c.S.cur && c.S.cur.label, c.S.p);
  });
}

function line(c) {
  const { el, S } = c;
  const bar = box('sb-line', el), fillEl = box('sb-line-fill', bar), ticks = box('sb-ticks', bar);
  const pAt = e => { const r = bar.getBoundingClientRect(); return clamp01((e.clientX - r.left) / Math.max(1, r.width)); };
  c.drag(el, { down: e => c.scrub(pAt(e)), move: e => c.scrub(pAt(e)) });
  hoverTag(c, el, pAt, (e, p) => e ? el.style.setProperty('--tag-p', p.toFixed(4)) : el.style.removeProperty('--tag-p'));
  return {
    measure() {
      ticks.textContent = '';
      for (const m of S.marks) { m.tick = box('sb-tick', ticks, 'span'); m.tick.style.setProperty('--at', m.at.toFixed(4)); }
    },
    update(p) { for (const m of S.marks) m.tick.classList.toggle('past', m.at <= p + 1e-4); },
  };
}

function segments(c) {
  const { el, S } = c;
  const col = box('sb-segs', el);
  let segs = [];
  const hit = e => {
    let best = null, bd = Infinity;
    for (const s of segs) {
      const r = s.node.getBoundingClientRect();
      const d = e.clientY < r.top ? r.top - e.clientY : e.clientY > r.bottom ? e.clientY - r.bottom : 0;
      if (d < bd) { bd = d; best = { s, r }; }
    }
    return best;
  };
  const pAt = e => {
    const h = hit(e);
    if (!h) return clamp01((e.clientY - el.getBoundingClientRect().top) / Math.max(1, el.clientHeight));
    return h.s.a + clamp01((e.clientY - h.r.top) / Math.max(1, h.r.height)) * (h.s.b - h.s.a);
  };
  const tagAt = s => {
    if (!s) return;
    const r = s.node.getBoundingClientRect(), top = el.getBoundingClientRect().top;
    el.style.setProperty('--tag-y', (r.top + r.height / 2 - top).toFixed(1) + 'px');
  };
  c.drag(el, { down: e => c.scrub(pAt(e)), move: e => c.scrub(pAt(e)) });
  hoverTag(c, el, pAt, e => tagAt(e ? (hit(e) || {}).s : segs.find(s => s.node.classList.contains('now'))));
  return {
    measure() {
      col.textContent = '';
      const list = S.marks.length ? S.marks : [{ a: 0, b: 1, label: '' }];
      segs = list.map(m => {
        const node = box('sb-seg', col, 'span');
        box('', node, 'i');
        node.style.setProperty('--span', (Math.max(0.0001, m.b - m.a) * 100).toFixed(3));
        return { node, a: m.a, b: m.b, label: m.label };
      });
    },
    update(p) {
      let now = null;
      segs.forEach((s, i) => {
        const last = i === segs.length - 1;
        const f = s.b > s.a ? clamp01((p - s.a) / (s.b - s.a)) : (p >= s.a ? 1 : 0);
        s.node.style.setProperty('--f', f.toFixed(4));
        const isNow = p >= s.a && (p < s.b || last);
        s.node.classList.toggle('now', isNow);
        s.node.classList.toggle('past', p >= s.b && !isNow);
        if (isNow) now = s;
      });
      if (!el.hasAttribute('data-hover')) tagAt(now);
    },
  };
}

function fill(c) {
  const { el, S, o } = c;
  el.dataset.front = o.front || 'drip';
  const tube = box('sb-tube', el), ink = box('sb-ink', tube), notches = box('sb-notches', tube);
  box('sb-drip', tube);
  let len = 0, v = 0;
  const pAt = e => { const r = tube.getBoundingClientRect(); return clamp01((e.clientY - r.top) / Math.max(1, r.height)); };
  c.drag(el, { down: e => c.scrub(pAt(e)), move: e => c.scrub(pAt(e)) });
  const tagTo = p => el.style.setProperty('--tag-y', (tube.offsetTop + p * tube.clientHeight).toFixed(1) + 'px');
  hoverTag(c, el, pAt, (e, p) => tagTo(p));
  return {
    measure() {
      notches.textContent = '';
      for (const m of S.marks) { m.notch = box('sb-notch', notches, 'span'); m.notch.style.setProperty('--at', m.at.toFixed(4)); }
    },
    update(p) {
      el.style.setProperty('--ink-y', (p * tube.clientHeight).toFixed(1) + 'px');
      if (!el.hasAttribute('data-hover')) tagTo(p);
      for (const m of S.marks) m.notch.classList.toggle('past', m.at <= p + 1e-4);
    },
    frame(dt, still) {
      const target = still || el.dataset.front !== 'drip' ? 0 : Math.min(46, Math.max(0, S.vel * 0.018));
      if (still) { len = 0; v = 0; }
      else { v += (170 * (target - len) - 11 * v) * dt; len += v * dt; }
      el.style.setProperty('--drip', Math.max(0, len).toFixed(1) + 'px');
      return S.vel !== 0 || Math.abs(target - len) > 0.2 || Math.abs(v) > 0.5;
    },
  };
}

function map(c) {
  const { el, S, o } = c;
  const spine = box('sb-spine', el), sheet = box('sb-sheet', el);
  const canvas = box('sb-map', sheet, 'canvas'), ctx = canvas.getContext('2d');
  const frameEl = box('sb-frame', el);
  let sy = 1, dirty = true;
  const sel = o.select || 'h1, h2, h3, h4, p, li, blockquote, figcaption, dt, dd, pre, td, img, video, canvas, picture, button, .button, [data-map]';
  const skip = '.sbar, .rail, [data-nav], [data-nav-sheet], dialog';

  function draw() {
    dirty = false;
    const W = canvas.clientWidth, H = el.clientHeight;
    if (!W || !H) { dirty = true; return; }
    const dpr = Math.min(2, devicePixelRatio || 1);
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);
    const cs = getComputedStyle(el);
    const tok = (n, f) => cs.getPropertyValue(n).trim() || f;
    const ink = tok('--ink', '#111'), accent = tok('--sb-ink', tok('--accent', '#c00')), rule = tok('--rule-soft', '#ccc');
    const docW = Math.max(1, html.clientWidth), sx = (W - 8) / docW, ox = 4;
    const rect = (x, y, w, h, color, a) => { ctx.globalAlpha = a; ctx.fillStyle = color; ctx.fillRect(ox + x * sx, y * sy, Math.max(1, w * sx), Math.max(1, h * sy)); };
    ctx.globalAlpha = 1; ctx.fillStyle = rule;
    for (const m of S.marks) ctx.fillRect(0, Math.round(m.top * sy), W, 1);
    const range = document.createRange();
    for (const n of document.querySelectorAll(sel)) {
      if (n.closest(skip)) continue;
      const b = n.getBoundingClientRect();
      if (b.width < 2 || b.height < 2) continue;
      const y = b.top + scrollY, t = n.tagName;
      if (/^H[1-4]$/.test(t)) {
        range.selectNodeContents(n);
        const tb = range.getBoundingClientRect();
        rect(tb.left, y, tb.width || b.width, b.height * 0.8, ink, 0.9);
      } else if (/^(IMG|VIDEO|CANVAS|PICTURE)$/.test(t) || n.hasAttribute('data-map')) {
        if (b.width < 40 || b.height < 40) continue;
        rect(b.left, y, b.width, b.height, ink, 0.22);
      } else if (t === 'BUTTON' || n.classList.contains('button')) {
        rect(b.left, y, b.width, b.height, accent, 0.9);
      } else {
        range.selectNodeContents(n);
        const tb = range.getBoundingClientRect();
        rect(tb.width ? tb.left : b.left, y, tb.width || b.width, b.height, ink, 0.16);
      }
    }
    ctx.globalAlpha = 1;
  }
  const redraw = () => { dirty = true; if (el.matches(':hover') || el.hasAttribute('data-drag') || el.hasAttribute('data-open')) draw(); };
  el.addEventListener('pointerenter', () => { if (dirty) draw(); });
  const mo = new MutationObserver(redraw);
  mo.observe(html, { attributes: true, attributeFilter: ['class', 'data-theme', 'style'] });
  const mq = matchMedia('(prefers-color-scheme: dark)');
  mq.addEventListener('change', redraw);

  const yToScroll = e => (e.clientY - el.getBoundingClientRect().top) / sy;
  c.drag(frameEl, { down: (e, d) => { d.s0 = scrollY; }, move: (e, d) => scrollTo({ top: d.s0 + (e.clientY - d.y) / sy, behavior: 'instant' }) });
  c.drag(el, {
    move: e => scrollTo({ top: yToScroll(e) - S.viewH / 2, behavior: 'instant' }),
    tap: e => scrollTo({ top: Math.max(0, yToScroll(e) - S.viewH / 2), behavior: c.reduced() ? 'instant' : 'smooth' }),
  });
  hoverTag(c, el, e => clamp01((yToScroll(e) - S.viewH / 2) / S.max), e => {
    if (e) el.style.setProperty('--tag-y', (e.clientY - el.getBoundingClientRect().top).toFixed(1) + 'px');
    else el.style.removeProperty('--tag-y');
  });

  return {
    measure() {
      sy = el.clientHeight / S.docH;
      spine.textContent = '';
      for (const m of S.marks) { m.tick = box('', spine, 'i'); m.tick.style.setProperty('--y', (m.top * sy).toFixed(1) + 'px'); }
      el.style.setProperty('--frame-h', (S.viewH * sy).toFixed(1) + 'px');
      redraw();
    },
    update(p) {
      el.style.setProperty('--frame-y', (p * S.max * sy).toFixed(1) + 'px');
      for (const m of S.marks) m.tick.classList.toggle('past', m.at <= p + 1e-4);
    },
    recolour: redraw,
    destroy() { mo.disconnect(); mq.removeEventListener('change', redraw); },
  };
}

function dial(c) {
  const { el, S } = c;
  const SWEEP = 300, START = -150;
  const face = box('sb-dial', el);
  const s = svg('svg', { viewBox: '-50 -50 100 100', class: 'sb-dial-svg' }, face);
  const turn = `rotate(${START - 90})`;
  svg('circle', { r: 40, pathLength: 360, transform: turn, class: 'sb-dial-track', 'stroke-dasharray': `${SWEEP} 360` }, s);
  const arc = svg('circle', { r: 40, pathLength: 360, transform: turn, class: 'sb-dial-arc', 'stroke-dasharray': `0 360` }, s);
  const ticks = svg('g', { class: 'sb-dial-ticks' }, s);
  for (const a of [START, START + SWEEP]) svg('line', { x1: 0, y1: -47, x2: 0, y2: -33, transform: `rotate(${a})`, class: 'sb-dial-stop' }, s);
  const knob = svg('g', { class: 'sb-dial-knob' }, s);
  svg('circle', { cx: 0, cy: -40, r: 6 }, knob);
  const pct = box('sb-dial-pct', face, 'span');
  const list = box('sb-dial-list', el);
  let items = [];

  const angleP = e => {
    const r = face.getBoundingClientRect();
    const a = Math.atan2(e.clientX - (r.left + r.width / 2), -(e.clientY - (r.top + r.height / 2))) * 180 / Math.PI;
    return clamp01((a - START) / SWEEP);
  };
  const inCentre = e => {
    const r = face.getBoundingClientRect();
    return Math.hypot(e.clientX - (r.left + r.width / 2), e.clientY - (r.top + r.height / 2)) < r.width * 0.3;
  };
  const open = on => { el.toggleAttribute('data-open', on); c.show(); };
  c.drag(face, {
    down: (e, d) => { d.p = S.p; },
    move: (e, d) => {
      if (!d.moved) return;
      let p = angleP(e);
      if (d.p > 0.75 && p < 0.25) p = 1;
      else if (d.p < 0.25 && p > 0.75) p = 0;
      d.p = p;
      c.scrub(p);
    },
    tap: e => { if (inCentre(e) || !S.marks.length) open(!el.hasAttribute('data-open')); else c.glide(angleP(e)); },
  });
  list.addEventListener('pointerdown', e => e.stopPropagation());
  list.addEventListener('click', e => {
    const it = items.find(x => x.node === e.target.closest('.sb-dial-item'));
    if (it) { c.goto(it.m); open(false); }
  });
  const outside = e => { if (el.hasAttribute('data-open') && !el.contains(e.target)) open(false); };
  const esc = e => { if (e.key === 'Escape' && el.hasAttribute('data-open')) open(false); };
  document.addEventListener('pointerdown', outside);
  document.addEventListener('keydown', esc);

  return {
    measure() {
      ticks.textContent = '';
      list.textContent = '';
      items = S.marks.map(m => {
        m.tick = svg('line', { x1: 0, y1: -46, x2: 0, y2: -35, transform: `rotate(${(START + m.at * SWEEP).toFixed(2)})` }, ticks);
        const node = box('sb-dial-item', list, 'span');
        box('', node, 'b').textContent = m.label;
        box('', node, 'span').textContent = Math.round(m.at * 100) + '%';
        return { node, m };
      });
    },
    update(p) {
      arc.setAttribute('stroke-dasharray', `${(p * SWEEP).toFixed(2)} 360`);
      knob.setAttribute('transform', `rotate(${(START + p * SWEEP).toFixed(2)})`);
      pct.textContent = Math.round(p * 100);
      for (const m of S.marks) m.tick.classList.toggle('past', m.at <= p + 1e-4);
      for (const it of items) it.node.classList.toggle('now', it.m === S.cur);
    },
    destroy() { document.removeEventListener('pointerdown', outside); document.removeEventListener('keydown', esc); },
  };
}

const GLYPHS = {
  pin: '<circle r="7.5" class="g-ring"/><circle r="3.2" class="g-dot"/>',
  steps: '<ellipse cx="-2.8" cy="2.6" rx="2.3" ry="3.6" class="g-body"/><ellipse cx="2.8" cy="-2.6" rx="2.3" ry="3.6" class="g-body"/>',
  tram: '<rect x="-6" y="-11" width="12" height="22" rx="3.5" class="g-body"/><rect x="-4" y="5" width="8" height="3.4" rx="1" class="g-glass"/><rect x="-6" y="-1.5" width="12" height="2.6" class="g-stripe"/>',
};
const TURNS = { pin: false, steps: true, tram: true };

function walker(c) {
  const { el, S, o } = c;
  const kind = o.walker || 'pin', shape = o.path || 'straight';
  el.dataset.walker = GLYPHS[kind] ? kind : 'custom';
  el.dataset.path = shape;
  const s = svg('svg', { class: 'sb-walk' }, el);
  const todo = svg('path', { class: 'sb-path' }, s);
  const done = svg('path', { class: 'sb-path-done' }, s);
  const printsG = svg('g', { class: 'sb-prints' }, s);
  const stops = svg('g', { class: 'sb-stops' }, s);
  const who = svg('g', { class: 'sb-walker' }, s);
  who.innerHTML = `<g class="sb-glyph">${GLYPHS[kind] || kind}</g>`;
  const turns = o.turn ?? TURNS[kind] ?? true;
  const slim = () => W < 20;
  let pts = [], lens = [], L = 1, pad = 14, step = 3, cur = 0, target = 0, prints = [], shown = 0, W = 0, H = 0;

  function xAt(y) {
    const cx = W / 2, A = W * (slim() ? 0.18 : 0.27);
    if (shape === 'metro') {
      const P = 150, gap = Math.round(A * 1.8), t = y % P, k = Math.floor(y / P) % 2;
      const from = k ? cx + A * 0.9 : cx - A * 0.9, to = k ? cx - A * 0.9 : cx + A * 0.9;
      return t < P - gap ? from : from + (to - from) * (t - (P - gap)) / gap;
    }
    if (shape === 'switchback') { const t = (y / 110) % 1; return cx + A * 1.15 * (t < 0.5 ? t * 4 - 1 : 3 - t * 4); }
    if (shape === 'meander') return cx + A * Math.sin(y / 150 * Math.PI * 2) * (0.65 + 0.35 * Math.sin(y / 430 + 1));
    return cx;
  }
  function at(len) {
    let lo = 0, hi = lens.length - 1;
    while (hi - lo > 1) { const mid = (lo + hi) >> 1; if (lens[mid] < len) lo = mid; else hi = mid; }
    const seg = lens[hi] - lens[lo] || 1, f = clamp01((len - lens[lo]) / seg);
    const [x0, y0] = pts[lo], [x1, y1] = pts[hi];
    return { x: x0 + (x1 - x0) * f, y: y0 + (y1 - y0) * f, deg: Math.atan2(-(x1 - x0), y1 - y0) * 180 / Math.PI };
  }
  function lenAtY(y) {
    const i = (y - pad) / step;
    if (i <= 0) return 0;
    if (i >= pts.length - 1) return L;
    const k = Math.floor(i);
    return lens[k] + (lens[k + 1] - lens[k]) * (i - k);
  }
  function build() {
    W = el.clientWidth; H = el.clientHeight;
    if (!W || !H) return;
    s.setAttribute('viewBox', `0 0 ${W} ${H}`);
    pts = [];
    for (let y = pad; y <= H - pad; y += step) pts.push([xAt(y), y]);
    if (shape === 'switchback')
      pts = pts.map((p, i) => { let sx = 0, n = 0; for (let j = i - 4; j <= i + 4; j++) if (pts[j]) { sx += pts[j][0]; n++; } return [sx / n, p[1]]; });
    lens = [0];
    for (let i = 1; i < pts.length; i++) lens.push(lens[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
    L = lens[lens.length - 1] || 1;
    const d = 'M' + pts.map(p => p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join('L');
    todo.setAttribute('d', d); done.setAttribute('d', d);
    printsG.textContent = ''; prints = []; shown = 0;
    if (kind === 'steps') {
      for (let l = 9, k = 0; l < L; l += 10, k++) {
        const q = at(l), side = k % 2 ? 1 : -1, r = q.deg * Math.PI / 180;
        const gap = slim() ? 2 : 3, x = q.x + Math.cos(r) * gap * side, y = q.y + Math.sin(r) * gap * side;
        const e = svg('ellipse', { cx: 0, cy: 0, rx: 1.7, ry: 2.6, transform: `translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${q.deg.toFixed(1)})`, visibility: 'hidden' }, printsG);
        prints.push({ l, e });
      }
    }
    stops.textContent = '';
    for (const m of S.marks) {
      const q = at(m.at * L);
      m.stop = svg('circle', { cx: q.x.toFixed(1), cy: q.y.toFixed(1), r: shape === 'metro' ? 4.5 : 3.5 }, stops);
    }
  }
  function place(len) {
    const q = at(len);
    who.setAttribute('transform', `translate(${q.x.toFixed(2)} ${q.y.toFixed(2)})` + (turns ? ` rotate(${q.deg.toFixed(1)})` : ''));
    done.setAttribute('stroke-dasharray', `${len.toFixed(1)} ${(L + 10).toFixed(0)}`);
    el.style.setProperty('--walker-y', q.y.toFixed(1) + 'px');
    let n = 0;
    while (n < prints.length && prints[n].l <= len - 8) n++;
    for (let i = Math.min(n, shown); i < Math.max(n, shown); i++) prints[i].e.setAttribute('visibility', i < n ? 'visible' : 'hidden');
    shown = n;
  }
  const pAt = e => clamp01(lenAtY(e.clientY - el.getBoundingClientRect().top) / L);
  c.drag(el, { down: e => c.scrub(pAt(e)), move: e => c.scrub(pAt(e)) });
  hoverTag(c, el, pAt, e => {
    if (e) el.style.setProperty('--tag-y', (e.clientY - el.getBoundingClientRect().top).toFixed(1) + 'px');
    else el.style.removeProperty('--tag-y');
  });

  return {
    measure() { build(); target = S.p * L; cur = target; if (pts.length) place(cur); },
    update(p) {
      target = p * L;
      for (const m of S.marks) m.stop && m.stop.classList.toggle('past', m.at <= p + 1e-4);
    },
    frame(dt, still) {
      if (!pts.length) return false;
      if (still || el.hasAttribute('data-drag')) cur = target;
      else cur += (target - cur) * (1 - Math.exp(-12 * dt));
      if (Math.abs(target - cur) < 0.2) cur = target;
      place(cur);
      return cur !== target;
    },
  };
}

const TYPES = { line, segments, fill, map, dial, walker };
