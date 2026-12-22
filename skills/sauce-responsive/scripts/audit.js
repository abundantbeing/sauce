(function (root) {
  'use strict';

  function path(el) {
    if (!el || el === document.documentElement) return 'html';
    const parts = [];
    for (let n = el; n && n.nodeType === 1 && parts.length < 4; n = n.parentElement) {
      let s = n.tagName.toLowerCase();
      if (n.id) { s += '#' + n.id; parts.unshift(s); break; }
      const cls = [...n.classList].filter(c => !/^(is-|has-|js-)/.test(c)).slice(0, 2);
      if (cls.length) s += '.' + cls.join('.');
      parts.unshift(s);
    }
    return parts.join(' > ');
  }

  const visible = el => {
    if (el.checkVisibility && !el.checkVisibility({ opacityProperty: true, visibilityProperty: true })) return false;
    const cs = getComputedStyle(el);
    if (cs.display === 'none' || cs.visibility === 'hidden' || +cs.opacity === 0) return false;
    const r = el.getBoundingClientRect();
    if (r.width <= 2 || r.height <= 2) return false;
    if (r.bottom + scrollY <= 0 || r.right + scrollX <= 0) return false;
    return true;
  };

  function clippedBy(el) {
    for (let n = el.parentElement; n && n !== document.body; n = n.parentElement) {
      const ox = getComputedStyle(n).overflowX;
      if (ox === 'hidden' || ox === 'auto' || ox === 'scroll' || ox === 'clip') return n;
    }
    return null;
  }

  function lines(el) {
    const tops = [];
    const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    for (let n = walker.nextNode(); n; n = walker.nextNode()) {
      if (!n.textContent.trim() || !visible(n.parentElement) || n.parentElement.closest('[aria-hidden="true"]')) continue;
      const range = document.createRange();
      range.selectNodeContents(n);
      for (const r of range.getClientRects()) {
        if (r.width < 2) continue;
        if (!tops.some(t => Math.abs(t - r.top) < r.height * 0.5)) tops.push(r.top);
      }
    }
    return Math.max(1, tops.length);
  }

  const plain = text => text.replace(/\s+/g, ' ').trim();
  const MONEY = '[€$£¥₹]\\s?\\d+(?:[.,\\u00a0\\u202f]\\d+)*|\\d+(?:[.,\\u00a0\\u202f]\\d+)*\\s?(?:[€£]|(?:kr|zł|CHF|USD|EUR|GBP|CAD|AUD)(?![\\p{L}]))';
  const CLOCK = '\\d{1,2}[:.]\\d{2}\\s?(?:[ap]\\.?m\\b\\.?|uur\\b)|\\d{1,2}\\s?[ap]m\\b';
  const VALUE = new RegExp(`${MONEY}|${CLOCK}`, 'giu');

  const judge = {
    rows(words) {
      const rows = [];
      for (const w of words) {
        const row = rows[rows.length - 1];
        const shared = row ? Math.min(row.bottom, w.bottom) - Math.max(row.top, w.top) : 0;
        const beside = row && !w.forced && (w.left >= row.right - 2 || w.right <= row.left + 2) && shared > Math.min(row.bottom - row.top, w.bottom - w.top) * 0.5;
        if (beside) { row.words.push(w); row.left = Math.min(row.left, w.left); row.right = Math.max(row.right, w.right); row.top = Math.min(row.top, w.top); row.bottom = Math.max(row.bottom, w.bottom); }
        else rows.push({ words: [w], left: w.left, right: w.right, top: w.top, bottom: w.bottom, forced: Boolean(w.forced) });
      }
      return rows;
    },
    lonely(rows) {
      const last = rows[rows.length - 1], above = rows.slice(0, -1);
      if (!above.length || last.forced || last.words.length !== 1 || above[above.length - 1].words.length < 2) return null;
      const widest = Math.max(...above.map(r => r.right - r.left));
      return last.right - last.left < widest * 0.5 ? last.words[0].text : null;
    },
    tucked(line, seen) {
      const inset = Math.min(3, (line.right - line.left) / 4), span = line.right - line.left - inset * 2;
      const shown = Array.from({ length: 9 }, (_, i) => seen(line.left + inset + span * i / 8));
      const hidden = shown.filter(s => !s).length;
      if (!hidden || hidden === shown.length || (shown[0] && shown[8])) return null;
      return { side: shown[0] ? 'right' : 'left', over: Math.max(1, Math.round(span * hidden / 9)) };
    },
    loose(rows) {
      const row = rows.find((r, i) => i && !r.forced && /^[,.;:!?)\]…](?!\d)/.test(r.words[0].text));
      return row ? row.words[0].text : null;
    },
    label(rows) {
      const text = rows.flatMap(r => r.words.map(w => w.text)).join(' ');
      if (rows.length < 2 || rows.slice(1).every(r => r.forced) || text.length > 60) return null;
      if (rows.length > 2) return 'tall';
      if (text.length <= 24) return 'short';
      return judge.lonely(rows) ? 'lonely' : null;
    },
    values(text) {
      return [...text.matchAll(VALUE)].map(m => ({ index: m.index, text: m[0] }));
    },
    floor(size, letters) {
      if (size < 11.95) return 12;
      return letters >= 30 && size < 12.95 ? 13 : 0;
    },
    whole(word) {
      const bare = word.replace(/^[^\p{L}\d]+|[^\p{L}\d]+$/gu, '');
      return bare.length > 1 && bare.length <= 24 && /^[\p{L}\d'’.&]+$/u.test(bare);
    },
    navLost(desk, reach) {
      const near = new Set(reach);
      const lost = desk.filter(link => !near.has(link.href));
      return lost.filter((link, i) => lost.findIndex(other => other.href === link.href) === i);
    },
  };

  const blockOf = el => {
    let n = el;
    while (n.parentElement && /^(inline|contents)/.test(getComputedStyle(n).display)) n = n.parentElement;
    return n;
  };

  function wordsOf(el) {
    const out = [], range = document.createRange(), split = el.hasAttribute('aria-label');
    const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT);
    let forced = false, block = null;
    for (let n = walker.nextNode(); n; n = walker.nextNode()) {
      if (n.nodeType === 1) { if (n.tagName === 'BR') forced = true; continue; }
      if (!n.data.trim() || !visible(n.parentElement) || (!split && n.parentElement.closest('[aria-hidden="true"]'))) continue;
      const home = blockOf(n.parentElement);
      if (block && home !== block && !split) forced = true;
      block = home;
      for (const m of n.data.matchAll(/\S+/g)) {
        range.setStart(n, m.index); range.setEnd(n, m.index + m[0].length);
        const pieces = [...range.getClientRects()].filter(r => r.width > 1);
        if (!pieces.length) continue;
        const [r] = pieces;
        out.push({ text: m[0], left: r.left, right: r.right, top: r.top, bottom: r.bottom, forced, block, el: n.parentElement, broken: pieces.some(q => Math.abs(q.top - r.top) > q.height * 0.5) });
        forced = false;
      }
    }
    return out;
  }

  const hrefOf = a => { try { const u = new URL(a.href, location.href); return u.pathname + u.search + u.hash; } catch (e) { return a.getAttribute('href'); } };
  const nameOf = el => plain(el.textContent) || plain(el.getAttribute('aria-label') || '');
  const headerBars = () => [...document.querySelectorAll('[data-nav], header, nav')]
    .filter(el => !el.closest('footer, article, aside, dialog, [data-nav-sheet]') && (el.matches('[data-nav]') || el.getBoundingClientRect().top + scrollY < 200))
    .filter((el, i, all) => !all.some(o => o !== el && o.contains(el)));
  const headerLinks = () => headerBars().flatMap(bar => [...bar.querySelectorAll('a[href]')]).filter(a => !a.matches('[data-nav-skip]') && nameOf(a));

  function linksInReach(bars) {
    const near = [...document.querySelectorAll('a[href]')].filter(a => {
      if (!visible(a)) return false;
      const r = a.getBoundingClientRect();
      return bars.some(bar => bar.contains(a)) || (r.top < innerHeight && r.bottom > 0);
    });
    const openers = [...document.querySelectorAll('button, summary, [role="button"], a[aria-controls]')].filter(visible);
    const panels = openers.map(b => document.getElementById(b.getAttribute('aria-controls') || b.getAttribute('popovertarget') || b.getAttribute('commandfor') || '')
      || (b.matches('[data-nav-open]') && document.querySelector('[data-nav-sheet]')) || (b.tagName === 'SUMMARY' && b.parentElement)).filter(Boolean);
    return [...near, ...panels.flatMap(p => [...p.querySelectorAll('a[href]')])].map(hrefOf);
  }

  async function linksBehindButtons(bars) {
    const menu = b => /menu|nav|burger/i.test(`${b.id} ${b.getAttribute('class')} ${nameOf(b)}`) || b.matches('[aria-expanded], [aria-haspopup]') || !nameOf(b);
    const found = [];
    for (const b of bars.flatMap(bar => [...bar.querySelectorAll('button, [role="button"]')]).filter(visible).filter(menu).slice(0, 3)) {
      const before = document.querySelectorAll('a[href]').length;
      const shown = () => [...document.querySelectorAll('a[href]')].filter(visible).map(hrefOf);
      const was = shown().length;
      b.click();
      await new Promise(r => setTimeout(r, 600));
      found.push(...shown());
      if (shown().length !== was || document.querySelectorAll('a[href]').length !== before) {
        document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
        await new Promise(r => setTimeout(r, 400));
        if (shown().length !== was) { b.click(); await new Promise(r => setTimeout(r, 400)); }
      }
    }
    return found;
  }

  async function sauceAudit(opts = {}) {
    const W = document.documentElement.clientWidth, H = innerHeight;
    const phone = W <= 480;
    const fails = [], warns = [];
    const on = (...rules) => !opts.only || rules.some(r => opts.only.includes(r));
    const add = (list, rule, msg, el, extra) => list.push({ rule, msg, at: el ? path(el) : undefined, ...extra });

    if (on('viewport')) {
      const vp = document.querySelector('meta[name="viewport"]');
      if (!vp) add(fails, 'viewport', 'No <meta name="viewport">: phones will render a zoomed-out desktop page.');
      else {
        const c = vp.content.replace(/\s/g, '');
        if (!/width=device-width/.test(c)) add(fails, 'viewport', 'Viewport meta lacks width=device-width.');
        if (/user-scalable=(no|0)|maximum-scale=1(\.0)?(,|$)/.test(c)) add(fails, 'viewport', 'Viewport meta blocks zoom (user-scalable=no or maximum-scale=1). People must be able to zoom.');
      }
    }

    if (on('brand')) {
      if (!document.querySelector('link[rel~="icon"]')) add(warns, 'brand', 'No favicon <link rel="icon">: run sauce-brand and paste its brand-head.html into <head>.');
      else if (!document.querySelector('link[rel="apple-touch-icon"]')) add(warns, 'brand', 'No apple-touch-icon: iPhones show a blank home-screen icon (sauce-brand writes it).');
      const og = document.querySelector('meta[property="og:image"]');
      if (!og || !document.querySelector('meta[name="twitter:card"]')) add(warns, 'brand', 'No share card: add og:image and twitter:card (sauce-brand writes the card and the tags).');
      else if (!/^https?:\/\//.test(og.content) && !location.hostname.match(/^(localhost|127\.0\.0\.1|\[::1\])$/) && location.protocol !== 'file:') add(warns, 'brand', 'og:image is not an absolute URL: chats and feeds ignore a relative one.');
      if (!document.querySelector('meta[name="description"]')) add(warns, 'brand', 'No <meta name="description">.');
      if (!document.querySelector('meta[name="theme-color"]')) add(warns, 'brand', 'No <meta name="theme-color">: phone browser chrome will not match the page.');
    }

    if (on('overflow')) {
      const sw = document.documentElement.scrollWidth;
      if (sw > W + 1) {
        const culprits = [];
        for (const el of document.body.querySelectorAll('*')) {
          if (!visible(el)) continue;
          const r = el.getBoundingClientRect();
          if (r.right > W + 1 || r.left < -1) {
            if (clippedBy(el)) continue;
            if (getComputedStyle(el).position === 'fixed' && (r.left >= W || r.right <= 0)) continue;
            culprits.push({ el, over: Math.round(Math.max(r.right - W, -r.left)), width: Math.round(r.width) });
          }
        }
        const top = culprits.filter(c => !culprits.some(o => o !== c && o.el.contains(c.el) && o.over >= c.over)).sort((a, b) => b.over - a.over).slice(0, 8);
        add(fails, 'overflow', `Page scrolls sideways: content is ${sw}px wide in a ${W}px viewport.`, null,
          { culprits: top.map(c => ({ at: path(c.el), over: c.over, width: c.width, text: plain(c.el.textContent).slice(0, 40) })) });
      }
    }

    if (on('tap-target')) {
      const targets = document.querySelectorAll('a[href], button, input:not([type="hidden"]), select, textarea, summary, [role="button"], [role="link"], [role="tab"], [tabindex]:not([tabindex="-1"])');
      let small = 0, tiny = 0;
      const smallList = [];
      const live = [...targets].filter(visible).map(el => ({ el, r: el.getBoundingClientRect() }));
      const centre = r => [r.left + r.width / 2, r.top + r.height / 2];
      for (const { el, r } of live) {
        const inline = el.tagName === 'A' && getComputedStyle(el).display === 'inline' && el.closest('p, li, td, dd, blockquote, figcaption');
        if (inline) continue;
        const [cx, cy] = centre(r);
        const spaced = live.every(o => o.el === el || o.el.contains(el) || el.contains(o.el) ||
          Math.hypot(Math.max(o.r.left - cx, 0, cx - o.r.right), Math.max(o.r.top - cy, 0, cy - o.r.bottom)) >= 24);
        const tell = extra => { if (smallList.length < 12) smallList.push({ at: path(el), size: `${Math.round(r.width)}x${Math.round(r.height)}${extra.spaced ? ' (spaced)' : ''}`, text: nameOf(el).slice(0, 40), ...(extra.hard && { hard: true }) }); };
        if ((r.width < 24 || r.height < 24) && spaced) { small++; tell({ spaced: true }); }
        else if (r.width < 24 || r.height < 24) { tiny++; tell({ hard: true }); }
        else if (r.width < 43.5 || r.height < 43.5) { small++; tell({}); }
      }
      if (tiny) add(fails, 'tap-target', `${tiny} control(s) smaller than 24x24 px (the WCAG minimum).`, null, { items: smallList.filter(s => s.hard) });
      if (small) add(phone ? fails : warns, 'tap-target', `${small} control(s) smaller than 44x44 px${phone ? ' on a phone' : ''}.`, null, { items: smallList.filter(s => !s.hard) });
    }

    if (on('image-size', 'image-ratio', 'image-alt', 'image-res')) for (const img of document.images) {
      if (!visible(img) && img.loading !== 'lazy') continue;
      const hasAttrs = img.hasAttribute('width') && img.hasAttribute('height');
      const ics = getComputedStyle(img), ar = ics.aspectRatio;
      const box = img.parentElement && getComputedStyle(img.parentElement);
      const reserved = ics.position === 'absolute' || ics.position === 'fixed' ||
        (box && box.aspectRatio && box.aspectRatio !== 'auto') ||
        (img.closest('picture') && getComputedStyle(img.closest('picture')).aspectRatio !== 'auto');
      if (!hasAttrs && (!ar || ar === 'auto') && !reserved) add(fails, 'image-size', 'Image has no width and height (and no aspect-ratio): it will shift the layout when it loads.', img, { src: img.currentSrc || img.src });
      if (hasAttrs && img.naturalWidth) {
        let dims = img;
        const pic = img.closest('picture');
        if (pic) for (const s of pic.querySelectorAll('source')) {
          if ((!s.media || matchMedia(s.media).matches) && s.hasAttribute('width') && s.hasAttribute('height')) { dims = s; break; }
          if (!s.media || matchMedia(s.media).matches) break;
        }
        const a1 = img.naturalWidth / img.naturalHeight, a2 = +dims.getAttribute('width') / +dims.getAttribute('height');
        if (Math.abs(a1 - a2) / a1 > 0.02) add(warns, 'image-ratio', `width/height say ${a2.toFixed(3)} but the file is ${a1.toFixed(3)}: wrong reserved space or a stretched image.`, img, { src: img.currentSrc || img.src });
      }
      if (!img.hasAttribute('alt')) add(fails, 'image-alt', 'Image has no alt attribute (use alt="" for decoration).', img);
      if (img.naturalWidth && !/\.svg($|\?)/.test(img.currentSrc || img.src)) {
        const r = img.getBoundingClientRect(), need = r.width * Math.min(devicePixelRatio || 1, 2);
        let px = img.naturalWidth;
        if (img.srcset && img.currentSrc) px = await new Promise(res => { const t = new Image(); t.onload = () => res(t.naturalWidth); t.onerror = () => res(img.naturalWidth); t.src = img.currentSrc; });
        if (r.width > 40 && px < need * 0.75) add(warns, 'image-res', `Image shown at ${Math.round(r.width)}px needs about ${Math.round(need)}px but the file is ${px}px: it will look soft.`, img);
      }
    }

    if (on('zoom-res')) for (const el of document.querySelectorAll('[data-zoom]')) {
      const src = el.matches('img, canvas') ? el : el.querySelector('img, canvas');
      if (!src || !visible(src)) continue;
      const factor = parseFloat(el.dataset.zoom) || 2, r = src.getBoundingClientRect();
      let px = src.tagName === 'CANVAS' ? src.width : src.naturalWidth;
      if (el.dataset.zoomSrc) px = await new Promise(res => { const t = new Image(); t.onload = () => res(t.naturalWidth); t.onerror = () => res(0); t.src = el.dataset.zoomSrc; });
      const need = r.width * factor * Math.min(devicePixelRatio || 1, 2);
      if (!el.hasAttribute('data-zoom-live') && px < need * 0.9) add(fails, 'zoom-res', `A ${factor}x zoom over a ${Math.round(r.width)}px picture needs a source about ${Math.round(need)}px wide, and this one is ${px}px: the magnified view will look soft. Give the loupe its own large source (data-zoom-src), or draw it at the zoomed size when it opens and mark it data-zoom-live.`, src);
    }

    if (on('text-size', 'measure')) {
      let smallText = 0, longLines = 0;
      const told = new Set();
      for (const el of document.querySelectorAll('body *')) {
        const own = [...el.childNodes].filter(n => n.nodeType === 3).reduce((sum, n) => sum + plain(n.data).length, 0);
        if (!own || told.size >= 8 || el.closest('svg, sup, sub, script, style, noscript, [aria-hidden="true"], [role="img"]') || !visible(el)) continue;
        const size = parseFloat(getComputedStyle(el).fontSize), floor = judge.floor(size, own), at = path(el);
        if (!floor || told.has(at)) continue;
        told.add(at);
        add(warns, 'text-size', `Text at ${Math.round(size * 10) / 10}px is under the ${floor}px floor for ${floor === 12 ? 'a small label' : 'anything that is read'}.`, el, { text: plain(el.textContent).slice(0, 60) });
      }
      for (const el of document.querySelectorAll('p')) {
        const long = el.textContent.length;
        if (long <= 80 || !visible(el)) continue;
        const size = parseFloat(getComputedStyle(el).fontSize);
        if (phone && size < 15.5) smallText++;
        if (long > 200 && el.getBoundingClientRect().width / (size * 0.5) > 95) longLines++;
      }
      if (smallText) add(warns, 'text-size', `${smallText} paragraph(s) under 16px on a phone.`);
      if (longLines) add(warns, 'measure', `${longLines} paragraph(s) run well past 75 characters a line; set a max-width in ch.`);
    }

    if (on('input-zoom')) for (const el of document.querySelectorAll('input:not([type="checkbox"]):not([type="radio"]):not([type="range"]):not([type="hidden"]):not([type="color"]):not([type="file"]):not([type="button"]):not([type="submit"]):not([type="reset"]):not([type="image"]), select, textarea')) {
      if (!visible(el)) continue;
      const fs = parseFloat(getComputedStyle(el).fontSize);
      if (fs < 16) add(phone ? fails : warns, 'input-zoom', `Form field font-size is ${fs}px; under 16px iOS zooms the page when it is focused.`, el);
    }

    if (on('word-split')) for (const el of document.querySelectorAll('h1, h2, h3')) {
      if (!visible(el)) continue;
      const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
      let split = null;
      for (let n = walker.nextNode(); n && !split; n = walker.nextNode()) {
        if (!visible(n.parentElement)) continue;
        for (const m of n.data.matchAll(/[^\s\-\u2010-\u2014/]{2,}/g)) {
          const range = document.createRange();
          range.setStart(n, m.index); range.setEnd(n, m.index + m[0].length);
          const rows = [...range.getClientRects()].filter(r => r.width > 1);
          if (rows.some(r => Math.abs(r.top - rows[0].top) > r.height * 0.5)) { split = { word: m[0], wide: rows.reduce((sum, r) => sum + r.width, 0), size: parseFloat(getComputedStyle(n.parentElement).fontSize) }; break; }
        }
      }
      if (split) {
        const fit = Math.floor(split.size / split.wide * 990) / 10;
        add(fails, 'word-split', `"${split.word}" breaks across two lines in this ${el.tagName.toLowerCase()} at ${W}px. A heading never splits a word: size it so its longest word fits the column at every width (clamp it to the container, or let it shrink with cqi), and keep hyphens out of display type.`, el, { text: plain(el.textContent).slice(0, 60), word: split.word, now: Math.round(split.size), fit });
      }
    }

    if (on('lonely-word')) for (const el of document.querySelectorAll('h1, h2, h3')) {
      if (!visible(el)) continue;
      const word = judge.lonely(judge.rows(wordsOf(el)));
      if (word) add(warns, 'lonely-word', `This ${el.tagName.toLowerCase()} leaves "${word}" alone on its last line at ${W}px. Balance the lines (text-wrap: balance), bind the last two words with a no-break space, or break the line by hand where the phrase breaks.`, el, { text: plain(el.textContent).slice(0, 60), word, balanced: /balance/.test(getComputedStyle(el).textWrap || getComputedStyle(el).textWrapStyle || '') });
    }

    if (on('loose-stop')) for (const el of document.querySelectorAll('h1, h2, h3, p, li, dd, blockquote, figcaption')) {
      if (!visible(el) || !el.firstElementChild) continue;
      const mark = judge.loose(judge.rows(wordsOf(el)));
      if (mark) add(fails, 'loose-stop', `A line of this ${el.tagName.toLowerCase()} starts with "${mark}" at ${W}px: the mark came loose from the button or link before it. Wrap the two in one element with white-space: nowrap, or keep the mark inside the control.`, el, { text: plain(el.textContent).slice(0, 60), mark });
    }

    if (on('label-wrap')) for (const el of document.querySelectorAll('button, [role="button"], summary, a[href]')) {
      if (!visible(el)) continue;
      const cs = getComputedStyle(el);
      const drawn = el.tagName !== 'A' || parseFloat(cs.borderTopWidth) > 0 || !/^(transparent|rgba\(0, 0, 0, 0\))$/.test(cs.backgroundColor);
      if (!drawn) continue;
      const words = wordsOf(el);
      if (new Set(words.map(w => w.block)).size !== 1) continue;
      const rows = judge.rows(words), how = judge.label(rows);
      if (how) add(warns, 'label-wrap', `The label "${plain(el.textContent).slice(0, 40)}" ${how === 'lonely' ? 'drops one word to a second line' : `wraps to ${rows.length} lines`} at ${W}px. A button says its words on one line: keep it whole (white-space: nowrap) and let the row of buttons wrap or stack, or cut the label.`, el, { text: plain(el.textContent).slice(0, 60), lines: rows.length });
    }

    if (on('breaks-apart')) {
      const seen = new Set();
      const report = (what, el) => {
        if (seen.has(el)) return;
        seen.add(el);
        add(fails, 'breaks-apart', `"${plain(what).slice(0, 40)}" breaks across two lines at ${W}px. A name, a price, a time and a button's word stay whole: give the column room, set the text smaller here, or hold the parts together with a no-break space.`, el, { text: plain(what).slice(0, 60), alone: plain(el.textContent) === plain(what) });
      };
      for (const el of document.querySelectorAll('a[href], button, [role="button"], [role="tab"], summary, label, h4, h5, h6, dt, th, td, strong, figcaption, [data-name]')) {
        if (!visible(el) || el.querySelector('p, li, a, button') || (getComputedStyle(el).hyphens === 'auto' && el.closest('p'))) continue;
        const cut = wordsOf(el).find(w => w.broken && judge.whole(w.text));
        if (cut) report(cut.text, el);
      }
      const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
      const range = document.createRange();
      for (let t = walker.nextNode(); t; t = walker.nextNode()) {
        if (!/\d/.test(t.data) || t.parentElement.closest('[aria-hidden="true"], script, style, noscript, svg')) continue;
        for (const value of judge.values(t.data)) {
          range.setStart(t, value.index); range.setEnd(t, value.index + value.text.length);
          const rows = [...range.getClientRects()].filter(r => r.width > 1);
          if (rows.length && rows.some(r => Math.abs(r.top - rows[0].top) > r.height * 0.5) && visible(t.parentElement)) report(value.text, t.parentElement);
        }
      }
    }

    const links = headerLinks().filter(visible).map(a => ({ text: nameOf(a).slice(0, 40), href: hrefOf(a) }));
    if (on('nav-lost') && W <= (opts.deskLinks ? 1024 : 760)) {
      const bars = headerBars();
      const folded = headerLinks().filter(a => !visible(a) && !a.closest('[hidden]')).map(a => ({ text: nameOf(a).slice(0, 40), href: hrefOf(a) }));
      let lost = judge.navLost(opts.deskLinks || folded, linksInReach(bars));
      if (lost.length) lost = judge.navLost(lost, await linksBehindButtons(bars));
      if (lost.length) add(fails, 'nav-lost', `${lost.length === 1 ? 'A header link is' : `${lost.length} header links are`} gone at ${W}px, with no button that brings ${lost.length === 1 ? 'it' : 'them'} back: ${lost.slice(0, 6).map(l => `"${l.text}"`).join(', ')}. Hiding a link is fine only when a menu button opens it: give the bar a button (aria-expanded, aria-controls) and an animated sheet that holds every link (sauce-nav-footer).`, bars[0], { text: lost.map(l => l.text).join(', ').slice(0, 60), lost });
    }

    if (on('phone-scrollbar') && (W <= 760 || matchMedia('(pointer: coarse)').matches) && document.documentElement.scrollHeight > H * 1.5) {
      const bars = [...document.querySelectorAll('.rail, .sbar, [data-page-scrollbar]')].filter(el => getComputedStyle(el).display !== 'none' && getComputedStyle(el).position === 'fixed');
      if (getComputedStyle(document.documentElement).scrollbarWidth !== 'none' || !bars.length) {
        add(fails, 'phone-scrollbar', `At ${W}px on a touch screen the page scrolls with the browser's own bar. A phone or tablet gets the style's own slim line instead: the rail's phone form in sauce-scrollbar, never the system bar and never the desktop rail shrunk.`);
      } else {
        for (const bar of bars) {
          const r = bar.getBoundingClientRect();
          const across = r.height >= r.width ? r.width : r.height;
          const wide = [...bar.querySelectorAll('*')].filter(n => !n.closest('.rail-tag, .sbar-tag') && n.getClientRects().length && getComputedStyle(n).display !== 'none' && getComputedStyle(n).visibility !== 'hidden').map(n => n.getBoundingClientRect()).map(b => r.height >= r.width ? b.width : b.height);
          const most = Math.max(across, ...wide);
          if (most > 16) add(fails, 'phone-scrollbar', `The page's scroll indicator is ${Math.round(most)}px across at ${W}px. On a touch screen it is a slim line, 16px across at most (its 44px grab area sits round it unseen): give the style a phone form, not its desktop drawing shrunk.`, bar);
        }
      }
    }

    if (on('phone-bar') && W <= 600) {
      const bar = document.querySelector('[data-nav]') || [...document.querySelectorAll('header')].find(h => /fixed|sticky/.test(getComputedStyle(h).position));
      if (bar && /fixed|sticky/.test(getComputedStyle(bar).position)) {
        const br = bar.getBoundingClientRect();
        const shown = el => { const r = el.getBoundingClientRect(); const cs = getComputedStyle(el); return r.width > 1 && r.height > 1 && cs.visibility !== 'hidden' && r.bottom > 0 && r.right > 0 && r.left < W; };
        const controls = [...bar.querySelectorAll('a[href], button, [role="button"], input, select')].filter(el => shown(el) && !el.matches('[data-nav-skip], [data-nav-open], [aria-expanded]'));
        const extra = controls.slice(1);
        const tall = extra.find(el => { const r = el.getBoundingClientRect(); return r.height > 48 || r.top < br.top - 1 || r.bottom > br.bottom + 1; });
        if (extra.length > 1) add(fails, 'phone-bar', `The bar holds ${controls.length + 1} controls at ${W}px. On a phone the bar is the mark and the menu, with one small action at most (a bag count, a search icon); links and buttons move into the animated menu or a dock in thumb reach at the bottom.`, extra[1]);
        else if (tall) add(fails, 'phone-bar', `A control in the bar is ${Math.round(tall.getBoundingClientRect().height)}px tall or hangs past the bar at ${W}px. On a phone the bar's one extra action stays a small mark inside it; a larger object, like a hanging tag or a card, moves to a dock at the bottom in thumb reach.`, tall);
      }
    }

    if (on('thumb-centre')) for (const bar of document.querySelectorAll('.rail, .sbar, [data-page-scrollbar]')) {
      if (getComputedStyle(bar).display === 'none' || getComputedStyle(bar).position !== 'fixed') continue;
      const rr = bar.getBoundingClientRect();
      const across = rr.height >= rr.width;
      const mid = r => across ? r.left + r.width / 2 : r.top + r.height / 2;
      const parts = [];
      const drawn = (el, which) => {
        if (!el) return;
        const cs = getComputedStyle(el, which);
        if (which && (cs.content === 'none' || cs.content === 'normal')) return;
        if (cs.display === 'none' || cs.visibility === 'hidden') return;
        if (which) {
          const w = parseFloat(across ? cs.width : cs.height), at = parseFloat(across ? cs.left : cs.top), b = el.getBoundingClientRect();
          if (w > 0 && w < (across ? rr.width : rr.height) && isFinite(at)) parts.push([which, (across ? b.left : b.top) + at + w / 2]);
          return;
        }
        const b = el.getBoundingClientRect();
        if (b.width > 0 && b.height > 0) parts.push([el.className.baseVal ?? el.className, mid(b)]);
      };
      drawn(bar.querySelector('.rail-track, .sbar-track'), '::before');
      drawn(bar.querySelector('.rail-thumb, .sbar-thumb'), '::before');
      drawn(bar.querySelector('.rail-line'));
      drawn(bar.querySelector('.rail-head'));
      const mark = bar.querySelector('.rail-marker svg');
      if (mark && getComputedStyle(bar.querySelector('.rail-marker')).display !== 'none') {
        const kids = [...mark.children].map(k => k.getBoundingClientRect()).filter(b => b.width > 0);
        if (kids.length) parts.push(['marker', mid({ left: Math.min(...kids.map(b => b.left)), width: Math.max(...kids.map(b => b.right)) - Math.min(...kids.map(b => b.left)), top: Math.min(...kids.map(b => b.top)), height: Math.max(...kids.map(b => b.bottom)) - Math.min(...kids.map(b => b.top)) })]);
      }
      if (parts.length < 2) continue;
      const xs = parts.map(p => p[1]), off = Math.max(...xs) - Math.min(...xs);
      if (off > 1.5) add(fails, 'thumb-centre', `The scroll indicator's pieces sit ${off.toFixed(1)}px apart across the bar at ${W}px (${parts.map(p => p[0]).join(', ')}). The thumb, its drawing and the line it rides on share one centre line, and a drawn thumb turns about its own centre: place each piece from the bar's middle, not from a fixed edge offset that only holds at one width.`, bar);
    }

    if (on('mark-off-screen') && window.__sauceMarks) {
      const off = window.__sauceMarks.labels().filter(l => {
        const cs = getComputedStyle(l.canvas);
        if (cs.display === 'none' || cs.visibility === 'hidden' || +cs.opacity === 0) return false;
        const cr = l.canvas.getBoundingClientRect();
        if (l.right < cr.left || l.left > cr.right || l.bottom < cr.top || l.top > cr.bottom) return false;
        const box = clippedBy(l.canvas);
        if (box && /auto|scroll/.test(getComputedStyle(box).overflowX)) return false;
        return l.left < 2 || l.right > W - 2;
      });
      if (off.length) {
        const words = [...new Set(off.map(l => l.text))].slice(0, 4).map(t => `"${t}"`).join(', ');
        add(fails, 'mark-off-screen', `${off.length} label${off.length > 1 ? 's' : ''} drawn on a canvas run${off.length > 1 ? '' : 's'} off the side of the screen at ${W}px (${words}). A label is there to be read, so it stays whole inside the screen: lay the drawing out from the column and its gutter at every width, not from a fixed inset, or drop the labels at this size.`, off[0].canvas);
      }
    }

    if (on('sticky-gap')) {
      const bar = document.querySelector('[data-nav]') || [...document.querySelectorAll('header')].find(h => /fixed|sticky/.test(getComputedStyle(h).position));
      if (bar && /fixed|sticky/.test(getComputedStyle(bar).position)) {
        const html = document.documentElement;
        const freeze = document.createElement('style');
        freeze.textContent = '*, *::before, *::after { transition: none !important; }';
        document.head.append(freeze);
        const was = [bar.hasAttribute('data-hidden'), html.hasAttribute('data-nav-hidden')];
        const alpha = c => { const m = c.match(/rgba?\(([^)]+)\)/); if (!m) return 0; const p = m[1].split(/[\s,/]+/).filter(Boolean); return p.length > 3 ? parseFloat(p[3]) * (p[3].includes('%') ? 0.01 : 1) : 1; };
        const bars = [...document.querySelectorAll('body *')].filter(el => {
          if (el === bar || bar.contains(el) || el.closest('[data-nav-sheet], dialog')) return false;
          const cs = getComputedStyle(el);
          if (cs.position !== 'sticky' || cs.top === 'auto' || !visible(el)) return false;
          return el.getBoundingClientRect().width >= W * 0.7 && alpha(cs.backgroundColor) >= 0.9;
        });
        const states = [[false, 'shown']];
        bar.toggleAttribute('data-hidden', true); html.toggleAttribute('data-nav-hidden', true);
        const hides = bar.getBoundingClientRect().bottom < 8;
        bar.toggleAttribute('data-hidden', false); html.toggleAttribute('data-nav-hidden', false);
        if (hides) states.push([true, 'hidden']);
        const seen = new Set();
        for (const [hidden, label] of states) {
          bar.toggleAttribute('data-hidden', hidden); html.toggleAttribute('data-nav-hidden', hidden);
          const edge = Math.max(0, bar.getBoundingClientRect().bottom);
          for (const el of bars) {
            if (seen.has(el)) continue;
            const top = parseFloat(getComputedStyle(el).top);
            if (top > edge + 8) {
              seen.add(el);
              add(fails, 'sticky-gap', `This bar sticks ${Math.round(top)}px from the top, but with the header ${label} the header ends at ${Math.round(edge)}px, so a ${Math.round(top - edge)}px band of page scrolls past above the bar. A stuck bar follows the header: put data-stick on it, or set its top to var(--nav-now), so it rises when the header slides away.`, el);
            }
          }
        }
        bar.toggleAttribute('data-hidden', was[0]); html.toggleAttribute('data-nav-hidden', was[1]);
        bar.getBoundingClientRect();
        freeze.remove();
      }
    }

    if (on('heading-lines')) for (const el of document.querySelectorAll('h1, h2, h3')) {
      if (!visible(el)) continue;
      const n = lines(el), max = phone ? 3 : 2;
      if (n > max) add(warns, 'heading-lines', `${el.tagName.toLowerCase()} runs ${n} lines at ${W}px (the limit is ${max}).`, el, { text: el.textContent.trim().slice(0, 60) });
    }

    if (on('hero-framing', 'mark-covered') && W >= 900 && scrollY < 4) {
      const pics = [...document.querySelectorAll('img, picture, canvas, video, svg, [data-hero-subject]')].filter(el => !el.closest('header, nav, footer, [data-nav], button, a') && visible(el)).map(el => [el, el.getBoundingClientRect()]).filter(([el, r]) => (r.top < H * 0.6 || el.matches('[data-hero-subject]')) && r.bottom > 0 && r.width < W * 0.98);
      const marked = pics.find(([el]) => el.matches('[data-hero-subject]'));
      const [el, r] = marked || pics.sort((a, b) => b[1].width * b[1].height - a[1].width * a[1].height)[0] || [];
      if (el && r.width * r.height > W * H * 0.04) {
        const cx = (r.left + r.right) / 2 / W, cy = (r.top + r.bottom) / 2 / H, tall = Math.min(r.bottom, H) - Math.max(r.top, 0);
        if (tall < H * 0.4) add(warns, 'hero-framing', `The hero's subject is ${Math.round(tall / H * 100)}% of the screen's height. A cover subject fills about 55 to 75%: move in, or let it crop off one side generously.`, el);
        else if ((cx < 0.2 || cx > 0.8) && (cy < 0.25 || cy > 0.75)) add(warns, 'hero-framing', 'The hero\'s subject sits in a corner of the first screen. Put its centre on a third line, on the side the type leaves free.', el);
      }
      const title = document.querySelector('h1');
      if (el && title && visible(title) && !title.closest('[data-bleed]')) {
        const rects = [];
        const walker = document.createTreeWalker(title, NodeFilter.SHOW_TEXT);
        const range = document.createRange();
        for (let t = walker.nextNode(); t; t = walker.nextNode()) { if (!t.data.trim()) continue; range.selectNodeContents(t); rects.push(...[...range.getClientRects()].filter(q => q.width > 2 && q.top < H)); }
        const total = rects.reduce((sum, q) => sum + q.width * q.height, 0);
        let hidden = 0, probe = null;
        for (const q of rects) {
          const w = Math.min(q.right, r.right) - Math.max(q.left, r.left), h = Math.min(q.bottom, r.bottom) - Math.max(q.top, r.top);
          if (w > 0 && h > 0) { hidden += w * h; probe ||= [Math.max(q.left, r.left) + w / 2, Math.max(q.top, r.top) + h / 2]; }
        }
        if (total && probe && hidden / total > 0.15) {
          const stack = document.elementsFromPoint(...probe);
          const first = stack.find(n => title.contains(n) || n === el || el.contains(n) || /^(CANVAS|IMG|VIDEO|PICTURE|svg)$/i.test(n.tagName));
          if (first && !title.contains(first)) add(fails, 'mark-covered', `The hero's subject covers ${Math.round(hidden / total * 100)}% of the title "${title.textContent.trim().slice(0, 30)}" at ${W}px. The name stays readable at every width: move the subject beside it, set the name above or below it, or size the name so the subject overlaps no more than a letter's edge.`, title);
        }
      }
    }

    if (on('hero-height') && scrollY < 4 && H >= 500) {
      const title = document.querySelector('h1');
      const hero = title && visible(title) && title.closest('[data-hero], section, [class*="hero"]');
      if (hero && !hero.closest('[data-hero-short]') && !hero.matches('[data-nav], [data-nav] *')) {
        const r = hero.getBoundingClientRect(), bottom = r.bottom + scrollY;
        if (r.height < H * 3) {
          if (bottom < H * 0.9) add(fails, 'hero-height', `The hero ends ${Math.round(bottom)}px down a ${H}px screen, so the next section shows on the first screen. A hero fills the first screen: min-height 100svh, less the header when the header takes room, with the type and the object sized to fill it rather than a gap. A page that opens on a short intro on purpose marks it data-hero-short.`, hero);
          else if (phone && bottom > H + 8) add(fails, 'hero-height', `On a ${W}x${H} phone the hero runs ${Math.round(bottom - H)}px past the first screen. On a phone the whole hero fits the screen it lands on: size the object to the room the type leaves (flex: 1 with min-height: 0, or a height in svh), crop it, or let only its top show and finish it in the next section.`, hero);
        }
      }
    }

    if (on('clipped')) for (const el of document.querySelectorAll('h1, h2, h3, h4, p, a, button, li, span, td')) {
      if (!visible(el) || !el.textContent.trim()) continue;
      const cs = getComputedStyle(el);
      if ((cs.overflowX === 'hidden' || cs.overflow === 'hidden' || cs.overflowX === 'clip') && el.scrollWidth > el.clientWidth + 2 && cs.textOverflow !== 'ellipsis') {
        add(warns, 'clipped', 'Text is cut off by overflow: hidden.', el, { text: plain(el.textContent).slice(0, 60), over: el.scrollWidth - el.clientWidth });
      }
    }

    if (on('ink-clipped')) {
      const ctx = document.createElement('canvas').getContext('2d');
      const boxes = new Map();
      const clipBox = n => {
        if (boxes.has(n)) return boxes.get(n);
        const cs = getComputedStyle(n);
        let box = null;
        const y = cs.overflowY === 'hidden' || cs.overflowY === 'clip', x = cs.overflowX === 'hidden' || cs.overflowX === 'clip';
        if (y || x) {
          const r = n.getBoundingClientRect();
          if (r.height > 4 && r.width > 4)
            box = {
              top: y ? r.top + parseFloat(cs.borderTopWidth) : -Infinity, bottom: y ? r.bottom - parseFloat(cs.borderBottomWidth) : Infinity,
              left: x ? r.left + parseFloat(cs.borderLeftWidth) : -Infinity, right: x ? r.right - parseFloat(cs.borderRightWidth) : Infinity, el: n,
            };
        }
        boxes.set(n, box);
        return box;
      };
      const seenEl = new Set(), scrolls = new Map();
      const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
      let count = 0;
      for (let t = walker.nextNode(); t && count < 4000; t = walker.nextNode()) {
        const text = t.textContent.replace(/\s+/g, ' ').trim();
        const p = t.parentElement;
        if (!text || !p || seenEl.has(p) || p.closest('[data-bleed], [aria-hidden="true"], script, style, noscript, svg')) continue;
        const clippers = [];
        let scrollX = false, scrollY = false;
        for (let n = p; n && n !== document.documentElement; n = n.parentElement) {
          const b = clipBox(n);
          if (b && !(scrollX && scrollY)) clippers.push(scrollX || scrollY ? { ...b, ...(scrollX && { left: -Infinity, right: Infinity }), ...(scrollY && { top: -Infinity, bottom: Infinity }) } : b);
          if (!scrolls.has(n)) { const ns = getComputedStyle(n); scrolls.set(n, [/auto|scroll/.test(ns.overflowX), /auto|scroll/.test(ns.overflowY)]); }
          scrollX = scrollX || scrolls.get(n)[0];
          scrollY = scrollY || scrolls.get(n)[1];
        }
        if (!clippers.length || !visible(p)) continue;
        const range = document.createRange(); range.selectNodeContents(t);
        const rects = range.getClientRects();
        if (rects.length !== 1 || rects[0].width < 2) continue;
        count++;
        const cs = getComputedStyle(p), fs = parseFloat(cs.fontSize);
        ctx.font = `${cs.fontStyle} ${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
        ctx.letterSpacing = cs.letterSpacing === 'normal' ? '0px' : cs.letterSpacing;
        const shown = cs.textTransform === 'uppercase' ? text.toUpperCase() : cs.textTransform === 'lowercase' ? text.toLowerCase() : text;
        const m = ctx.measureText(shown);
        if (!m.fontBoundingBoxAscent) continue;
        const base = rects[0].top + m.fontBoundingBoxAscent;
        const inkTop = base - m.actualBoundingBoxAscent, inkBottom = base + m.actualBoundingBoxDescent;
        const drawn = m.width > 0 ? rects[0].width / m.width : 1;
        const inkLeft = rects[0].left - m.actualBoundingBoxLeft * drawn, inkRight = rects[0].left + m.actualBoundingBoxRight * drawn;
        const tol = Math.max(1.5, fs * 0.015);
        for (const b of clippers) {
          if (inkBottom <= b.top || inkTop >= b.bottom || inkRight <= b.left || inkLeft >= b.right) continue;
          const cuts = { 'off the top': b.top - inkTop, 'off the bottom': inkBottom - b.bottom, 'off the left': b.left - inkLeft, 'off the right': inkRight - b.right };
          const [where, by] = Object.entries(cuts).sort((a, c) => c[1] - a[1])[0];
          if (by > tol) {
            seenEl.add(p);
            const side = `${Math.round(by)}px ${where}`;
            add(fails, 'ink-clipped', `Letters are cut off, ${side} (${Math.round(fs)}px text, line-height ${cs.lineHeight}, clipped by ${b.el.tagName.toLowerCase()}${b.el.className && typeof b.el.className === 'string' ? '.' + b.el.className.trim().split(/\s+/)[0] : ''}). Give the clipping box room (padding, a taller line-height, a size that fits its column at every width), or add data-bleed if the bleed is deliberate.`, p, { text: text.slice(0, 60), over: Math.round(by), side: where, clip: path(b.el) });
            break;
          }
        }
      }
    }

    if (on('text-spill')) {
      const framed = new Map();
      const frameOf = el => {
        if (framed.has(el)) return framed.get(el);
        let f = null;
        for (let n = el; n && n !== document.body; n = n.parentElement) {
          const cs = getComputedStyle(n);
          if (cs.overflowX !== 'visible' || cs.clipPath !== 'none') break;
          const bl = parseFloat(cs.borderLeftWidth), br = parseFloat(cs.borderRightWidth);
          if ((bl > 0 && cs.borderLeftStyle !== 'none') || (br > 0 && cs.borderRightStyle !== 'none')) {
            const r = n.getBoundingClientRect();
            f = { el: n, left: r.left + bl, right: r.right - br };
            break;
          }
        }
        framed.set(el, f);
        return f;
      };
      const seen = new Set();
      const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
      const range = document.createRange();
      for (let t = walker.nextNode(), n = 0; t && n < 3000; t = walker.nextNode()) {
        const p = t.parentElement;
        if (!p || !t.data.trim() || seen.has(p) || p.closest('[data-bleed], [aria-hidden="true"], script, style, noscript, svg') || !visible(p)) continue;
        const f = frameOf(p);
        if (!f || seen.has(f.el)) continue;
        n++;
        range.selectNodeContents(t);
        const over = Math.max(0, ...[...range.getClientRects()].filter(r => r.width > 1).map(r => Math.max(f.left - r.left, r.right - f.right)));
        if (over > 1.5) {
          seen.add(p); seen.add(f.el);
          add(fails, 'text-spill', `Words run ${Math.round(over)}px past the border of their box. Let them wrap (min-width: 0 on the grid or flex item, overflow-wrap: anywhere for an address or a code), give the box room, or set the text smaller at this width.`, p, { text: plain(t.data).slice(0, 60), over: Math.round(over), nowrap: getComputedStyle(p).whiteSpace === 'nowrap' });
        }
      }
    }

    if (on('ink-overlap')) {
      const ctx = document.createElement('canvas').getContext('2d');
      const lines = [];
      const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
      const range = document.createRange();
      for (let t = walker.nextNode(); t && lines.length < 400; t = walker.nextNode()) {
        const p = t.parentElement;
        if (!p || !t.data.trim() || t.data.length > 400 || p.closest('[data-bleed], [aria-hidden="true"], script, style, noscript, svg')) continue;
        const cs = getComputedStyle(p), fs = parseFloat(cs.fontSize);
        if (fs < 28 || !visible(p)) continue;
        let block = p;
        while (block.parentElement && /^(inline|contents)/.test(getComputedStyle(block).display)) block = block.parentElement;
        let cur = null;
        for (let i = 0; i < t.data.length; i++) {
          if (/\s/.test(t.data[i])) { if (cur) cur.text += ' '; continue; }
          range.setStart(t, i); range.setEnd(t, i + 1);
          const r = range.getClientRects()[0];
          if (!r || !r.width) continue;
          if (!cur || Math.abs(r.top - cur.top) > r.height * 0.5) { cur = { top: r.top, left: r.left, right: r.right, text: '', block, cs, fs, el: p }; lines.push(cur); }
          cur.text += t.data[i]; cur.left = Math.min(cur.left, r.left); cur.right = Math.max(cur.right, r.right);
        }
      }
      for (const L of lines) {
        const cs = L.cs;
        ctx.font = `${cs.fontStyle} ${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
        ctx.letterSpacing = cs.letterSpacing === 'normal' ? '0px' : cs.letterSpacing;
        const txt = L.text.trim();
        const shown = cs.textTransform === 'uppercase' ? txt.toUpperCase() : cs.textTransform === 'lowercase' ? txt.toLowerCase() : txt;
        const m = ctx.measureText(shown);
        L.ok = !!m.fontBoundingBoxAscent;
        const base = L.top + (m.fontBoundingBoxAscent || 0);
        L.inkTop = base - m.actualBoundingBoxAscent; L.inkBottom = base + m.actualBoundingBoxDescent;
      }
      const hit = new Set();
      for (const a of lines) for (const b of lines) {
        if (a === b || !a.ok || !b.ok || a.block !== b.block || b.top <= a.top + 4 || hit.has(a.block)) continue;
        if (Math.min(a.right, b.right) - Math.max(a.left, b.left) < 8) continue;
        const over = a.inkBottom - b.inkTop, fs = Math.max(a.fs, b.fs);
        if (over > Math.max(2, fs * 0.06)) {
          hit.add(a.block);
          add(fails, 'ink-overlap', `Lines of large type collide: the letters of one line run ${Math.round(over)}px into the next (${Math.round(fs)}px text, line-height ${a.cs.lineHeight}). Open the line-height (capitals need about .9 or more once they wrap), or add data-bleed if the overlap is deliberate.`, a.block, { text: (a.text + ' / ' + b.text).slice(0, 80), over: Math.round(over), leading: Math.ceil((b.top - a.top + over + 2) / fs * 100) / 100 });
        }
      }
    }

    if (on('selection-overlap', 'selection-ground')) {
      const ctx = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
      const rgba = c => {
        if (!c || c === 'transparent') return null;
        ctx.clearRect(0, 0, 1, 1); ctx.fillStyle = '#0000'; ctx.fillStyle = c; ctx.fillRect(0, 0, 1, 1);
        const [r, g, b, a] = ctx.getImageData(0, 0, 1, 1).data;
        return a < 13 ? null : [r, g, b, a / 255];
      };
      const lum = c => c.slice(0, 3).map(v => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }).reduce((t, v, i) => t + v * [0.2126, 0.7152, 0.0722][i], 0);
      const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((m, n) => n - m); return (x + 0.05) / (y + 0.05); };
      const over = (top, under) => top[3] >= 1 ? top : top.slice(0, 3).map((v, i) => Math.round(v * top[3] + under[i] * (1 - top[3])));
      const groundOf = el => {
        for (let n = el; n && n !== document.documentElement; n = n.parentElement) {
          const cs = getComputedStyle(n);
          if (cs.backgroundImage !== 'none') return null;
          const own = rgba(cs.backgroundColor);
          if (own && own[3] > 0.9) return own;
        }
        return rgba(getComputedStyle(document.documentElement).backgroundColor) || [255, 255, 255, 1];
      };
      const owners = new Set();
      const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
      for (let t = walker.nextNode(); t && owners.size < 300; t = walker.nextNode()) {
        const p = t.parentElement;
        if (p && t.data.trim() && !p.closest('[aria-hidden="true"], script, style, noscript, svg, [data-bleed]') && getComputedStyle(p).userSelect !== 'none') owners.add(p);
      }
      const seenGround = new Set(), seenTight = new Set();
      for (const el of owners) {
        if (!visible(el)) continue;
        const cs = getComputedStyle(el), sel = getComputedStyle(el, '::selection');
        const box = rgba(sel.backgroundColor), ink = rgba(sel.color), ground = groundOf(el);
        const fs = parseFloat(cs.fontSize), lh = parseFloat(cs.lineHeight);
        let block = el;
        while (block.parentElement && /^(inline|contents)/.test(getComputedStyle(block).display)) block = block.parentElement;
        if (box && lh && lh < fs * 0.99 && !seenTight.has(block) && lines(block) > 1) {
          seenTight.add(block);
          add(fails, 'selection-overlap', `Selecting this text paints boxes that cover the line above (${Math.round(fs)}px text, line-height ${cs.lineHeight}). Tight type selects by its ink alone: ::selection { background: transparent; color: var(--accent-ink) } (base.css does it for headings; add data-tight here).`, block, { text: el.textContent.trim().slice(0, 60) });
        }
        if (!ground || !ink) continue;
        const key = `${ground}|${box}|${ink}`;
        if (seenGround.has(key)) continue;
        seenGround.add(key);
        const fill = box ? over(box, ground) : ground;
        if (box && ratio(fill, ground) < 1.4) add(fails, 'selection-ground', `Selected text here is painted in a box the same colour as its section (${ratio(fill, ground).toFixed(2)} to 1), so a selection cannot be seen. Each section with its own ground declares its own --bg, --ink and --accent, and ::selection follows them.`, el, { text: el.textContent.trim().slice(0, 60) });
        else if (ratio(ink, fill) < (box ? 4.5 : 3)) add(fails, 'selection-ground', `Selected text here is ${ratio(ink, fill).toFixed(2)} to 1 against ${box ? 'its selection box' : 'its section'}. Each section with its own ground declares its own --bg, --ink and --accent, and ::selection follows them.`, el, { text: el.textContent.trim().slice(0, 60) });
      }
    }

    if (on('fixed-chrome')) {
      let chrome = 0;
      for (const el of document.body.querySelectorAll('*')) {
        const cs = getComputedStyle(el);
        if ((cs.position === 'fixed' || cs.position === 'sticky') && visible(el)) {
          const r = el.getBoundingClientRect();
          if (r.width > W * 0.6 && r.height < H * 0.5 && (r.top <= 1 || r.bottom >= H - 1) && cs.pointerEvents !== 'none') chrome += r.height;
        }
      }
      if (phone && chrome > H * 0.2) add(warns, 'fixed-chrome', `Fixed or sticky bars cover ${Math.round(chrome)}px of a ${H}px screen (${Math.round(chrome / H * 100)}%).`);
    }

    if (on('past-end')) {
      const html = document.documentElement;
      const layoutEnd = Math.max(innerHeight, html.getBoundingClientRect().bottom + scrollY + parseFloat(getComputedStyle(html).marginBottom));
      const extra = html.scrollHeight - layoutEnd;
      if (extra > 2) {
        const clips = n => { for (let a = n.parentElement; a && a !== html; a = a.parentElement) { const o = getComputedStyle(a).overflowY; if (o !== 'visible') return true; } return false; };
        const out = [...document.body.querySelectorAll('*')].filter(el => {
          if (getComputedStyle(el).position === 'fixed' || clips(el)) return false;
          return el.getBoundingClientRect().bottom + scrollY > layoutEnd + 1;
        });
        const outer = out.filter(el => !out.includes(el.parentElement));
        add(fails, 'past-end', `The page runs ${Math.round(extra)}px past its last element, so it scrolls on beyond the footer and snaps back. Nothing may stick out below the page: a start state near the end fades instead of moving, and a decoration there is clipped by its section.`, outer[0], { items: outer.slice(0, 6).map(el => ({ at: path(el), size: `${Math.round(el.getBoundingClientRect().bottom + scrollY - layoutEnd)}px below` })) });
      }
    }

    if (on('bounce')) {
      const html = document.documentElement;
      if (html.scrollHeight > innerHeight + 2 && getComputedStyle(html).overscrollBehaviorY !== 'none') {
        add(warns, 'bounce', 'The page bounces past the footer on a trackpad or a phone, and inside an embed the wheel carries on into the host page. Set html { overscroll-behavior-y: none } (base.css does).');
      }
    }

    if (on('under-rail')) {
      const rail = [...document.querySelectorAll('.rail')].find(el => getComputedStyle(el).position === 'fixed' && getComputedStyle(el).display !== 'none' && el.getBoundingClientRect().width > 1);
      if (rail) {
        const box = rail.getBoundingClientRect();
        const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
        const range = document.createRange();
        for (let t = walker.nextNode(), n = 0; t && n < 3000; t = walker.nextNode(), n++) {
          const p = t.parentElement;
          if (!p || !t.data.trim() || rail.contains(p) || p.closest('[data-nav], [data-nav-sheet], dialog[open], [aria-hidden="true"], script, style, noscript') || !visible(p)) continue;
          range.selectNodeContents(t);
          const under = [...range.getClientRects()].find(r => r.width > 1 && r.bottom > Math.max(0, box.top) && r.top < Math.min(H, box.bottom) && r.right > box.left - 4);
          if (under) {
            add(fails, 'under-rail', `Words reach the page's scroll rail: "${t.data.trim().slice(0, 40)}" ends ${Math.round(box.left - under.right)}px from it, and needs at least 4px clear. A scrollbar never sits on content: keep the column clear of the rail at every width (a wider gutter, or a slimmer rail).`, p);
            break;
          }
        }
      }
    }

    if (on('half-hidden')) {
      const paints = (el, stop) => {
        for (let n = el; n && n !== stop && !n.contains(stop); n = n.parentElement) {
          const cs = getComputedStyle(n);
          if (cs.position === 'fixed' || cs.position === 'sticky') return false;
          const alpha = cs.backgroundColor.match(/[\d.]+/g);
          if (alpha && (alpha.length < 4 || +alpha[3] > 0.5)) return true;
        }
        return false;
      };
      const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
      const range = document.createRange(), told = new Set();
      for (let t = walker.nextNode(), n = 0; t && n < 3000 && told.size < 4; t = walker.nextNode(), n++) {
        const p = t.parentElement;
        if (!p || !t.data.trim() || told.has(p) || p.closest('[aria-hidden="true"], [data-bleed], script, style, noscript') || !visible(p) || getComputedStyle(p).pointerEvents === 'none') continue;
        const clip = clippedBy(p)?.getBoundingClientRect();
        range.selectNodeContents(t);
        for (const r of range.getClientRects()) {
          const line = { left: Math.max(r.left, clip ? clip.left : 0, 0), right: Math.min(r.right, clip ? clip.right : W, W) }, y = (r.top + r.bottom) / 2;
          if (line.right - line.left < 24 || y < 1 || y > H - 1 || (clip && (y < clip.top || y > clip.bottom))) continue;
          let cover = null;
          const tuck = judge.tucked(line, x => {
            const top = document.elementFromPoint(x, y);
            if (!top || top.contains(p) || p.contains(top) || !paints(top, p)) return true;
            cover = top;
            return false;
          });
          if (!tuck) continue;
          told.add(p);
          add(fails, 'half-hidden', `"${t.data.trim().slice(0, 40)}" runs under ${path(cover)}: its ${tuck.side} end is covered by about ${tuck.over}px. A piece pulled over its column (a negative margin, a wider panel) takes that width from its neighbour, so size the column to what the piece really covers.`, p);
          break;
        }
      }
    }

    if (on('bare-readout')) for (const el of document.querySelectorAll('.rail-tag, .sbar-tag, [data-readout]')) {
      if (!visible(el) || +getComputedStyle(el).opacity === 0) continue;
      if (!/\p{L}/u.test(el.textContent)) add(fails, 'bare-readout', `A floating readout shows only "${el.textContent.trim().slice(0, 12)}". Name what it counts (the section, the step) or hide it until it can.`, el);
    }

    if (on('over-nav')) {
      const nav = document.querySelector('[data-nav]');
      const controls = nav ? [...nav.querySelectorAll('a, button, input, select, [role="button"]')].filter(visible).map(c => ({ c, r: c.getBoundingClientRect() })) : [];
      const floats = new Set();
      for (const el of document.body.querySelectorAll('*')) {
        const pos = getComputedStyle(el).position;
        if (pos !== 'fixed' && pos !== 'sticky') continue;
        if (nav && (nav.contains(el) || el.contains(nav))) continue;
        if (el.closest('[data-nav-sheet], dialog[open]')) continue;
        floats.add(el);
        el.querySelectorAll('*').forEach(k => floats.add(k));
      }
      const hit = new Set();
      for (const el of floats) {
        if (!visible(el)) continue;
        const ghost = getComputedStyle(el).pointerEvents === 'none';
        if (ghost && !el.textContent.trim()) continue;
        const r = el.getBoundingClientRect();
        for (const { c, r: b } of controls) {
          const w = Math.min(r.right, b.right) - Math.max(r.left, b.left), h = Math.min(r.bottom, b.bottom) - Math.max(r.top, b.top);
          if (w <= 1 || h <= 1 || hit.has(c)) continue;
          const top = document.elementFromPoint(Math.max(r.left, b.left) + w / 2, Math.max(r.top, b.top) + h / 2);
          if (ghost || (top && el.contains(top))) {
            hit.add(c);
            add(fails, 'over-nav', `A floating piece covers the header's "${(c.textContent || c.getAttribute('aria-label') || '').trim().slice(0, 30)}" by ${Math.round(w)}x${Math.round(h)}px. Keep it below the header's bottom edge, or out of the header's row.`, el);
          }
        }
      }
    }

    let cls = null;
    if (on('cls')) try {
      cls = await new Promise(res => {
        let v = 0;
        const po = new PerformanceObserver(l => { for (const e of l.getEntries()) if (!e.hadRecentInput) v += e.value; });
        po.observe({ type: 'layout-shift', buffered: true });
        setTimeout(() => { po.disconnect(); res(Math.round(v * 1000) / 1000); }, 50);
      });
      if (cls > 0.1) add(fails, 'cls', `Cumulative layout shift is ${cls} (keep it under 0.1).`);
      else if (cls > 0.05) add(warns, 'cls', `Cumulative layout shift is ${cls}.`);
    } catch (e) {}

    if (on('nav-contrast') && opts.navContrast !== false) {
      const nav = document.querySelector('[data-nav]');
      const pos = nav && getComputedStyle(nav).position;
      if (nav && (pos === 'fixed' || pos === 'sticky')) {
        const ctx = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
        const rgb = c => {
          if (!c || c === 'transparent') return null;
          ctx.clearRect(0, 0, 1, 1); ctx.fillStyle = '#0000'; ctx.fillStyle = c; ctx.fillRect(0, 0, 1, 1);
          const [r, g, b, a] = ctx.getImageData(0, 0, 1, 1).data;
          return a < 128 ? null : [r, g, b];
        };
        const lum = c => c.map(v => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }).reduce((t, v, i) => t + v * [0.2126, 0.7152, 0.0722][i], 0);
        const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((m, n) => n - m); return (x + 0.05) / (y + 0.05); };
        const marked = { dark: [20, 20, 20], light: [240, 240, 240] };
        const groundOf = (link, x, y) => {
          for (let n = link; n && n !== document.documentElement; n = n.parentElement) {
            const own = rgb(getComputedStyle(n).backgroundColor);
            if (own) return own;
            for (const p of ['::before', '::after']) {
              const ps = getComputedStyle(n, p);
              if (ps.content === 'none' || ps.content === 'normal' || +ps.opacity < 0.5) continue;
              const scrim = rgb(ps.backgroundColor);
              if (scrim) return scrim;
              if (ps.backgroundImage !== 'none') return null;
            }
            if (n === nav) break;
          }
          for (const n of document.elementsFromPoint(x, y)) {
            if (nav.contains(n)) continue;
            if (n.dataset && marked[n.dataset.ground]) return marked[n.dataset.ground];
            const own = rgb(getComputedStyle(n).backgroundColor);
            if (own) return own;
            if (/^(IMG|VIDEO|CANVAS|PICTURE|svg)$/i.test(n.tagName)) { const m = n.closest('[data-ground]'); return m ? marked[m.dataset.ground] || null : null; }
          }
          return rgb(getComputedStyle(document.body).backgroundColor) || [255, 255, 255];
        };
        const links = [...nav.querySelectorAll('a, button')].filter(visible).filter(l => l.textContent.trim()).slice(0, 8);
        const startY = scrollY, end = document.documentElement.scrollHeight - H, seen = new Set();
        const frame = () => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
        for (let y = 0, steps = 0; y <= end + 1 && steps < 40; y += H / 2, steps++) {
          scrollTo({ top: Math.min(y, end), behavior: 'instant' });
          await frame();
          const low = () => links.filter(l => !seen.has(l)).map(l => {
            const r = l.getBoundingClientRect();
            if (r.bottom <= 0 || r.top >= H || !r.width) return null;
            const ink = rgb(getComputedStyle(l).color), ground = groundOf(l, r.left + r.width / 2, r.top + r.height / 2);
            return ink && ground ? { l, k: ratio(ink, ground) } : null;
          }).filter(v => v && v.k < 3);
          let found = low();
          if (found.length) { await new Promise(r => setTimeout(r, 500)); found = low(); }
          for (const { l, k } of found) {
            seen.add(l);
            add(fails, 'nav-contrast', `The header's "${l.textContent.trim().slice(0, 30)}" is ${k.toFixed(2)} to 1 against the page under it at ${Math.round(scrollY)}px down. Give the header its own ground, or let it change ink with the ground (autoContrast in sauce-nav-footer).`, l);
          }
        }
        scrollTo({ top: startY, behavior: 'instant' });
        await frame();
      }
    }

    if (on('font-fallback') && document.fonts) {
      const bare = f => f.replace(/^['"]|['"]$/g, '').trim();
      const faces = [...document.fonts];
      const declared = new Set(faces.map(f => bare(f.family).toLowerCase()));
      const used = new Map();
      for (const el of document.querySelectorAll('h1, h2, h3, h4, p, li, a, button, label, td, th, blockquote, figcaption, dt, dd')) {
        if (!el.textContent.trim() || !visible(el)) continue;
        const name = bare(getComputedStyle(el).fontFamily.split(',')[0]);
        if (declared.has(name.toLowerCase()) && !used.has(name.toLowerCase())) used.set(name.toLowerCase(), { name, el });
      }
      for (const [key, { name, el }] of used) {
        const mine = faces.filter(f => bare(f.family).toLowerCase() === key);
        if (mine.some(f => f.status === 'loaded')) continue;
        const failed = mine.some(f => f.status === 'error');
        add(fails, 'font-fallback', `"${name}" is the face set on this text, but it ${failed ? 'failed to load' : 'never loaded'}, so the page shows a fallback face and every measure made for it (fit, line breaks, the masked reveal) is off. Check the font file's path and format, and the @font-face family name.`, el);
      }
    }

    const theme = document.documentElement.dataset.theme || (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark (system)' : 'light (system)');
    const report = { url: location.href, width: W, height: H, dpr: devicePixelRatio, theme, cls, links, fails, warns,
      summary: `${W}x${H} ${theme}: ${fails.length} FAIL, ${warns.length} WARN` };
    if (opts.log) {
      console.log(report.summary);
      [...fails.map(f => ['FAIL', f]), ...warns.map(w => ['WARN', w])].forEach(([k, f]) => console.log(k, f.rule, f.msg, f.at || '', f.culprits || f.items || ''));
    }
    return report;
  }

  sauceAudit.judge = judge;
  root.sauceAudit = sauceAudit;
})(typeof window !== 'undefined' ? window : globalThis);
