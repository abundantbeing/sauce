export const BAYER = [
  0, 32, 8, 40, 2, 34, 10, 42, 48, 16, 56, 24, 50, 18, 58, 26, 12, 44, 4, 36, 14, 46, 6, 38, 60, 28, 52, 20, 62, 30, 54, 22, 3,
  35, 11, 43, 1, 33, 9, 41, 51, 19, 59, 27, 49, 17, 57, 25, 15, 47, 7, 39, 13, 45, 5, 37, 63, 31, 55, 23, 61, 29, 53, 21,
].map((v) => (v + 0.5) / 64);

const reduced = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

const abgr = (hex) => {
  const n = parseInt(String(hex).replace('#', ''), 16);
  return ((255 << 24) | ((n & 255) << 16) | (((n >> 8) & 255) << 8) | ((n >> 16) & 255)) >>> 0;
};

const rng = (seed) => {
  let s = Math.max(1, Math.floor(seed * 2147483)) % 2147483647;
  return () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
};

const loadImage = (src) =>
  new Promise((res, rej) => {
    const im = new Image();
    im.decoding = 'async';
    im.crossOrigin = 'anonymous';
    im.onload = () => res(im);
    im.onerror = rej;
    im.src = src;
  });

export function ditherPrint(host, o) {
  const opt = { light: false, zoom: 1, seed: 7, spread: 0.45, gain: 1.5, lazy: true, weight: 600, ...o };
  const canvas = document.createElement('canvas');
  canvas.className = 'dp__px';
  canvas.setAttribute('aria-hidden', 'true');
  host.prepend(canvas);
  host.dataset.dp = 'forming';
  const st = { p: 0, f: 0, want: 0, grid: null, srcs: null, raf: 0, tween: 0, still: false, dead: false };
  let ro = null;
  let io = null;

  const draw = () => {
    const g = st.grid;
    const ctx = canvas.getContext('2d');
    if (!g || !ctx) return;
    const img = ctx.createImageData(g.w, g.h);
    const px = new Uint32Array(img.data.buffer);
    const on = abgr(opt.ink);
    if (st.p >= 1) {
      const f = st.f;
      for (let y = 0; y < g.h; y++) {
        const row = (y & 7) * 8;
        for (let x = 0; x < g.w; x++) {
          const i = y * g.w + x;
          const a = g.calm[i];
          const b = g.happy[i];
          if (!a && !b) continue;
          const t = BAYER[row + (x & 7)];
          if ((a && b) || (a ? t > f : t <= f)) px[i] = on;
        }
      }
    } else {
      const p = st.p;
      for (let k = 0; k < g.n; k++) {
        const t = Math.min(1, Math.max(0, (p - g.d[k]) / (1 - opt.spread)));
        const e = 1 - (1 - t) * (1 - t) * (1 - t);
        const x = Math.round(g.sx[k] + (g.hx[k] - g.sx[k]) * e);
        const y = Math.round(g.sy[k] + (g.hy[k] - g.sy[k]) * e);
        if (x >= 0 && y >= 0 && x < g.w && y < g.h) px[y * g.w + x] = on;
      }
    }
    ctx.putImageData(img, 0, 0);
    host.dataset.dp = st.p < 1 ? 'forming' : st.f > 0.5 ? 'happy' : 'whole';
  };

  const schedule = () => {
    if (st.raf) return;
    st.raf = requestAnimationFrame(() => {
      st.raf = 0;
      draw();
    });
  };

  const jump = () =>
    canvas.animate?.(
      [
        { transform: 'translateY(0) scale(1, 1)' },
        { transform: 'translateY(2%) scale(1.06, 0.92)', offset: 0.2 },
        { transform: 'translateY(-7%) scale(0.95, 1.06)', offset: 0.55 },
        { transform: 'translateY(0) scale(1, 1)' },
      ],
      { duration: 650, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' },
    );

  const turn = () => {
    if (st.tween) return;
    let last = performance.now();
    const step = (now) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const to = st.p >= 1 ? st.want : 0;
      st.f += Math.sign(to - st.f) * Math.min(Math.abs(to - st.f), dt / 0.45);
      draw();
      st.tween = st.f === to ? 0 : requestAnimationFrame(step);
    };
    st.tween = requestAnimationFrame(step);
  };

  const picture = (src) => ({
    gain: 1,
    draw: (ctx, w, h) => {
      if (typeof src === 'function') return src(ctx, w, h);
      const F = Math.round(Math.min(w, h * 0.84));
      const iw = src.naturalWidth || src.width;
      const ih = src.naturalHeight || src.height;
      const cw = iw / opt.zoom;
      const ch = ih / opt.zoom;
      ctx.drawImage(src, (iw - cw) / 2, (ih - ch) / 2, cw, ch, Math.floor((w - F) / 2), Math.round((h - F) * 0.3), F, F);
    },
  });
  const words = (family, gain) => ({
    gain,
    draw: (ctx, w, h) => {
      const lines = opt.text.split('\n').map((l) => l.replace(/ /g, '  '));
      const bodyOf = (l) => l.replace(/[gjpqy,]/g, 'x');
      const lead = 0.96;
      const measure = (px) => {
        ctx.font = `${opt.weight} ${px}px ${family}`;
        const ms = lines.map((l) => ctx.measureText(l));
        const top = ctx.measureText(bodyOf(lines[0])).actualBoundingBoxAscent;
        const foot = ctx.measureText(bodyOf(lines[lines.length - 1])).actualBoundingBoxDescent;
        return { ms, top, wide: Math.max(...ms.map((m) => m.actualBoundingBoxLeft + m.actualBoundingBoxRight)), tall: top + px * lead * (lines.length - 1) + foot };
      };
      const at = measure(100);
      const size = Math.min((100 * w * 0.8) / at.wide, (100 * h * (lines.length > 1 ? 0.58 : 0.5)) / at.tall);
      const fit = measure(size);
      ctx.textAlign = 'left';
      ctx.fillStyle = '#000';
      const first = h * 0.44 - fit.tall / 2 + fit.top;
      lines.forEach((l, k) => {
        const m = fit.ms[k];
        ctx.fillText(l, w / 2 - (m.actualBoundingBoxRight - m.actualBoundingBoxLeft) / 2, first + k * size * lead);
      });
    },
  });

  const build = () => {
    if (!st.srcs || st.dead) return;
    const cw = canvas.clientWidth;
    const ch = canvas.clientHeight;
    if (!cw || !ch) return;
    const cell = opt.cell || (ch >= 200 ? 4 : 3);
    const w = Math.max(8, Math.round(cw / cell));
    const h = Math.max(8, Math.round(ch / cell));
    canvas.width = w;
    canvas.height = h;
    const off = document.createElement('canvas');
    off.width = w;
    off.height = h;
    const octx = off.getContext('2d', { willReadFrequently: true });
    const bits = (src) => {
      const out = new Uint8Array(w * h);
      octx.clearRect(0, 0, w, h);
      src.draw(octx, w, h);
      const data = octx.getImageData(0, 0, w, h).data;
      for (let y = 0; y < h; y++) {
        const row = (y & 7) * 8;
        for (let x = 0; x < w; x++) {
          const j = (y * w + x) * 4;
          const a = data[j + 3] / 255;
          if (a < 0.05) continue;
          const L = (0.299 * data[j] + 0.587 * data[j + 1] + 0.114 * data[j + 2]) / 255;
          const v = Math.min(1, Math.max(0, ((opt.light ? L : 1 - L) * a - 0.08) * opt.gain)) * src.gain;
          if (v > BAYER[row + (x & 7)]) out[y * w + x] = 1;
        }
      }
      return out;
    };
    const calm = bits(st.srcs[0]);
    const happy = bits(st.srcs[1]);
    let n = 0;
    for (let i = 0; i < calm.length; i++) n += calm[i];
    const g = { w, h, calm, happy, n, hx: new Int16Array(n), hy: new Int16Array(n), sx: new Float32Array(n), sy: new Float32Array(n), d: new Float32Array(n) };
    const r = rng(opt.seed);
    let k = 0;
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        if (!calm[y * w + x]) continue;
        const ang = r() * Math.PI * 2;
        const far = (0.2 + r() * 0.8) * Math.max(w, h) * 0.6;
        g.hx[k] = x;
        g.hy[k] = y;
        g.sx[k] = Math.min(w - 1, Math.max(0, x + Math.cos(ang) * far));
        g.sy[k] = Math.min(h - 1, Math.max(0, y + Math.sin(ang) * far));
        g.d[k] = r() * opt.spread;
        k++;
      }
    }
    st.grid = g;
    if (reduced()) {
      st.still = true;
      st.p = 1;
      st.f = 1;
    }
    draw();
  };

  const start = async () => {
    if (opt.text) {
      const family = opt.font || getComputedStyle(host).fontFamily;
      await document.fonts?.load(`${opt.weight} 100px ${family}`).catch(() => {});
      st.srcs = [words(family, 0.5), words(family, 1)];
    } else {
      const get = (s) => (typeof s === 'string' ? loadImage(s) : s);
      try {
        const [a, b] = await Promise.all([get(opt.calm), get(opt.happy ?? opt.calm)]);
        st.srcs = [picture(a), picture(b)];
      } catch {
        return;
      }
    }
    build();
    let again = 0;
    ro = new ResizeObserver(() => {
      cancelAnimationFrame(again);
      again = requestAnimationFrame(build);
    });
    ro.observe(canvas);
  };

  if (opt.lazy && 'IntersectionObserver' in window) {
    io = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return;
        io.disconnect();
        io = null;
        start();
      },
      { rootMargin: '150% 0px' },
    );
    io.observe(host);
  } else start();

  return {
    set(p) {
      if (st.still) return;
      const v = Math.min(1, Math.max(0, p));
      if (v === st.p) return;
      st.p = v;
      if (v < 1) st.f = 0;
      schedule();
    },
    smile(on) {
      if (st.still) return;
      const want = on ? 1 : 0;
      if (st.want === want) return;
      st.want = want;
      if (on && st.p >= 1) jump();
      turn();
    },
    hop() {
      if (st.p >= 1 && !st.still) jump();
    },
    destroy() {
      st.dead = true;
      io?.disconnect();
      ro?.disconnect();
      cancelAnimationFrame(st.raf);
      cancelAnimationFrame(st.tween);
      canvas.remove();
    },
  };
}

export function scrollProgress(el, { end = 0, onProgress }) {
  let raf = 0;
  const read = () => {
    raf = 0;
    const top = el.getBoundingClientRect().top;
    const vh = innerHeight;
    const to = typeof end === 'function' ? end() : end;
    onProgress(Math.min(1, Math.max(0, (vh - top) / Math.max(1, vh - to))));
  };
  const on = () => raf || (raf = requestAnimationFrame(read));
  addEventListener('scroll', on, { passive: true });
  addEventListener('resize', on);
  read();
  return () => {
    removeEventListener('scroll', on);
    removeEventListener('resize', on);
    cancelAnimationFrame(raf);
  };
}
