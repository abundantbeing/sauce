export function rgb(hex) {
  const h = String(hex).trim().replace(/^#/, '');
  const full = h.length === 3 ? [...h].map((c) => c + c).join('') : h;
  if (!/^[0-9a-f]{6}$/i.test(full)) return null;
  return [0, 2, 4].map((i) => parseInt(full.slice(i, i + 2), 16));
}

export function luminance(hex) {
  const c = rgb(hex);
  if (!c) return null;
  const [r, g, b] = c.map((v) => { const s = v / 255; return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4; });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function contrast(a, b) {
  const la = luminance(a), lb = luminance(b);
  if (la === null || lb === null) return 0;
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
}

export function roles({ bg, ink, accent }) {
  if (!rgb(bg) || !rgb(ink)) throw new Error('a colourway needs a bg and an ink as hex colours');
  if (contrast(bg, ink) < 4.5) throw new Error(`ink ${ink} on ${bg} is ${contrast(bg, ink).toFixed(2)} to 1; a colourway needs 4.5 to 1`);
  const signal = rgb(accent) ? accent : ink;
  const onAccent = contrast(signal, bg) >= contrast(signal, ink) ? bg : ink;
  const accentInk = contrast(signal, bg) >= 4.5 ? signal : ink;
  return {
    '--bg': bg,
    '--bg-2': `color-mix(in oklab, ${bg} 92%, ${ink})`,
    '--bg-3': `color-mix(in oklab, ${bg} 84%, ${ink})`,
    '--ink': ink,
    '--ink-2': `color-mix(in oklab, ${ink} 78%, ${bg})`,
    '--rule': `color-mix(in oklab, ${ink} 40%, ${bg})`,
    '--rule-soft': `color-mix(in oklab, ${ink} 18%, ${bg})`,
    '--accent': signal,
    '--on-accent': onAccent,
    '--accent-ink': accentInk,
  };
}

function read(button) {
  return { bg: button.dataset.bg, ink: button.dataset.ink, accent: button.dataset.accent };
}

export function initColourways(scope = document) {
  const sections = [...scope.querySelectorAll('[data-colourways]')];
  const offs = [];
  for (const section of sections) {
    const picks = [...section.querySelectorAll('[data-colourway]')];
    const set = (button) => {
      for (const [k, v] of Object.entries(roles(read(button)))) section.style.setProperty(k, v);
      section.dataset.colourwayOn = button.dataset.colourway;
      for (const p of picks) p.setAttribute('aria-pressed', String(p === button));
      section.dispatchEvent(new CustomEvent('colourway', { detail: { name: button.dataset.colourway } }));
    };
    for (const p of picks) {
      const on = () => set(p);
      p.addEventListener('click', on);
      offs.push(() => p.removeEventListener('click', on));
      p.setAttribute('aria-pressed', 'false');
    }
    const first = picks.find((p) => p.hasAttribute('data-default'));
    if (first) set(first);
  }
  return { sections, destroy() { offs.forEach((f) => f()); } };
}
