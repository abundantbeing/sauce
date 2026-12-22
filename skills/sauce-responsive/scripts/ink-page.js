(function () {
  'use strict';
  if (window.__sauceInk) return;
  const frame = window.requestAnimationFrame.bind(window);
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const painted = () => new Promise((r) => frame(() => frame(r)));
  const REST = '*, *::before, *::after { transition: none !important; caret-color: transparent !important; }';
  const fill = (colour) => `* { -webkit-text-fill-color: ${colour} !important; -webkit-text-stroke-color: ${colour} !important; text-decoration-color: transparent !important; }`;
  let sheet = null, held = null;

  const alphaOf = (c) => { const m = /rgba?\(([^)]+)\)/.exec(c); if (!m) return c === 'transparent' ? 0 : 1; const p = m[1].split(/[\s,/]+/).filter(Boolean); return p.length > 3 ? parseFloat(p[3]) * (p[3].includes('%') ? 0.01 : 1) : 1; };
  const area = (r) => Math.max(0, r.width) * Math.max(0, r.height);
  const overlap = (a, b) => Math.max(0, Math.min(a.right, b.right) - Math.max(a.left, b.left)) * Math.max(0, Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top));

  function seen(el) {
    if (el.checkVisibility && !el.checkVisibility({ opacityProperty: true, visibilityProperty: true })) return false;
    const cs = getComputedStyle(el), r = el.getBoundingClientRect();
    return cs.display !== 'none' && cs.visibility !== 'hidden' && r.width > 2 && r.height > 2;
  }

  function opacityOf(el) {
    let o = 1;
    for (let n = el; n && n.nodeType === 1; n = n.parentElement) o *= parseFloat(getComputedStyle(n).opacity || '1');
    return o;
  }

  function pictures() {
    const out = [];
    for (const el of document.querySelectorAll('body, body *')) {
      const drawn = /^(IMG|VIDEO|CANVAS|SVG)$/i.test(el.tagName);
      const backed = !drawn && [null, '::before', '::after'].some((which) => { const cs = getComputedStyle(el, which); return cs.backgroundImage && cs.backgroundImage !== 'none' && (!which || !/^(none|normal)$/.test(cs.content)); });
      if ((drawn || backed) && !el.parentElement?.closest('svg') && seen(el)) out.push({ el, r: el.getBoundingClientRect() });
    }
    return out.filter(({ r }) => area(r) > 1600);
  }

  function plateOf(el) {
    for (let n = el; n && n !== document.body && n !== document.documentElement; n = n.parentElement) {
      const cs = getComputedStyle(n);
      if (cs.backgroundImage === 'none' && alphaOf(cs.backgroundColor) >= 0.95) return n;
    }
    return null;
  }

  const decoration = (el) => { const quiet = el.closest('[aria-hidden="true"]'); return Boolean(quiet && !quiet.closest('[aria-label]')); };

  function texts() {
    const out = new Map(), range = document.createRange();
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    for (let t = walker.nextNode(); t && out.size < 1500; t = walker.nextNode()) {
      const p = t.parentElement;
      if (!t.data.trim() || p.closest('script, style, noscript, svg, template, :disabled, [aria-disabled="true"]') || decoration(p) || !seen(p)) continue;
      const cs = getComputedStyle(p);
      if (/text/.test(cs.webkitBackgroundClip || cs.backgroundClip || '') || alphaOf(cs.webkitTextFillColor || cs.color) < 0.05) continue;
      range.selectNodeContents(t);
      const rects = [...range.getClientRects()].filter((r) => r.width > 1 && r.height > 1);
      if (rects.length) out.set(p, [...(out.get(p) || []), ...rects]);
    }
    return out;
  }

  function overPictures() {
    const pics = pictures(), out = [];
    if (!pics.length) return out;
    for (const [el, rects] of texts()) {
      const plate = plateOf(el);
      const behind = pics.filter((p) => !el.contains(p.el) || p.el === el).filter((p) => !plate || plate.contains(p.el));
      const total = rects.reduce((sum, r) => sum + area(r), 0);
      if (behind.some((p) => rects.reduce((sum, r) => sum + overlap(r, p.r), 0) > total * 0.2)) out.push({ el, rects });
    }
    return out;
  }

  const pinned = (el) => { for (let n = el; n && n.nodeType === 1; n = n.parentElement) if (getComputedStyle(n).position === 'fixed') return true; return false; };

  function name(el) {
    const parts = [];
    for (let n = el; n && n.nodeType === 1 && parts.length < 3 && n !== document.body; n = n.parentElement) {
      parts.unshift(n.tagName.toLowerCase() + (n.id ? `#${n.id}` : [...n.classList].slice(0, 2).map((c) => `.${c}`).join('')));
      if (n.id) break;
    }
    return parts.join(' > ');
  }

  window.__sauceInk = {
    stops(most) {
      const H = innerHeight, out = [];
      const all = [...texts().keys()];
      const tops = overPictures().filter(({ el }) => !pinned(el)).map(({ rects }) => ({ top: Math.min(...rects.map((r) => r.top)) + scrollY, bottom: Math.max(...rects.map((r) => r.bottom)) + scrollY })).sort((a, b) => a.top - b.top);
      for (const { top, bottom } of tops) {
        const last = out[out.length - 1];
        if (last === undefined || Math.min(bottom, top + H * 0.5) > last + H) out.push(top < H * 0.9 ? 0 : Math.round(top - H * 0.25));
      }
      if (all.some(pinned)) {
        for (const { el, r } of pictures()) {
          const top = r.top + scrollY, bottom = r.bottom + scrollY;
          if (pinned(el) || r.width < innerWidth * 0.3 || r.height < 120 || out.some((y) => top <= y + 24 && bottom >= y + 96)) continue;
          out.push(top < 24 ? 0 : Math.round(top));
        }
      }
      return out.slice(0, most).sort((a, b) => a - b);
    },
    async hold(y) {
      window.scrollTo({ top: y, behavior: 'instant' });
      await wait(700);
      const queue = [];
      held = { queue, own: window.requestAnimationFrame };
      window.requestAnimationFrame = (fn) => { queue.push(fn); return -queue.length; };
      held.films = [...document.querySelectorAll('video')].filter((v) => !v.paused);
      held.films.forEach((v) => v.pause());
      held.moves = document.getAnimations ? document.getAnimations().filter((a) => a.playState === 'running') : [];
      held.moves.forEach((a) => a.pause());
      sheet = document.createElement('style');
      sheet.textContent = REST;
      document.head.append(sheet);
      await wait(80);
      await painted();
      const W = document.documentElement.clientWidth, H = innerHeight;
      return overPictures().map(({ el, rects }) => {
        const cs = getComputedStyle(el);
        const inView = rects.filter((r) => r.bottom > 0 && r.top < H && r.right > 0 && r.left < W);
        return { at: name(el), text: el.textContent.replace(/\s+/g, ' ').trim().slice(0, 40), size: parseFloat(cs.fontSize), weight: parseFloat(cs.fontWeight) || 400, opacity: opacityOf(el), rects: inView.map((r) => [r.left, r.top, r.width, r.height]) };
      }).filter((t) => t.rects.length && t.opacity > 0.1);
    },
    async paint(colour) {
      sheet.textContent = colour ? REST + fill(colour) : REST;
      await painted();
    },
    async release() {
      sheet?.remove();
      sheet = null;
      if (held) {
        window.requestAnimationFrame = held.own;
        held.queue.splice(0).forEach((fn) => frame(fn));
        held.films.forEach((v) => v.play().catch(() => {}));
        held.moves.forEach((a) => a.play());
        held = null;
      }
      await painted();
    },
  };
})();
