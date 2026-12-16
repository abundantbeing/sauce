const REDUCE = typeof matchMedia === 'function' ? matchMedia('(prefers-reduced-motion: reduce)') : { matches: false };

const clock = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
const seconds = (text) => {
  const m = String(text || '').trim().match(/^(\d+):(\d{2})$/);
  return m ? +m[1] * 60 + +m[2] : 0;
};

export function pace(el) {
  const hold = +el.dataset.hold;
  if (hold) return hold;
  const words = (el.textContent || '').trim().split(/\s+/).filter(Boolean).length;
  return Math.min(2600, Math.max(700, 360 + words * 160));
}

function timeline(root) {
  const shown = [...root.querySelectorAll('[data-step]')];
  const flips = [...root.querySelectorAll('[data-flip-at]')];
  const at = (el) => +(el.dataset.step ?? el.dataset.flipAt);
  const order = [...new Set([...shown, ...flips].map(at))].sort((a, b) => a - b);
  return order.map((n) => ({ show: shown.filter((el) => at(el) === n), flip: flips.filter((el) => at(el) === n) }));
}

function moment(root, all) {
  const beats = timeline(root);
  const wave = root.querySelector('.sm-wave');
  if (wave && !wave.children.length) for (let i = 0; i < (+wave.dataset.bars || 32); i++) wave.append(document.createElement('i'));
  const time = root.querySelector('.sm-call__time');
  const length = seconds(time?.textContent);
  const finalTime = time?.textContent;
  const typed = [...root.querySelectorAll('[data-type]')].map((el) => ({ el, text: el.textContent }));
  const flipped = [...root.querySelectorAll('[data-flip-at]')].map((el) => ({ el, name: el.dataset.flip || 'data-on' }));
  const loop = root.hasAttribute('data-loop');
  const hold = +root.dataset.holdEnd || 2600;
  let timers = [], ticker = 0, waver = 0, playing = false, paused = false, visible = false;

  const later = (ms, fn) => timers.push(setTimeout(fn, ms));
  const speak = (on, cap) => {
    root.toggleAttribute('data-speaking', on);
    root.querySelectorAll('.sm-cap.is-speaking').forEach((c) => c.classList.remove('is-speaking'));
    if (on && cap) cap.classList.add('is-speaking');
    clearInterval(waver);
    if (!wave) return;
    if (on) waver = setInterval(() => { for (const bar of wave.children) bar.style.scale = `1 ${(0.16 + Math.random() * 0.84).toFixed(2)}`; }, 140);
    else for (const bar of wave.children) bar.style.scale = '';
  };

  function finish() {
    timers.forEach(clearTimeout); timers = [];
    clearInterval(ticker);
    speak(false);
    root.querySelectorAll('[data-step]').forEach((el) => el.classList.remove('is-waiting'));
    flipped.forEach(({ el, name }) => el.setAttribute(name, ''));
    typed.forEach(({ el, text }) => { el.textContent = text; });
    if (time) time.textContent = finalTime;
    root.classList.remove('is-playing');
    playing = false;
  }

  function type(el) {
    const item = typed.find((t) => t.el === el);
    if (!item) return;
    el.textContent = '';
    [...item.text].forEach((ch, i) => later(40 * i, () => { el.textContent += ch; }));
  }

  function play() {
    if (REDUCE.matches || paused || playing || !beats.length) return;
    for (const other of all) if (other !== api && other.group && other.group === api.group) other.finish();
    finish();
    playing = true;
    root.classList.add('is-playing');
    root.classList.add('is-resetting');
    root.querySelectorAll('[data-step]').forEach((el) => el.classList.add('is-waiting'));
    flipped.forEach(({ el, name }) => el.removeAttribute(name));
    requestAnimationFrame(() => requestAnimationFrame(() => root.classList.remove('is-resetting')));
    typed.forEach(({ el }) => { el.textContent = ''; });
    let t = 280;
    for (const beat of beats) {
      const lasts = Math.max(500, ...beat.show.map(pace));
      later(t, () => {
        beat.show.forEach((el) => {
          el.classList.remove('is-waiting');
          if (el.matches('[data-type]')) type(el);
          el.querySelectorAll('[data-type]').forEach(type);
        });
        beat.flip.forEach((el) => el.setAttribute(flipped.find((f) => f.el === el).name, ''));
        const cap = beat.show.find((el) => el.matches('.sm-cap'));
        if (cap) { speak(true, cap); later(lasts - 120, () => speak(false)); }
      });
      t += lasts;
    }
    if (time) {
      const started = performance.now(), total = t;
      time.textContent = clock(0);
      ticker = setInterval(() => { time.textContent = clock(Math.min(length, ((performance.now() - started) / total) * length)); }, 250);
      later(t, () => { clearInterval(ticker); time.textContent = finalTime; });
    }
    later(t + hold, () => {
      playing = false;
      root.classList.remove('is-playing');
      if (loop && visible && !paused) play();
    });
  }

  const api = { root, group: root.dataset.group || '', play, finish, set visible(v) { visible = v; }, get paused() { return paused; } };

  if (loop) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'sm-pause';
    button.setAttribute('aria-pressed', 'false');
    const labels = { off: root.dataset.pauseLabel || 'Pause', on: root.dataset.playLabel || 'Play' };
    button.textContent = labels.off;
    button.addEventListener('click', () => {
      paused = !paused;
      button.setAttribute('aria-pressed', String(paused));
      button.textContent = paused ? labels.on : labels.off;
      if (paused) finish(); else play();
    });
    const bar = root.querySelector(':scope > .sm-window__bar');
    (bar || root).append(button);
  }
  root.addEventListener('pointerenter', () => { if (!playing) play(); });
  root.addEventListener('focusin', (e) => { if (!playing && !e.target.matches('.sm-pause')) play(); });
  return api;
}

export function startOf(root) {
  const asked = root.dataset.start;
  if (asked === 'enter' || asked === 'view' || asked === 'load') return asked;
  return root.hasAttribute('data-loop') ? 'enter' : 'view';
}

export function ready(start, { isIntersecting, intersectionRatio, intersectionRect, rootBounds }) {
  if (!isIntersecting) return false;
  if (start === 'enter' || start === 'load') return true;
  if (intersectionRatio >= 0.98) return true;
  return Boolean(rootBounds && rootBounds.height && intersectionRect.height >= rootBounds.height * 0.85);
}

export function initMoments(scope = document) {
  const all = [];
  for (const root of scope.querySelectorAll('.sm[data-moment]')) all.push(moment(root, all));
  const watched = new Map();
  const io = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      for (const seat of watched.get(entry.target) || []) {
        const { m } = seat, start = startOf(m.root);
        m.visible = entry.isIntersecting;
        if (seat.armed && ready(start, entry)) { seat.armed = false; m.play(); }
        else if (!entry.isIntersecting) { seat.armed = true; if (start !== 'load') m.finish(); }
      }
    }
  }, { threshold: [0, 0.25, 0.5, 0.75, 0.9, 0.98, 1] });
  for (const m of all) {
    const seat = { m, armed: true };
    if (startOf(m.root) === 'load') { m.visible = true; seat.armed = false; m.play(); }
    const target = m.root.closest('.sm-stage') || m.root;
    if (!watched.has(target)) { watched.set(target, []); io.observe(target); }
    watched.get(target).push(seat);
  }
  return { moments: all, destroy() { io.disconnect(); all.forEach((m) => m.finish()); } };
}
