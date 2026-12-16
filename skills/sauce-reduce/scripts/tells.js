(function (root) {
  'use strict';

  const SMALL = new Set(['a', 'an', 'the', 'of', 'and', 'or', 'in', 'on', 'at', 'to', 'for', 'with', 'by', 'from']);
  const termWords = s => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim().split(' ').filter(Boolean);
  const stem = w => (w.length > 3 ? w.replace(/(ies|es|s|ing|ed)$/, '') : w);
  function inventoryShows(item, text) {
    const need = termWords(item).filter(w => !SMALL.has(w)).map(stem);
    if (!need.length) return false;
    const have = new Set(termWords(text).map(stem));
    return need.every(w => have.has(w) || [...have].some(h => h.length > 3 && w.length > 3 && (h.startsWith(w) || w.startsWith(h))));
  }

  const RULES = {
    'gradient-text': ['fail', 'Text filled from a gradient. Set it in a solid ink.'],
    'hue-gradient': ['fail', 'A gradient from one hue to another on a surface. Use one ground and its tone steps.'],
    'colour-wash': ['fail', 'A coloured wash or blurred blob behind content. Remove it; spend the colour on content.'],
    'glow': ['fail', 'A coloured glow (a shadow or drop-shadow in a hue). Remove it; depth comes from tone steps and rules.'],
    'shadow': ['warn', 'A shadow behind a box. Depth comes from layering, tone and rules (house rule 15).'],
    'glass': ['warn', 'Frosted glass (backdrop blur) on chrome or cards: the category template (house rule 4).'],
    'ink-sprawl': ['warn', 'Too many text colours. Use the ink roles: ink, ink-2, ink-3, and the accent where it means something.'],
    'sticker-type': ['fail', 'Display type with a hard offset shadow under it: the extruded sticker headline. Set it flat, in one ink.'],
    'sticker': ['warn', 'A round badge tilted on the page (a "new flavour" sticker). Say it in the copy, or make it part of the picture.'],
    'heavy-heading': ['warn', 'Headings at 700 or heavier with no style asking for it. Size and colour make hierarchy.'],
    'tracked-caps': ['warn', 'Small tracked capitals used as labels all over the page. Sentence case unless the style sets labels this way.'],
    'eyebrow': ['warn', 'A small label above a heading that only repeats it (house rule 3).'],
    'tight-small': ['warn', 'Negative letter spacing on small text. Small text gets zero or a little more.'],
    'size-sprawl': ['warn', 'Too many text sizes (more than seven at 24px and under). Use the scale.'],
    'font-sprawl': ['warn', 'More than three typefaces.'],
    'default-face': ['warn', 'A default typeface nobody chose. Keep it only if it is the real brand face; otherwise pick type from the world.'],
    'italic-word': ['warn', 'A headline with one italic word for emphasis: a stock move.'],
    'proportional-figures': ['warn', 'Numbers in columns without tabular figures, so digits do not line up.'],
    'number-format': ['warn', 'Money in mixed formats on one screen ($48,210 beside $1,204.50). One format.'],
    'emoji-ui': ['fail', 'Emoji standing in for icons in navigation, buttons, headings or labels. One line icon set, or nothing.'],
    'emoji-text': ['warn', 'Emoji in running copy.'],
    'badge': ['warn', 'A "New", "Beta" or "Pro" badge. Remove it, or set it as quiet text if it is really needed.'],
    'pills': ['warn', 'Nearly every control is a full pill. Radius by size, inner radius = outer minus the padding between.'],
    'em-dash': ['fail', 'An em dash in page copy (house rule 3).'],
    'filler': ['fail', 'Filler words that could sell anything. Say what this product does.'],
    'shout': ['warn', 'Exclamation marks in interface text.'],
    'greeting': ['warn', 'A greeting as the page title. Name the place or the period instead.'],
    'numbering': ['fail', 'Decorative numbering on a section or card (01, No. 02, Step 3), house rule 3.'],
    'claim': ['warn', 'A number nobody can check ("trusted by 10,000+", "10x faster"). Confirm it is real and source it, or cut it.'],
    'placeholder': ['fail', 'Placeholder content (lorem ipsum, $123,456, John Doe, Acme, [X]).'],
    'cta-pileup': ['warn', 'More than two buttons on the first screen. One primary action and at most one quiet second.'],
    'trusted-strip': ['warn', 'A "Trusted by" strip on the first screen (house rule 4).'],
    'icon-grid': ['warn', 'A row of identical cards, each an icon, a title and a line: the category template (house rule 4).'],
    'rainbow': ['warn', 'One row or series painted in many hues. One series is one colour; the accent goes on the one that matters.'],
    'uneven': ['warn', 'Siblings that are the same thing with different padding.'],
    'off-grid': ['warn', 'Spacing values typed by hand off the scale.'],
    'loop': ['warn', 'Something animates forever without being live (pulse, ping, bounce, float, shimmer). Stop it, or mark it data-live if it is live.'],
    'transition-all': ['warn', 'transition: all. Name the properties that move.'],
    'hero-only-motion': ['fail', 'Everything that moves is on the first screen; below it the page only fades in. Give every two screens a moment that answers the scroll (sauce-motion, references/journey.md).'],
    'footer-trails-off': ['warn', 'The footer is a sign-off, not a finale: no large name, no picture and no moment that closes the hero\'s idea. A marquee alone does not count (sauce-nav-footer, "The footer is the finale").'],
    'dead-stretch': ['warn', 'More than three screens in a row with nothing that answers the scroll. Add a moment there, or defend it as a still stretch for reading.'],
    'hover-lift': ['warn', 'Hover grows or lifts a card or button. A hover is a quick change of tone, not a jump.'],
    'template': ['fail', 'None of the inventory shows on the first screen. With the name swapped, this page would fit a competitor.'],
    'thin-identity': ['warn', 'Only one inventory item shows on the first screen.'],
    'warm-paper': ['warn', 'A warm cream ground nobody chose: the tasteful default. Take the ground from the world, or deal one (sauce/scripts/deal.mjs).'],
    'tasteful-face': ['warn', 'A face from the tasteful default (Bricolage, Manrope, Geist, Satoshi, Fraunces and the rest) that nothing in the subject asked for.'],
    'grain': ['warn', 'A noise or grain layer over the whole page. Texture belongs to a material in the picture, not a film over everything.'],
    'mono-sprinkle': ['warn', 'Small monospace labels sprinkled over the page with no data in them. Mono is for figures and code.'],
    'bento': ['warn', 'A bento grid: rounded tiles of mixed sizes, each a feature. One object from the world holding the items.'],
    'bracket-label': ['warn', 'A label in brackets or parentheses ([ Work ], (Services), (04)): a stock section tag.'],
    'tasteful-copy': ['warn', 'Copy from the tasteful default (thoughtfully crafted, no fluff, built for people who, available for work). Say the specific thing.']
  };

  const FILLER = /\b(seamless(ly)?|elevate[sd]?|unlock(s|ed)?|next[- ]gen(eration)?|supercharge[sd]?|revolutioni[sz]e[sd]?|game[- ]chang(er|ing)|cutting[- ]edge|empower(s|ed|ing)?|effortless(ly)?|unleash(es|ed)?|world[- ]class|best[- ]in[- ]class|reimagine[sd]?|ai[- ]powered|powered by ai|harness the power|take .{1,20} to the next level|all[- ]in[- ]one|blazing(ly)? fast|lightning[- ]fast|state[- ]of[- ]the[- ]art|transform your|10x your)\b/i;
  const CLAIM = /\b(trusted|loved|used|chosen|relied on) by\s+(over\s+)?[\d,.]+\s*[km]?\+?|\b[\d,.]+\s*[km]?\+\s+(teams|users|customers|companies|developers|businesses|creators|people)\b|\b\d+(\.\d+)?x\s+(faster|better|more|cheaper)\b/i;
  const PLACEHOLDER = /lorem ipsum|\$\s?123,?456|\b123,456\b|\[x\]|\bjohn doe\b|\bjane doe\b|\bacme( inc| corp)?\b|\bplaceholder\b/i;
  const GREETING = /^(welcome( back)?|hey|hi|hello|good (morning|afternoon|evening)|howdy)\b/i;
  const NUMBERING = /^(0\d|\d{1,2}\s*[\/.]\s*\d{0,2}|no\.?\s*\d+|step\s+\d+|phase\s+\d+|chapter\s+\d+|part\s+\d+)$/i;
  const BADGE = /^(new|beta|pro|hot|soon|ai|alpha|free|popular)\W{0,4}$/i;
  const EMOJI = /(?![©®™←-⇿•‼⁉])\p{Extended_Pictographic}/u;
  const TASTEFUL_FACES = ['bricolage grotesque', 'manrope', 'geist', 'satoshi', 'general sans', 'figtree', 'onest', 'hanken grotesk', 'instrument sans', 'inter tight', 'urbanist', 'fraunces', 'newsreader', 'gambarino', 'clash display', 'cabinet grotesk'];
  const TASTEFUL = /\b(thoughtfully (designed|crafted|made|built)|meticulously (crafted|designed)|obsessively (crafted|designed)|(crafted|made) with (care|love|intention)|quietly (powerful|confident)|no fluff|without the noise|less,? but better|built for (people|teams|those|makers|the ones) who|for the (curious|bold|ones who)|feels? like magic|it just works|available for (new )?(work|projects|commissions)|now booking|currently (accepting|booking))\b/i;
  const DEFAULT_FACES = ['inter', 'poppins', 'roboto', 'open sans', 'montserrat', 'space grotesk', 'playfair display', 'syne', 'instrument serif', 'dm sans', 'plus jakarta sans', 'outfit'];
  const HEADING = 'h1,h2,h3,h4,[role="heading"]';
  const UI = 'nav,button,a,label,h1,h2,h3,h4,h5,h6,th,[role="button"],[role="tab"],[role="menuitem"],summary,legend,[role="heading"]';

  function path(el) {
    if (!el || el === document.documentElement) return 'html';
    const parts = [];
    for (let n = el; n && n.nodeType === 1 && n !== document.body && parts.length < 7; n = n.parentElement) {
      let s = n.tagName.toLowerCase();
      if (n.id && /^[a-z][\w-]*$/i.test(n.id)) { s += '#' + n.id; parts.unshift(s); break; }
      const cls = [...n.classList].filter(c => !/^(is-|has-|js-)/.test(c) && c.length < 28).slice(0, 2);
      if (cls.length) s += '.' + cls.map(c => c.replace(/([:\[\]\/.%])/g, '\\$1')).join('.');
      const same = n.parentElement ? [...n.parentElement.children].filter(c => c.tagName === n.tagName) : [];
      if (same.length > 1) s += `:nth-of-type(${same.indexOf(n) + 1})`;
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
    for (let n = el.parentElement, i = 0; n && n !== document.body && i < 8; n = n.parentElement, i++) {
      const pr = n.getBoundingClientRect(), ns = getComputedStyle(n);
      if ((pr.width <= 2 || pr.height <= 2) && ns.overflow !== 'visible') return false;
      if (/inset\(50%/.test(ns.clipPath) || ns.clip === 'rect(0px, 0px, 0px, 0px)') return false;
    }
    return true;
  };

  let pad = null;
  const colourCache = new Map();
  function rgba(str) {
    if (!str || str === 'transparent' || str === 'none') return null;
    if (colourCache.has(str)) return colourCache.get(str);
    let out = null;
    try {
      const swatch = pad ||= document.createElement('canvas').getContext('2d', { willReadFrequently: true });
      swatch.clearRect(0, 0, 1, 1);
      swatch.fillStyle = '#000'; swatch.fillStyle = str;
      swatch.fillRect(0, 0, 1, 1);
      const d = swatch.getImageData(0, 0, 1, 1).data;
      out = d[3] === 0 ? null : [d[0], d[1], d[2], d[3] / 255];
    } catch (e) {}
    colourCache.set(str, out);
    return out;
  }
  function hsl([r, g, b]) {
    r /= 255; g /= 255; b /= 255;
    const max = Math.max(r, g, b), min = Math.min(r, g, b), l = (max + min) / 2, d = max - min;
    if (!d) return { h: 0, s: 0, l };
    const s = d / (1 - Math.abs(2 * l - 1));
    let h = max === r ? ((g - b) / d) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
    return { h: (h * 60 + 360) % 360, s, l };
  }
  const saturated = c => { if (!c || c[3] < 0.2) return false; const { s, l } = hsl(c); return s > 0.35 && l > 0.12 && l < 0.9; };
  const bright = c => { if (!c || c[3] < 0.2) return false; const { s, l } = hsl(c); return s > 0.4 && l > 0.3 && l < 0.9; };
  const hueGap = (a, b) => { const d = Math.abs(hsl(a).h - hsl(b).h); return Math.min(d, 360 - d); };
  const coloursIn = str => (str.match(/(rgba?|hsla?|oklch|oklab|lab|lch|hwb|color)\([^()]*\)|#[0-9a-f]{3,8}\b/gi) || []).map(rgba).filter(Boolean);
  function splitTop(str) {
    const out = []; let depth = 0, cur = '';
    for (const ch of str) {
      if (ch === '(') depth++; else if (ch === ')') depth--;
      if (ch === ',' && !depth) { out.push(cur.trim()); cur = ''; } else cur += ch;
    }
    if (cur.trim()) out.push(cur.trim());
    return out;
  }
  function shadows(str) {
    if (!str || str === 'none') return [];
    return splitTop(str).map(s => {
      const colour = coloursIn(s)[0] || [0, 0, 0, 1];
      const nums = s.replace(/(rgba?|hsla?|oklch|oklab|lab|lch|hwb|color)\([^()]*\)/gi, '').match(/-?[\d.]+px/g) || [];
      const [x = 0, y = 0, blur = 0, spread = 0] = nums.map(parseFloat);
      return { colour, blur, offset: Math.hypot(x, y), spread, inset: /inset/.test(s) };
    });
  }

  function ownText(el) {
    let t = '';
    for (const n of el.childNodes) if (n.nodeType === 3) t += n.textContent;
    return t.replace(/\s+/g, ' ').trim();
  }
  const words = t => t.split(/\s+/).filter(Boolean).length;

  async function sauceTells(opts = {}) {
    const html = document.documentElement, rootCs = getComputedStyle(html);
    const prop = n => rootCs.getPropertyValue(n).trim();
    const style = {
      sauce: !!prop('--f-display'),
      displayWeight: parseInt(prop('--display-weight'), 10) || 0,
      displayCase: prop('--display-case'),
      radius: parseFloat(prop('--radius')) || 0,
      dataFace: prop('--f-data').split(',')[0].replace(/["']/g, '').trim().toLowerCase()
    };
    const pageAllow = new Set((document.querySelector('meta[name="sauce-allow"]')?.content || '').split(/[\s,]+/).filter(Boolean));
    const allowed = (rule, el) => {
      if (pageAllow.has(rule)) return true;
      for (let n = el; n && n.nodeType === 1; n = n.parentElement) {
        const a = n.getAttribute('data-sauce-allow');
        if (a && a.split(/[\s,]+/).includes(rule)) return true;
      }
      return false;
    };

    const edges = document.querySelectorAll('.sm-card[data-edge="glow"]').length;
    const staged = (rule, el) => ((rule === 'colour-wash' || rule === 'shadow') && !!el.closest('.sm-stage'))
      || (rule === 'glow' && edges <= 2 && el.matches('.sm-card[data-edge="glow"]'));

    const found = new Map();
    function tell(rule, el, detail) {
      if (el && (allowed(rule, el) || staged(rule, el))) return;
      if (!found.has(rule)) found.set(rule, { rule, count: 0, items: [] });
      const f = found.get(rule); f.count++;
      if (f.items.length < 6) f.items.push({ at: el ? path(el) : '', text: detail ? String(detail).slice(0, 90) : '' });
    }

    const W = innerWidth, H = innerHeight;
    const startY = scrollY;
    const all = [...document.body.querySelectorAll('*')].filter(el => !(el.closest('svg') && el.tagName.toLowerCase() !== 'svg') && !el.closest('script,style,noscript,template,head'));
    const vis = all.filter(visible);

    const inks = new Map(), sizes = new Set(), faces = new Map();
    let spacingValues = 0, offGrid = [];
    let tracked = [], eyebrows = [], money = [];
    const controls = [], pills = [], firstScreenButtons = [];
    const seenTransitions = new Set();
    const figureCells = [];
    const monoLabels = [];

    const litFrom = (el, r) => {
      let lamp = null;
      try { lamp = el.dataset.lightFrom && document.querySelector(el.dataset.lightFrom); } catch {}
      if (!lamp || lamp === el || el.contains(lamp)) return false;
      const b = lamp.getBoundingClientRect();
      return b.width > 0 && b.height > 0 && b.left < r.right && b.right > r.left && b.top < r.bottom && b.bottom > r.top;
    };

    for (const el of vis) {
      const cs = getComputedStyle(el), r = el.getBoundingClientRect();
      const tag = el.tagName.toLowerCase();
      const text = ownText(el);
      const live = el.closest('[data-live],[aria-busy="true"],[role="progressbar"],[role="status"]');
      const top = r.top + scrollY - startY;

      const bgImg = cs.backgroundImage;
      if (/gradient/.test(bgImg)) {
        const clip = cs.backgroundClip === 'text' || cs.webkitBackgroundClip === 'text' || /transparent/.test(cs.webkitTextFillColor || '') && cs.webkitTextFillColor !== cs.color;
        if (clip && (el.textContent || '').trim()) tell('gradient-text', el, el.textContent.trim());
        else {
          const cols = coloursIn(bgImg), sat = cols.filter(saturated);
          if (sat.length >= 2 && sat.some(a => sat.some(b => hueGap(a, b) > 40))) tell('hue-gradient', el, bgImg.slice(0, 80));
          else if (sat.length && (/radial/.test(bgImg) || (!el.textContent.trim() && r.width * r.height > W * H * 0.08)) && !litFrom(el, r)) tell('colour-wash', el, bgImg.slice(0, 80));
        }
      }
      const blur = (cs.filter.match(/blur\(([\d.]+)px\)/) || [])[1];
      if (blur && +blur >= 24 && (saturated(rgba(cs.backgroundColor)) || /gradient/.test(bgImg))) tell('colour-wash', el, `blur(${blur}px)`);
      for (const s of [...shadows(cs.boxShadow), ...shadows(cs.textShadow)]) {
        if (s.inset) continue;
        if (bright(s.colour) && s.blur >= 6) { tell('glow', el, cs.boxShadow !== 'none' ? cs.boxShadow : cs.textShadow); break; }
      }
      for (const m of cs.filter.matchAll(/drop-shadow\(([^()]*(\([^()]*\))?[^()]*)\)/g)) {
        if (coloursIn(m[1]).some(bright)) { tell('glow', el, m[0]); break; }
      }
      const box = shadows(cs.boxShadow).filter(s => !s.inset && (s.blur > 0 || s.offset > 1.5) && s.colour[3] > 0.04 && !bright(s.colour));
      if (box.length && r.width > 24 && r.height > 16) tell('shadow', el, cs.boxShadow.slice(0, 80));
      if (r.width * r.height > W * H * 0.6 && cs.pointerEvents === 'none' && /noise|grain|turbulence/i.test(bgImg)) tell('grain', el, bgImg.slice(0, 80));
      if (cs.display === 'grid' && el.children.length >= 5) {
        const tiles = [...el.children].filter(c => { const cc = getComputedStyle(c); return parseFloat(cc.borderTopLeftRadius) >= 8 && (rgba(cc.backgroundColor) || parseFloat(cc.borderTopWidth) > 0); });
        const ws = new Set(tiles.map(c => Math.round(c.getBoundingClientRect().width / 16))), hs = new Set(tiles.map(c => Math.round(c.getBoundingClientRect().height / 16)));
        if (tiles.length >= 5 && tiles.length >= el.children.length * 0.8 && ws.size >= 2 && hs.size >= 2) tell('bento', el, `${tiles.length} tiles`);
      }
      const bf = cs.backdropFilter || cs.webkitBackdropFilter || '';
      if (/blur/.test(bf)) tell('glass', el, bf);

      if (text && EMOJI.test(text)) tell(el.closest(UI) || (words(text) <= 4 && r.height < 48) ? 'emoji-ui' : 'emoji-text', el, text);
      const bg = rgba(cs.backgroundColor), filled = !!bg || /gradient|url\(/.test(bgImg) || parseFloat(cs.borderTopWidth) > 0;
      if (text && BADGE.test(text) && r.height < 32 && filled) tell('badge', el, text);

      const isControl = tag === 'button' || tag === 'input' || tag === 'select' || el.getAttribute('role') === 'button' ||
        (tag === 'a' && filled && parseFloat(cs.paddingLeft) >= 8);
      if (isControl && r.height >= 24 && r.height <= 72) {
        controls.push(el);
        if (parseFloat(cs.borderTopLeftRadius) >= r.height / 2 - 1) pills.push(el);
        if (tag !== 'input' && tag !== 'select' && top < H && !el.hasAttribute('aria-pressed') && !el.closest('[role="group"],[role="radiogroup"],[role="tablist"],[role="toolbar"],fieldset,form') && !el.closest('header,nav,[role="banner"],dialog,[aria-modal]') && filled) firstScreenButtons.push(el);
      }

      if (r.width >= 40 && r.width <= 240 && Math.abs(r.width - r.height) < r.width * 0.25 && (/%/.test(cs.borderTopLeftRadius) ? parseFloat(cs.borderTopLeftRadius) >= 45 : parseFloat(cs.borderTopLeftRadius) >= el.offsetWidth * 0.45) && el.textContent.trim()) {
        const m = (cs.transform || 'none').match(/matrix\(([^)]+)\)/), deg = m ? Math.abs(Math.atan2(+m[1].split(',')[1], +m[1].split(',')[0]) * 180 / Math.PI) : Math.abs(parseFloat(cs.rotate) || 0);
        if (deg >= 2 && deg <= 45) tell('sticker', el, `${Math.round(deg)} degrees: ${el.textContent.trim().slice(0, 30)}`);
      }

      if (text && /\p{L}|\d/u.test(text)) {
        const fs = parseFloat(cs.fontSize), ls = cs.letterSpacing === 'normal' ? 0 : parseFloat(cs.letterSpacing);
        if (fs <= 24) sizes.add(Math.round(fs * 2) / 2);
        const ink = rgba(cs.color); if (ink) { const k = ink.slice(0, 3).map(v => Math.round(v / 8)).join(','); inks.set(k, (inks.get(k) || 0) + 1); }
        const face = cs.fontFamily.split(',')[0].replace(/["']/g, '').trim().toLowerCase();
        faces.set(face, (faces.get(face) || 0) + text.length);
        const caps = cs.textTransform === 'uppercase' || (/\p{Lu}{3}/u.test(text) && text === text.toUpperCase());
        if (caps && fs < 15 && ls >= fs * 0.05 && words(text) <= 6) tracked.push(el);
        if (ls < -0.2 && fs < 16) tell('tight-small', el, `${cs.letterSpacing} at ${fs}px`);
        const next = el.nextElementSibling;
        if (words(text) <= 4 && next && next.matches(HEADING) && fs < parseFloat(getComputedStyle(next).fontSize) * 0.6) eyebrows.push(el);
        if (el.matches('h1,h2,h3') && +cs.fontWeight >= 700 && !(style.sauce && style.displayWeight >= 700)) tell('heavy-heading', el, `${cs.fontWeight}: ${text}`);
        if (fs >= 40 && cs.textShadow && cs.textShadow !== 'none' && cs.textShadow.split(/,(?![^(]*\))/).some(l => {
          const n = (l.match(/-?[\d.]+px/g) || []).map(parseFloat);
          return n.length >= 2 && Math.max(Math.abs(n[0]), Math.abs(n[1])) >= 2 && (n[2] || 0) <= 1;
        })) tell('sticker-type', el, `${cs.textShadow.slice(0, 60)}: ${text}`);

        if (/\u2014/.test(text)) tell('em-dash', el, text);
        const fm = text.match(FILLER); if (fm) tell('filler', el, fm[0] + ': ' + text);
        const tm = text.match(TASTEFUL); if (tm) tell('tasteful-copy', el, tm[0] + ': ' + text);
        if (fs < 16 && words(text) <= 3 && /^[\[(]\s*[\p{L}\d][^\])]{0,24}[\])]$/u.test(text.trim()) && !el.closest('table,code,pre')) tell('bracket-label', el, text);
        if (fs < 15 && /mono|courier|code/.test(face) && face !== style.dataFace && !/\d/.test(text) && !el.closest('table,code,pre,kbd,samp,time,[data-figure],[data-live]')) monoLabels.push(el);
        if (/!/.test(text) && (el.closest(UI) || words(text) <= 12)) tell('shout', el, text);
        if (el.matches('h1,h2') && GREETING.test(text)) tell('greeting', el, text);
        if (words(text) <= 3 && NUMBERING.test(text) && !el.closest('table,time,ol,[data-real]') &&
            (el.nextElementSibling?.matches(HEADING) || el.parentElement?.querySelector(':scope > h1,:scope > h2,:scope > h3,:scope > h4'))) tell('numbering', el, text);
        if (CLAIM.test(text)) tell('claim', el, text);
        if (PLACEHOLDER.test(text)) tell('placeholder', el, text);
        for (const m of text.matchAll(/[$€£¥]\s?\d[\d,]*(\.\d+)?/g)) money.push({ el, dec: m[1] ? m[1].length - 1 : 0, v: m[0] });
        if (/^[\s$€£+\-−]*[\d.,]+\s*%?[a-z]{0,3}$/i.test(text) && el.closest('td,th,[data-figure]') && !/mono|code|courier/i.test(cs.fontFamily)) figureCells.push([el, cs]);
      }
      if (el.matches('h1,h2') && cs.fontStyle !== 'italic') {
        const it = [...el.querySelectorAll('em,i,span')].find(c => getComputedStyle(c).fontStyle === 'italic' && words(c.textContent) <= 2);
        if (it) tell('italic-word', el, el.textContent.trim());
      }

      if (cs.transitionProperty.split(',').some(p => p.trim() === 'all') && cs.transitionDuration.split(',').some(d => parseFloat(d) > 0) && !seenTransitions.has(cs.transition)) {
        seenTransitions.add(cs.transition); tell('transition-all', el, cs.transition.slice(0, 60));
      }

      const cls = typeof el.className === 'string' ? el.className : '';
      for (const m of cls.matchAll(/(?:^|\s)[\w:-]*?(?:p|m|gap|space-[xy]|top|left|right|bottom|w|h|inset)[xytrblse]?-\[(-?[\d.]+)px\]/g)) {
        if (Math.abs(+m[1]) > 2 && +m[1] % 4) offGrid.push([el, m[0].trim()]);
      }
      if (!style.sauce) {
        for (const p of ['paddingTop', 'paddingRight', 'paddingBottom', 'paddingLeft', 'marginTop', 'marginBottom', 'rowGap', 'columnGap']) {
          const v = parseFloat(cs[p]);
          if (!v || v <= 2 || isNaN(v)) continue;
          spacingValues++;
          if (Math.abs(v - Math.round(v / 4) * 4) > 0.6) offGrid.push([el, `${p} ${v}px`]);
        }
      }
    }

    const seen = new Set();
    for (const el of vis) {
      const p = el.parentElement;
      if (!p || seen.has(p)) continue;
      seen.add(p);
      const kids = [...p.children].filter(visible);
      if (kids.length < 3) continue;
      const sig = k => k.tagName + '|' + (typeof k.className === 'string' ? k.className.split(/\s+/).filter(c => !/active|current|selected|open|is-|first|last/.test(c)).sort().join(' ') : '');
      const groups = new Map();
      for (const k of kids) { const s = sig(k); if (!groups.has(s)) groups.set(s, []); groups.get(s).push(k); }
      for (const g of groups.values()) {
        if (g.length < 3) continue;
        const pads = new Set(g.map(k => { const c = getComputedStyle(k); return [c.paddingTop, c.paddingRight, c.paddingBottom, c.paddingLeft].join(' '); }));
        const mid = g.filter(k => k !== p.firstElementChild && k !== p.lastElementChild);
        const midPads = new Set(mid.map(k => { const c = getComputedStyle(k); return [c.paddingTop, c.paddingRight, c.paddingBottom, c.paddingLeft].join(' '); }));
        if (pads.size > 1 && mid.length >= 2 && midPads.size > 1) tell('uneven', g[0], [...pads].slice(0, 3).join(' | '));
        const widths = g.map(k => k.getBoundingClientRect().width);
        const sameWidth = Math.max(...widths) - Math.min(...widths) < 4 && widths[0] > 120;
        const iconCard = k => {
          const hasIcon = !!k.querySelector('svg,img,i,[class*="icon"]') || EMOJI.test((k.textContent || '').trim().slice(0, 12));
          return hasIcon && !!k.querySelector('h2,h3,h4,h5,strong,b') && words(k.textContent) <= 40 && !k.querySelector('table,ul li ul');
        };
        if (sameWidth && g.every(iconCard)) tell('icon-grid', p, g.length + ' cards');
        const hues = g.map(k => rgba(getComputedStyle(k).backgroundColor)).filter(saturated);
        if (g.length >= 4 && hues.length >= 4 && new Set(hues.map(c => Math.round(hsl(c).h / 30))).size >= 4) tell('rainbow', p, hues.length + ' hues in one row');
      }
    }

    try {
      for (const a of document.getAnimations()) {
        const el = a.effect && a.effect.target;
        if (!el || el.nodeType !== 1 || a.playState !== 'running' || !visible(el)) continue;
        if (a.effect.getTiming().iterations !== Infinity) continue;
        if (el.closest('[data-live],[aria-busy="true"],[role="progressbar"],[role="status"]')) continue;
        tell('loop', el, a.animationName || (typeof el.className === 'string' && (el.className.match(/animate-\w+/) || [])[0]) || 'infinite');
      }
    } catch (e) {}

    {
      const pageH = document.documentElement.scrollHeight, moments = [];
      const animated = new Set();
      try { for (const a of document.getAnimations()) { const t = a.effect && a.effect.target; if (t && t.nodeType === 1) animated.add(t); } } catch (e) {}
      const present = el => { const cs = getComputedStyle(el); if (cs.display === 'none') return null; const r = el.getBoundingClientRect(); return r.width > 40 && r.height > 40 ? r : null; };
      for (const el of all) {
        const cs = getComputedStyle(el), tag = el.tagName.toLowerCase();
        const timeline = (cs.animationTimeline || 'auto') !== 'auto' && cs.animationName !== 'none';
        const pinned = cs.position === 'sticky' && el.parentElement && el.parentElement.getBoundingClientRect().height > 1.6 * H;
        const media = tag === 'canvas' || (tag === 'video' && el.autoplay);
        const marked = el.matches('[data-moment],[data-scrub],[data-stage],[data-count],[data-reveal="draw"],[data-reveal="print"]');
        if (!(timeline || pinned || media || marked || (animated.has(el) && !el.matches('[data-reveal],[data-reveal] *')))) continue;
        const r = present(el); if (!r) continue;
        if (!pinned) { moments.push(r.top + scrollY); continue; }
        const track = el.parentElement.getBoundingClientRect();
        for (let y = track.top + scrollY; y < track.bottom + scrollY - H / 2; y += H) moments.push(y);
      }
      moments.sort((a, b) => a - b);
      const hero = moments.some(y => y < H), below = moments.filter(y => y >= H);
      if (pageH > 3 * H && hero && !below.length) tell('hero-only-motion', null, `${Math.round(pageH / H)} screens, nothing moves after the first`);
      else if (pageH > 3 * H) {
        const stops = [0, ...below, pageH - H];
        for (let i = 1; i < stops.length; i++) if (stops[i] - stops[i - 1] > 3 * H) tell('dead-stretch', null, `from ${Math.round(stops[i - 1])}px to ${Math.round(stops[i])}px`);
      }
    }

    {
      const foot = [...document.querySelectorAll('footer, [role="contentinfo"]')].filter(visible).filter(f => !f.closest('article, aside, blockquote')).pop();
      if (foot) {
        const body = parseFloat(getComputedStyle(document.body).fontSize) || 16, fr = foot.getBoundingClientRect();
        const marquee = el => !!el.closest('.marquee, [class*="marquee"], [data-marquee]');
        const big = [...foot.querySelectorAll('*')].some(el => !marquee(el) && ownText(el).length > 1 && parseFloat(getComputedStyle(el).fontSize) >= 2.5 * body);
        const picture = [...foot.querySelectorAll('img, svg, canvas, video, picture')].some(el => { const r = el.getBoundingClientRect(); return !marquee(el) && r.width >= 0.3 * fr.width && r.height >= 120; });
        const moment = !!foot.querySelector('[data-moment], [data-scrub], [data-stage]') || foot.matches('[data-moment]');
        if (!big && !picture && !moment) tell('footer-trails-off', foot, `${Math.round(fr.height)}px tall`);
      }
    }

    const walk = rules => {
      for (const r of rules) {
        if (r.cssRules && !r.selectorText) { try { walk(r.cssRules); } catch (e) {} continue; }
        if (!r.selectorText || !/:hover/.test(r.selectorText)) continue;
        const t = (r.style.transform || '') + ' ' + (r.style.scale ? `scale(${r.style.scale})` : '') + ' ' + (r.style.translate ? `translate(${r.style.translate})` : '');
        const sc = t.match(/scale\(([\d.]+)/), ty = t.match(/translate(?:Y)?\((?:[^,)]*,\s*)?(-[\d.]+)px/) || t.match(/translate\(\s*\S+\s+(-[\d.]+)px/);
        if ((sc && +sc[1] > 1.02) || (ty && +ty[1] < -3)) tell('hover-lift', null, `${r.selectorText.slice(0, 60)} { ${t.trim()} }`);
      }
    };
    for (const sheet of document.styleSheets) { try { walk(sheet.cssRules); } catch (e) {} }
    try { for (const sheet of document.adoptedStyleSheets || []) walk(sheet.cssRules); } catch (e) {}

    if (tracked.length >= 3 && !(style.sauce && /upper/.test(style.displayCase))) tracked.slice(0, 6).forEach(el => tell('tracked-caps', el, ownText(el)));
    if (eyebrows.length >= 2) eyebrows.forEach(el => tell('eyebrow', el, ownText(el)));
    const inkCount = [...inks.values()].filter(n => n >= 2).length;
    if (inkCount > 7) tell('ink-sprawl', null, `${inkCount} text colours`);
    if (sizes.size > 7) tell('size-sprawl', null, `${sizes.size} text sizes up to 24px: ${[...sizes].sort((a, b) => a - b).join(', ')}`);
    const faceList = [...faces.entries()].filter(([f]) => !/icon|awesome|material|symbol|emoji/.test(f)).sort((a, b) => b[1] - a[1]);
    if (faceList.length > 3) tell('font-sprawl', null, faceList.map(f => f[0]).join(', '));
    if (faceList[0] && DEFAULT_FACES.includes(faceList[0][0]) && !style.sauce) tell('default-face', document.body, faceList[0][0]);
    const tasteful = faceList.slice(0, 2).find(([f]) => TASTEFUL_FACES.includes(f));
    if (tasteful && !style.sauce) tell('tasteful-face', document.body, tasteful[0]);
    for (const host of [html, document.body]) {
      const paint = rgba(getComputedStyle(host).backgroundColor);
      if (!paint || paint[3] < 0.5) continue;
      const { h, s, l } = hsl(paint);
      if (h >= 25 && h <= 60 && s >= 0.2 && s <= 0.8 && l >= 0.88 && l <= 0.975 && !style.sauce) tell('warm-paper', host, getComputedStyle(host).backgroundColor);
      break;
    }
    for (const host of [html, document.body, document.querySelector('main')].filter(Boolean)) {
      for (const pseudo of ['::before', '::after']) {
        const pc = getComputedStyle(host, pseudo);
        if (pc.content !== 'none' && /fixed|absolute/.test(pc.position) && /noise|grain|turbulence/i.test(pc.backgroundImage)) tell('grain', host, pseudo + ' ' + pc.backgroundImage.slice(0, 70));
      }
    }
    if (monoLabels.length >= 8) monoLabels.slice(0, 6).forEach(el => tell('mono-sprinkle', el, ownText(el)));
    if (controls.length >= 6 && pills.length / controls.length > 0.7 && style.radius < 12) tell('pills', pills[0], `${pills.length} of ${controls.length} controls`);
    if (firstScreenButtons.length > 2) tell('cta-pileup', firstScreenButtons[0], firstScreenButtons.map(b => (b.textContent || b.value || '').trim()).filter(Boolean).slice(0, 5).join(' / '));
    const decimals = new Set(money.map(m => m.dec));
    if (money.length >= 2 && decimals.size > 1) tell('number-format', money[0].el, money.slice(0, 5).map(m => m.v).join('  '));
    const proportional = figureCells.filter(([, cs]) => !/tabular-nums/.test(cs.fontVariantNumeric));
    if (figureCells.length >= 4 && proportional.length / figureCells.length > 0.5) tell('proportional-figures', proportional[0][0], `${proportional.length} figures`);
    if (offGrid.length && (style.sauce || offGrid.length / Math.max(spacingValues, 1) > 0.2 || offGrid.some(([, v]) => /\[/.test(v)))) offGrid.slice(0, 6).forEach(([el, v]) => tell('off-grid', el, v));

    const firstText = [];
    for (const el of vis) {
      const r = el.getBoundingClientRect(), top = r.top + scrollY - startY;
      if (top > H || top + r.height < 0) continue;
      const t = ownText(el); if (t) firstText.push(t);
      for (const a of ['alt', 'aria-label', 'title']) if (el.getAttribute(a)) firstText.push(el.getAttribute(a));
    }
    const first = firstText.join(' \n ').toLowerCase();
    if (/\b(trusted|used|loved) by\b|\bas seen (in|on)\b/.test(first)) tell('trusted-strip', null, (first.match(/[^\n]*\b(trusted|used|loved) by\b[^\n]*|[^\n]*as seen (in|on)[^\n]*/) || [''])[0].trim());
    let inventory = null;
    if (opts.inventory && opts.inventory.length) {
      const items = opts.inventory.map(s => String(s).trim()).filter(Boolean);
      const hit = items.filter(i => inventoryShows(i, first));
      inventory = { shown: hit, missing: items.filter(i => !hit.includes(i)) };
      if (!hit.length) tell('template', null, 'none of: ' + items.join(', '));
      else if (hit.length === 1) tell('thin-identity', null, 'only: ' + hit[0]);
    }

    const fails = [], warns = [];
    for (const f of found.values()) {
      let [level, msg] = RULES[f.rule];
      if (f.rule === 'shadow' && style.sauce) level = 'fail';
      if (f.rule === 'shout' && f.items.some(i => /!!/.test(i.text))) level = 'fail';
      (level === 'fail' ? fails : warns).push({ rule: f.rule, msg, count: f.count, items: f.items });
    }
    const tells = [...found.values()].reduce((n, f) => n + f.count, 0);
    const report = {
      url: location.href, width: W, height: H, style: style.sauce ? 'sauce' : 'none', allowed: [...pageAllow],
      tells, fails, warns, inventory,
      summary: `${W}x${H}: ${tells} tells (${fails.length} FAIL rules, ${warns.length} WARN rules)${inventory ? `, inventory ${inventory.shown.length}/${inventory.shown.length + inventory.missing.length} on the first screen` : ''}`
    };
    if (opts.log) {
      console.log(report.summary);
      [...fails.map(f => ['FAIL', f]), ...warns.map(w => ['WARN', w])].forEach(([k, f]) => console.log(k, f.rule, `x${f.count}`, f.msg, f.items));
    }
    return report;
  }

  sauceTells.inventoryShows = inventoryShows;
  root.sauceTells = sauceTells;
})(typeof window !== 'undefined' ? window : globalThis);
