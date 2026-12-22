const { max, min, round } = Math;
const clamp = (n) => max(0, min(1, n));

export function rail(bar) {
  const tag = bar.querySelector('.sbar-tag'), root = document.documentElement;
  const stops = [...document.querySelectorAll('[data-rail]')].map((node) => {
    const style = getComputedStyle(node), read = (name, other) => style.getPropertyValue(name).trim() || other;
    return { node, name: node.dataset.rail, ground: read('--g', ''), ink: read('--i', ''), mark: read('--r', '') || read('--g', '') || '#f2a541', from: 0 };
  });
  let reach = 0, idle = 0;

  function measure() {
    reach = max(0, root.scrollHeight - innerHeight);
    bar.hidden = !reach;
    if (!reach) return;
    for (const stop of stops) stop.from = clamp((stop.node.getBoundingClientRect().top + scrollY - innerHeight * .4) / reach);
    stops[0].from = 0;
    const paint = stops.map((stop, i) => {
      const end = i + 1 < stops.length ? stops[i + 1].from * 100 : 100;
      return `${stop.mark} ${(stop.from * 100).toFixed(2)}% calc(${end.toFixed(2)}% - 2px), #000 calc(${end.toFixed(2)}% - 2px) ${end.toFixed(2)}%`;
    });
    bar.style.setProperty('--way', `linear-gradient(${paint.join(', ')})`);
    update();
  }

  function update() {
    if (!reach) return;
    const ratio = clamp(scrollY / reach), here = stops.findLast((stop) => stop.from <= ratio + .0005) ?? stops[0];
    bar.style.setProperty('--progress', `${ratio * 100}%`);
    bar.style.setProperty('--mark', here.mark);
    tag.style.background = here.ink;
    tag.style.color = here.ground;
    tag.textContent = `${here.name} · ${round(ratio * 100)}%`;
  }

  function goTo(event) {
    if (bar.hasPointerCapture(event.pointerId)) scrollTo(0, reach * event.clientY / innerHeight);
  }

  bar.addEventListener('pointerdown', (event) => {
    if (event.button !== 0 || !event.isPrimary) return;
    bar.setPointerCapture(event.pointerId);
    bar.classList.add('held');
    goTo(event);
  });
  bar.addEventListener('pointermove', goTo);
  bar.addEventListener('lostpointercapture', () => bar.classList.remove('held'));
  addEventListener('scroll', () => {
    update();
    bar.classList.add('scrolling');
    clearTimeout(idle);
    idle = setTimeout(() => bar.classList.remove('scrolling'), 700);
  }, { passive: true });
  addEventListener('resize', measure);
  new ResizeObserver(measure).observe(document.body);
  root.classList.add('has-rail');
  measure();
}
