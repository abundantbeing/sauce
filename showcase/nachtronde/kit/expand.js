const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

export function initExpand(root, o = {}) {
  const one = o.one ?? root.dataset.expand !== 'many';
  const keep = o.keep !== false;
  const items = [...root.querySelectorAll('.xp')].filter((it) => it.closest('[data-expand]') === root);
  const parts = items.map((item) => {
    const head = item.querySelector('.xp__head');
    const panel = document.getElementById(head?.getAttribute('aria-controls')) || item.querySelector('.xp__panel');
    return { item, head, panel };
  });

  function set(p, on) {
    p.item.toggleAttribute('data-open', on);
    p.head.setAttribute('aria-expanded', String(on));
    p.panel.inert = !on;
  }

  let hold = 0;
  function pin(head) {
    cancelAnimationFrame(hold);
    if (!keep || reduced()) return;
    const top = head.getBoundingClientRect().top;
    const until = performance.now() + (parseFloat(getComputedStyle(root).getPropertyValue('--xp-time')) || 0.6) * 1000 + 120;
    const step = () => {
      const d = head.getBoundingClientRect().top - top;
      if (Math.abs(d) >= 1) window.scrollBy(0, d);
      if (performance.now() < until) hold = requestAnimationFrame(step);
    };
    hold = requestAnimationFrame(step);
  }

  function change(i, on) {
    const p = parts[i];
    if (!p || p.item.hasAttribute('data-open') === on) return;
    const above = on && one && parts.some((q, k) => k < i && q.item.hasAttribute('data-open'));
    if (above) pin(p.head);
    if (on && one) parts.forEach((q, k) => { if (k !== i && q.item.hasAttribute('data-open')) { set(q, false); o.onToggle?.(q.item, false); } });
    set(p, on);
    o.onToggle?.(p.item, on);
  }

  const clicks = parts.map((p, i) => {
    const fn = () => change(i, !p.item.hasAttribute('data-open'));
    p.head.addEventListener('click', fn);
    return fn;
  });

  let seen = false;
  for (const p of parts) {
    const on = p.item.hasAttribute('data-open') && !(one && seen);
    if (on) seen = true;
    set(p, on);
  }
  const fromHash = () => {
    const id = decodeURIComponent(location.hash.slice(1));
    const i = id ? parts.findIndex((p) => p.item.id === id || p.panel.id === id) : -1;
    if (i >= 0) change(i, true);
  };
  root.setAttribute('data-expand-init', '');
  fromHash();
  addEventListener('hashchange', fromHash);
  root.setAttribute('data-expand-ready', '');
  requestAnimationFrame(() => requestAnimationFrame(() => root.removeAttribute('data-expand-init')));

  return {
    items,
    open: (i) => change(i, true),
    close: (i) => change(i, false),
    toggle: (i) => change(i, !parts[i]?.item.hasAttribute('data-open')),
    destroy() {
      cancelAnimationFrame(hold);
      removeEventListener('hashchange', fromHash);
      parts.forEach((p, i) => { p.head.removeEventListener('click', clicks[i]); set(p, true); });
      root.removeAttribute('data-expand-ready');
    },
  };
}
