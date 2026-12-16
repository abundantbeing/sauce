export const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches || document.documentElement.dataset.reduceMotion === 'true';

const fontsReady = () => (document.fonts && document.fonts.ready ? Promise.race([document.fonts.ready, new Promise(r => setTimeout(r, 2500))]) : Promise.resolve());

const END_ROOM = 96;

export function reveal(root = document, opts = {}) {
  root.querySelectorAll('[data-stagger]').forEach(g => [...g.children].forEach((c, i) => c.style.setProperty('--i', i)));
  const els = [...root.querySelectorAll('[data-reveal]')];
  const show = el => {
    el.classList.remove('is-waiting');
    el.classList.add('is-in');
    if (el.dataset.reveal === 'print') setTimeout(() => el.classList.add('is-printed'), 1800);
  };
  if (reduced() || !('IntersectionObserver' in window)) { els.forEach(show); return () => {}; }
  const watch = new Map();
  for (const el of els) {
    const t = el.dataset.reveal === 'clip' ? el.parentElement : el;
    (watch.get(t) || watch.set(t, []).get(t)).push(el);
  }
  const onScreen = t => { const r = t.getBoundingClientRect(); return r.bottom > 0 && r.top < innerHeight && r.right > 0 && r.left < innerWidth; };
  const pageEnd = document.documentElement.scrollHeight;
  const nearEnd = el => el.getBoundingClientRect().bottom + scrollY + END_ROOM >= pageEnd;
  els.forEach(el => el.classList.add('is-waiting', ...(nearEnd(el) ? ['is-near-end'] : [])));
  const io = new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting) return;
    (watch.get(e.target) || []).forEach(show);
    io.unobserve(e.target);
  }), { rootMargin: opts.margin || '0px 0px -8% 0px', threshold: opts.threshold ?? 0.12 });
  watch.forEach((group, t) => {
    if (!onScreen(t)) return io.observe(t);
    void t.offsetWidth;
    group.forEach(show);
  });
  const atEnd = () => innerHeight + scrollY >= document.documentElement.scrollHeight - 2;
  const showAll = () => { io.disconnect(); removeEventListener('scroll', onScroll); els.forEach(show); };
  const onScroll = () => { if (atEnd()) showAll(); };
  addEventListener('scroll', onScroll, { passive: true });
  addEventListener('beforeprint', showAll, { once: true });
  return showAll;
}

export function splitLines(el) {
  const text = el.textContent.trim().replace(/\s+/g, ' ');
  el.setAttribute('aria-label', text);
  let lastW = 0;
  const build = () => {
    const w = el.clientWidth;
    if (w === lastW) return;
    lastW = w;
    el.innerHTML = '';
    const words = text.split(' ').map((t, i) => { if (i) el.append(' '); const s = document.createElement('span'); s.textContent = t; s.style.display = 'inline-block'; el.append(s); return s; });
    const lines = [];
    let top = null;
    for (const s of words) {
      if (top === null || Math.abs(s.offsetTop - top) > 2) { lines.push([]); top = s.offsetTop; }
      lines[lines.length - 1].push(s.textContent);
    }
    el.innerHTML = '';
    lines.forEach((l, i) => {
      const line = document.createElement('span'); line.className = 'line'; line.setAttribute('aria-hidden', 'true');
      const inner = document.createElement('span'); inner.textContent = l.join(' '); inner.style.setProperty('--i', i);
      line.append(inner); el.append(line);
    });
  };
  fontsReady().then(build);
  new ResizeObserver(() => requestAnimationFrame(build)).observe(el);
}

const scrubbed = new Set();
let scrubRaf = 0;
function scrubTick() {
  scrubRaf = 0;
  const vh = innerHeight;
  for (const s of scrubbed) {
    const r = s.el.getBoundingClientRect();
    const a = s.start * vh, b = s.end * vh - r.height * s.through;
    const p = Math.min(1, Math.max(0, (a - r.top) / (a - b || 1)));
    if (p !== s.p) { s.p = p; s.target.style.setProperty('--p', p.toFixed(4)); }
  }
}
const scrubKick = () => { if (!scrubRaf) scrubRaf = requestAnimationFrame(scrubTick); };
export function scrub(el, opts = {}) {
  const s = { el, target: opts.target || el, start: opts.start ?? 1, end: opts.end ?? 0, through: opts.through ?? 0, p: -1 };
  if (reduced()) { s.target.style.setProperty('--p', opts.reducedValue ?? 1); return () => {}; }
  if (!scrubbed.size) { addEventListener('scroll', scrubKick, { passive: true }); addEventListener('resize', scrubKick); }
  scrubbed.add(s); scrubKick();
  return () => scrubbed.delete(s);
}

export function loop(step, opts = {}) {
  const STEP = 1 / 60;
  let raf = 0, acc = 0, last = 0, visible = true, alive = true, idle = false;
  const frame = now => {
    raf = 0;
    if (!alive || !visible || document.hidden) return;
    acc += Math.min(0.25, (now - (last || now)) / 1000); last = now;
    let more = true;
    for (let n = 0; acc >= STEP && n < 12; n++, acc -= STEP) more = step(STEP) !== false && more;
    idle = !more;
    if (!idle) raf = requestAnimationFrame(frame);
  };
  const wake = () => { idle = false; if (!raf && alive && visible) { last = 0; raf = requestAnimationFrame(frame); } };
  const resume = () => { if (!reduced() || opts.evenWhenReduced) wake(); };
  let io;
  if (opts.el) { io = new IntersectionObserver(es => { visible = es[0].isIntersecting; if (visible) resume(); }); io.observe(opts.el); }
  document.addEventListener('visibilitychange', resume);
  resume();
  return { wake, stop() { alive = false; cancelAnimationFrame(raf); io && io.disconnect(); document.removeEventListener('visibilitychange', resume); } };
}

export function attract(el, step, o = {}) {
  const idle = o.idle ?? 6000, every = o.every ?? 0;
  let taken = false, timer = 0, since = 0;
  const run = loop(dt => {
    if (taken) return false;
    if (!every) return step(dt) !== false;
    const now = performance.now();
    if (!since) since = now;
    if (now - since >= every) { since = now; step(every / 1000); }
    return true;
  }, { el });
  const release = () => { taken = false; delete el.dataset.taken; since = 0; if (!reduced()) run.wake(); };
  const take = () => {
    taken = true; el.dataset.taken = '';
    clearTimeout(timer); timer = setTimeout(release, idle);
  };
  const events = ['pointerdown', 'wheel', 'keydown', 'touchstart', 'focusin'];
  events.forEach(t => el.addEventListener(t, take, { passive: true }));
  return {
    take, release,
    stop() { run.stop(); clearTimeout(timer); events.forEach(t => el.removeEventListener(t, take)); },
  };
}

export function pile(box, els, o = {}) {
  const g = o.gravity ?? 2600, e = o.bounce ?? 0.1, mu = o.friction ?? 0.8;
  let W = box.clientWidth, H = box.clientHeight;
  const bodies = [...els].map((el, i) => {
    const w = el.offsetWidth, h = el.offsetHeight, r = Math.min(w, h) / 2, L = Math.abs(w - h);
    const n = Math.max(1, Math.ceil(L / r) + 1), m = w * h / 1000;
    const offs = Array.from({ length: n }, (_, k) => (n === 1 ? 0 : -L / 2 + (L * k) / (n - 1)));
    return {
      el, w, h, r, offs, vertical: h > w, m, I: m * (L * L / 12 + r * r / 2) + 1e-3,
      x: Math.max(w, h) / 2 + ((i * 0.618) % 1) * Math.max(1, W - Math.max(w, h)), y: -Math.max(w, h) - i * r * 2.2,
      a: (((i * 47) % 120) - 60) / 57.3, vx: 0, vy: 0, w0: 0,
    };
  });
  const points = b => {
    const c = Math.cos(b.vertical ? b.a + Math.PI / 2 : b.a), s = Math.sin(b.vertical ? b.a + Math.PI / 2 : b.a);
    return b.offs.map(d => [b.x + c * d, b.y + s * d]);
  };
  const hit = (A, B, px, py, nx, ny, pen) => {
    if (B) { A.x -= nx * pen / 2; A.y -= ny * pen / 2; B.x += nx * pen / 2; B.y += ny * pen / 2; }
    else { A.x -= nx * pen; A.y -= ny * pen; }
    const ax = px - A.x, ay = py - A.y, bx = B ? px - B.x : 0, by = B ? py - B.y : 0;
    const rvx = (B ? B.vx - B.w0 * by : 0) - (A.vx - A.w0 * ay), rvy = (B ? B.vy + B.w0 * bx : 0) - (A.vy + A.w0 * ax);
    const vn = rvx * nx + rvy * ny;
    A.touch = true; if (B) B.touch = true;
    if (vn >= 0) return;
    const an = ax * ny - ay * nx, bn = bx * ny - by * nx;
    const kn = 1 / A.m + an * an / A.I + (B ? 1 / B.m + bn * bn / B.I : 0);
    const j = -(1 + (vn < -80 ? e : 0)) * vn / kn;
    const tx = -ny, ty = nx, vt = rvx * tx + rvy * ty, at = ax * ty - ay * tx, bt = bx * ty - by * tx;
    const kt = 1 / A.m + at * at / A.I + (B ? 1 / B.m + bt * bt / B.I : 0);
    const jt = Math.max(-mu * j, Math.min(mu * j, -vt / kt));
    const ix = j * nx + jt * tx, iy = j * ny + jt * ty;
    A.vx -= ix / A.m; A.vy -= iy / A.m; A.w0 -= (ax * iy - ay * ix) / A.I;
    if (B) { B.vx += ix / B.m; B.vy += iy / B.m; B.w0 += (bx * iy - by * ix) / B.I; }
  };
  let calm = false, clock = 0;
  const step = dt => {
    W = box.clientWidth; H = box.clientHeight;
    for (const b of bodies) { b.vy += g * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.a += b.w0 * dt; }
    for (let pass = 0; pass < 6; pass++) {
      for (let i = 0; i < bodies.length; i++) {
        const A = bodies[i];
        for (const [px, py] of points(A)) {
          if (py + A.r > H) hit(A, null, px, H, 0, 1, py + A.r - H);
          if (px - A.r < 0) hit(A, null, 0, py, -1, 0, A.r - px);
          if (px + A.r > W) hit(A, null, W, py, 1, 0, px + A.r - W);
        }
        for (let k = i + 1; k < bodies.length; k++) {
          const B = bodies[k];
          if (Math.abs(A.x - B.x) > (A.w + A.h + B.w + B.h) / 2 || Math.abs(A.y - B.y) > (A.w + A.h + B.w + B.h) / 2) continue;
          for (const [ax, ay] of points(A)) for (const [bx, by] of points(B)) {
            const dx = bx - ax, dy = by - ay, d = Math.hypot(dx, dy) || 0.01, min = A.r + B.r;
            if (d < min) hit(A, B, ax + dx / d * A.r, ay + dy / d * A.r, dx / d, dy / d, min - d);
          }
        }
      }
    }
    for (const b of bodies) {
      const rest = calm ? 0.5 : b.touch && Math.hypot(b.vx, b.vy) < 40 ? 0.8 : 0.999;
      b.vx *= rest; b.vy *= rest; b.w0 *= rest * 0.985; b.touch = false;
    }
    clock += dt;
    if (clock < 0.5) return true;
    clock = 0;
    const moved = Math.max(...bodies.map(b => Math.max(Math.hypot(b.x - (b.wx ?? b.x + 99), b.y - (b.wy ?? 0)), Math.abs(b.a - (b.wa ?? 0)) * 30)));
    bodies.forEach(b => { b.wx = b.x; b.wy = b.y; b.wa = b.a; });
    calm = moved < 20;
    return moved >= 2;
  };
  const draw = () => bodies.forEach(b => { b.el.style.transform = `translate3d(${b.x - b.w / 2}px, ${b.y - b.h / 2}px, 0) rotate(${b.a}rad)`; });
  if (getComputedStyle(box).position === 'static') box.style.position = 'relative';
  bodies.forEach(b => Object.assign(b.el.style, { position: 'absolute', left: '0', top: '0' }));
  if (reduced()) {
    for (let n = 0; n < 1200 && step(1 / 60); n++);
    draw();
    return { wake() {}, stop() {} };
  }
  const run = loop(dt => { const more = step(dt); draw(); return more; }, { el: box });
  const nudge = ev => {
    const r = box.getBoundingClientRect(), x = ev.clientX - r.left, y = ev.clientY - r.top;
    let pushed = false;
    for (const b of bodies) {
      const dx = b.x - x, dy = b.y - y, d = Math.hypot(dx, dy);
      if (d < Math.max(b.w, b.h) * 0.8) { b.vx += (dx / (d || 1)) * 220 + ev.movementX * 6; b.vy -= 160; b.w0 += ev.movementX * 0.02; pushed = true; }
    }
    if (pushed) { calm = false; clock = 0; run.wake(); }
  };
  box.addEventListener('pointermove', nudge, { passive: true });
  return { wake: run.wake, stop() { run.stop(); box.removeEventListener('pointermove', nudge); } };
}

export function damp(current, target, tau, dt) {
  const step = Math.min(Math.max(dt, 0), 0.1);
  if (!(tau > 0)) return target;
  return current + (target - current) * (1 - Math.exp(-step / tau));
}

export function win(p, start, end) {
  if (end <= start) return p >= end ? 1 : 0;
  return Math.min(1, Math.max(0, (p - start) / (end - start)));
}

export function spring(o = {}) {
  const k = o.stiffness ?? 170, c = o.damping ?? 26, m = o.mass ?? 1;
  const s = { value: o.value ?? 0, velocity: 0, target: o.value ?? 0 };
  s.step = dt => {
    const f = -k * (s.value - s.target) - c * s.velocity;
    s.velocity += (f / m) * dt; s.value += s.velocity * dt;
    return Math.abs(s.value - s.target) > 1e-4 || Math.abs(s.velocity) > 1e-4;
  };
  let runner = null;
  s.to = (target, onUpdate) => {
    s.target = target;
    if (reduced()) { s.value = target; s.velocity = 0; onUpdate && onUpdate(s.value); return s; }
    if (!runner) runner = loop(dt => { const more = s.step(dt); onUpdate && onUpdate(s.value); if (!more) { runner.stop(); runner = null; } return more; });
    else runner.wake();
    return s;
  };
  return s;
}

export function countTo(el, value, o = {}) {
  const d = o.duration ?? 1400, dec = o.decimals ?? 0;
  const fmt = o.format || (v => v.toLocaleString(undefined, { minimumFractionDigits: dec, maximumFractionDigits: dec }));
  const written = el.textContent.trim();
  const target = value ?? (/\d/.test(written) ? Number(written.replace(/[^\d.-]/g, '')) : NaN);
  if (!Number.isFinite(target)) return;
  const settle = () => { el.textContent = value === undefined && written ? written : fmt(target); };
  if (reduced() || !('IntersectionObserver' in window)) { settle(); return; }
  if (!written) settle();
  const arm = new IntersectionObserver(es => {
    if (!es[0].isIntersecting) return;
    arm.disconnect();
    el.textContent = fmt(0);
  }, { rootMargin: '0px 0px 25% 0px' });
  const run = new IntersectionObserver(es => {
    if (!es[0].isIntersecting) return;
    run.disconnect();
    const t0 = performance.now();
    const tick = now => {
      const t = Math.min(1, (now - t0) / d), e = 1 - Math.pow(1 - t, 4);
      if (t < 1) { el.textContent = fmt(target * e); requestAnimationFrame(tick); } else settle();
    };
    requestAnimationFrame(tick);
  }, { threshold: 0.6 });
  arm.observe(el);
  run.observe(el);
}

export function offscreen(root = document, o = {}) {
  const els = [...root.querySelectorAll(o.selector || '.marquee, [data-loop]')];
  if (!els.length || !('IntersectionObserver' in window)) return () => {};
  const io = new IntersectionObserver(es => es.forEach(e => e.target.toggleAttribute('data-offscreen', !e.isIntersecting)));
  els.forEach(el => io.observe(el));
  return () => { io.disconnect(); els.forEach(el => el.removeAttribute('data-offscreen')); };
}

export function transition(update, o = {}) {
  if (!document.startViewTransition || reduced()) { update(); return Promise.resolve(); }
  const t = o.types ? document.startViewTransition({ update, types: o.types }) : document.startViewTransition(update);
  t.ready.catch(() => {}); return t.finished.catch(() => {});
}

export function loader(o) {
  const el = o.el;
  if (!el) return Promise.resolve();
  const key = 'sauce-loader-seen';
  let seen = false;
  try { seen = o.once === 'session' && sessionStorage.getItem(key) === '1'; sessionStorage.setItem(key, '1'); } catch (e) {}
  const ready = Promise.resolve(o.ready || new Promise(r => (document.readyState === 'complete' ? r() : addEventListener('load', r, { once: true }))));
  if (seen || reduced()) { el.dataset.state = 'hidden'; return ready.then(() => { el.remove(); if (o.arrive) o.arrive(); }); }
  let shownAt = 0;
  let done = false;
  const arrive = () => { if (o.arrive) o.arrive(); };
  const showT = setTimeout(() => { el.dataset.state = 'shown'; shownAt = performance.now(); }, o.showAfter ?? 350);
  const leave = (wait) => {
    const ms = o.leaveMs ?? 700;
    setTimeout(() => {
      el.dataset.state = 'leaving';
      setTimeout(arrive, ms * (o.handover ?? 0.33));
      setTimeout(() => el.remove(), ms);
    }, wait);
  };
  const finish = (skip) => {
    if (done) return;
    done = true;
    clearTimeout(showT);
    removeEventListener('pointerdown', onSkip);
    removeEventListener('keydown', onSkip);
    if (!shownAt) { el.remove(); arrive(); return; }
    leave(skip ? 0 : Math.max(0, (o.minShow ?? 900) - (performance.now() - shownAt)));
  };
  const onSkip = () => finish(true);
  addEventListener('pointerdown', onSkip);
  addEventListener('keydown', onSkip);
  const cap = setTimeout(finish, o.maxShow ?? 4000);
  return ready.then(() => { clearTimeout(cap); finish(); });
}
