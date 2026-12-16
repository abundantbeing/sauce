const reduce = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]), select, textarea, [tabindex]:not([tabindex="-1"])';

export function initNav(opts = {}) {
  const root = opts.root || document.querySelector('[data-nav]');
  if (!root) return null;
  const firstBtn = root.querySelector('[data-nav-open]') || document.querySelector('[data-nav-open]');
  const sheet = firstBtn && document.getElementById(firstBtn.getAttribute('aria-controls'));
  const openers = sheet ? [...document.querySelectorAll('[data-nav-open]')].filter(b => b.getAttribute('aria-controls') === sheet.id) : [];
  let openBtn = firstBtn;
  const condenseAt = opts.condenseAt ?? 24, hide = opts.hide ?? true, delay = opts.closeDelay ?? 320;
  let lastY = scrollY, open = false, timer = 0;
  const html = document.documentElement;
  const hideBar = (on) => { root.toggleAttribute('data-hidden', on); html.toggleAttribute('data-nav-hidden', on); };
  const measure = () => html.style.setProperty('--nav-h', root.offsetHeight + 'px');
  measure();
  if (typeof ResizeObserver === 'function') new ResizeObserver(measure).observe(root);

  const onScroll = () => {
    const max = Math.max(0, document.documentElement.scrollHeight - innerHeight);
    const y = Math.min(max, Math.max(0, scrollY));
    root.toggleAttribute('data-scrolled', y > condenseAt);
    if (hide && !open && !root.contains(document.activeElement)) {
      if (y > lastY + 4 && y > innerHeight * 2) hideBar(true);
      else if ((y < lastY - 4 && y < max - 8) || y < innerHeight) hideBar(false);
    }
    lastY = y;
  };
  addEventListener('scroll', onScroll, { passive: true });
  root.addEventListener('focusin', () => hideBar(false));
  onScroll();

  const here = location.pathname.replace(/\/index\.html?$/, '/').replace(/\/$/, '') || '/';
  const links = [...document.querySelectorAll('[data-nav] nav a[href], [data-nav-sheet] a[href]')];
  for (const a of links) {
    const u = new URL(a.href, location.href);
    if (u.origin === location.origin && !u.hash && (u.pathname.replace(/\/index\.html?$/, '/').replace(/\/$/, '') || '/') === here) a.setAttribute('aria-current', 'page');
  }
  let spyIO = null;
  if (opts.spy !== false) {
    const byId = new Map();
    for (const a of links) {
      const u = new URL(a.href, location.href);
      if (u.hash && u.pathname === location.pathname) {
        const t = document.getElementById(decodeURIComponent(u.hash.slice(1)));
        if (t) (byId.get(t) || byId.set(t, []).get(t)).push(a);
      }
    }
    if (byId.size) {
      spyIO = new IntersectionObserver(es => es.forEach(e => {
        for (const a of byId.get(e.target)) e.isIntersecting ? a.setAttribute('aria-current', 'location') : a.removeAttribute('aria-current');
      }), { rootMargin: '-45% 0px -50% 0px' });
      byId.forEach((_, t) => spyIO.observe(t));
    }
  }

  if (firstBtn && sheet) {
    const outside = () => {
      const around = [];
      for (let node = sheet; node.parentElement && node !== document.body; node = node.parentElement) {
        for (const sibling of node.parentElement.children) if (sibling !== node && sibling.tagName !== 'SCRIPT' && !openers.some(b => sibling.contains(b))) around.push(sibling);
      }
      return around;
    };
    const set = s => sheet.setAttribute('data-state', s);
    set('closed');

    function show() {
      if (open) return;
      open = true; clearTimeout(timer);
      const sbw = innerWidth - document.documentElement.clientWidth;
      document.documentElement.style.setProperty('--scrollbar-gap', sbw + 'px');
      document.documentElement.classList.add('nav-locked');
      sheet.hidden = false;
      outside().forEach(el => { el.inert = true; });
      openers.forEach(b => b.setAttribute('aria-expanded', 'true'));
      root.setAttribute('data-menu', 'open');
      hideBar(false);
      set('opening');
      requestAnimationFrame(() => requestAnimationFrame(() => set('open')));
      const first = sheet.querySelector('[data-nav-autofocus]') || sheet.querySelector(FOCUSABLE);
      (first || sheet).focus({ preventScroll: true });
      opts.onOpen && opts.onOpen(sheet);
    }
    function close(returnFocus = true) {
      if (!open) return;
      open = false;
      openers.forEach(b => b.setAttribute('aria-expanded', 'false'));
      root.removeAttribute('data-menu');
      set('closing');
      outside().forEach(el => { el.inert = false; });
      document.documentElement.classList.remove('nav-locked');
      const done = () => { set('closed'); sheet.hidden = true; };
      timer = setTimeout(done, reduce() ? 0 : delay);
      if (returnFocus) openBtn.focus({ preventScroll: true });
      opts.onClose && opts.onClose(sheet);
    }
    openers.forEach(b => b.addEventListener('click', () => { if (open) return close(); openBtn = b; show(); }));
    sheet.querySelectorAll('[data-nav-close]').forEach(b => b.addEventListener('click', () => close()));
    sheet.addEventListener('click', e => {
      if (e.target === sheet) close();
      if (e.target.closest('a[href]')) close(false);
    });
    document.addEventListener('keydown', e => {
      if (!open) return;
      if (e.key === 'Escape') { e.preventDefault(); close(); }
      if (e.key === 'Tab') {
        const f = [openBtn, ...sheet.querySelectorAll(FOCUSABLE)].filter(el => el.offsetParent !== null || el === openBtn);
        const i = f.indexOf(document.activeElement);
        if (e.shiftKey && i <= 0) { e.preventDefault(); f[f.length - 1].focus(); }
        else if (!e.shiftKey && i === f.length - 1) { e.preventDefault(); f[0].focus(); }
      }
    });
    const mq = matchMedia(opts.desktop || '(min-width: 1080px)');
    mq.addEventListener('change', e => { if (e.matches) close(false); });
    return { open: show, close, sheet, root, openers, dispose() { removeEventListener('scroll', onScroll); spyIO && spyIO.disconnect(); } };
  }
  return { root, dispose() { removeEventListener('scroll', onScroll); spyIO && spyIO.disconnect(); } };
}

export function initTheme(opts = {}) {
  const key = opts.key || 'theme', html = document.documentElement;
  const buttons = opts.button ? [].concat(opts.button) : [...document.querySelectorAll('[data-theme-toggle]')];
  const sys = matchMedia('(prefers-color-scheme: dark)');
  const current = () => html.dataset.theme || (sys.matches ? 'dark' : 'light');
  const label = t => (opts.labels && opts.labels[t]) || (t === 'dark' ? 'Switch to the light theme' : 'Switch to the dark theme');
  const sync = () => buttons.forEach(b => {
    b.setAttribute('aria-pressed', String(current() === 'dark'));
    b.setAttribute('aria-label', label(current()));
    b.dataset.mode = current();
  });
  const apply = t => { html.dataset.theme = t; try { localStorage.setItem(key, t); } catch (e) {} sync(); };
  buttons.forEach(b => b.addEventListener('click', () => {
    const next = current() === 'dark' ? 'light' : 'dark';
    if (opts.transition && !reduce()) opts.transition(() => apply(next), next); else apply(next);
  }));
  sys.addEventListener('change', sync);
  sync();
  return { set: apply, get: current };
}

export function fitText(el, opts = {}) {
  if (!el) return;
  const min = opts.min ?? 24, max = opts.max ?? 640;
  el.style.whiteSpace = 'nowrap';
  el.style.visibility = 'hidden';
  const fit = () => {
    const cs = getComputedStyle(el.parentElement);
    const box = el.parentElement.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
    const display = el.style.display;
    el.style.display = 'inline-block';
    el.style.fontSize = '100px';
    const w = el.getBoundingClientRect().width || 1;
    el.style.display = display;
    el.style.fontSize = Math.max(min, Math.min(max, 100 * box / w * 0.99)).toFixed(2) + 'px';
  };
  const font = getComputedStyle(el);
  const ready = document.fonts && document.fonts.load
    ? Promise.race([document.fonts.load(`${font.fontWeight} 100px ${font.fontFamily}`), new Promise(r => setTimeout(r, 2500))]).catch(() => {})
    : Promise.resolve();
  ready.then(() => { fit(); el.style.visibility = ''; });
  new ResizeObserver(fit).observe(el.parentElement);
}

export function autoContrast(el, opts = {}) {
  if (!el) return null;
  const ctx = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
  const seen = new Map();
  const parse = c => {
    if (!c || c === 'transparent') return null;
    if (!seen.has(c)) {
      ctx.clearRect(0, 0, 1, 1);
      ctx.fillStyle = '#0000';
      ctx.fillStyle = c;
      ctx.fillRect(0, 0, 1, 1);
      const [r, g, b, a] = ctx.getImageData(0, 0, 1, 1).data;
      seen.set(c, a < 128 ? null : [r, g, b]);
    }
    return seen.get(c);
  };
  const lum = ([r, g, b]) => [r, g, b].map(v => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; })
    .reduce((s, v, i) => s + v * [0.2126, 0.7152, 0.0722][i], 0);
  const tone = rgb => (lum(rgb) < 0.18 ? 'dark' : 'light');
  const wide = node => !node.getBoundingClientRect || node.getBoundingClientRect().width >= innerWidth * 0.5;
  const groundAt = (x, y) => {
    for (const node of document.elementsFromPoint(x, y)) {
      if (el.contains(node) || node.closest('[data-nav-sheet]') || !wide(node)) continue;
      if (node.dataset && node.dataset.ground) return node.dataset.ground;
      const role = node.closest && node.closest('[data-ground]');
      if (role && !el.contains(role)) return role.dataset.ground;
      if (/^(IMG|VIDEO|CANVAS|PICTURE|SVG)$/i.test(node.tagName)) return 'dark';
      const own = parse(getComputedStyle(node).backgroundColor);
      if (own) return tone(own);
    }
    return tone(parse(getComputedStyle(document.body).backgroundColor) || [255, 255, 255]);
  };
  let raf = 0;
  const run = () => {
    raf = 0;
    const r = el.getBoundingClientRect();
    if (!r.width || !r.height) return;
    const band = y => {
      const at = Math.min(innerHeight - 1, Math.max(0, y));
      const votes = [0.2, 0.5, 0.8].map(f => groundAt(Math.min(innerWidth - 1, Math.max(0, r.left + r.width * f)), at));
      return votes.filter(v => v === 'dark').length >= 2 ? 'dark' : 'light';
    };
    const top = band(r.top + 2), bottom = band(r.bottom - 2);
    const on = top === bottom ? top : el.dataset.on || band(r.top + r.height / 2);
    if (el.dataset.on !== on) el.dataset.on = on;
  };
  const queue = () => { if (!raf) raf = requestAnimationFrame(run); };
  addEventListener('scroll', queue, { passive: true });
  addEventListener('resize', queue);
  addEventListener('load', queue);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(queue);
  run();
  return { update: run, dispose() { removeEventListener('scroll', queue); removeEventListener('resize', queue); removeEventListener('load', queue); cancelAnimationFrame(raf); } };
}
