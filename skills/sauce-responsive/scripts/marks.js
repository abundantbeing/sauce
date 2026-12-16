(function () {
  'use strict';
  if (typeof CanvasRenderingContext2D === 'undefined' || window.__sauceMarks) return;
  const batches = new WeakMap();
  const canvases = new Set();
  const P = CanvasRenderingContext2D.prototype;
  const GAP = 8;

  function record(ctx, text, x, y) {
    const cv = ctx.canvas;
    if (!cv || !String(text).trim()) return;
    const now = performance.now();
    let b = batches.get(cv);
    if (!b || now - b.at > GAP) { b = { at: now, labels: [] }; batches.set(cv, b); canvases.add(cv); }
    b.at = now;
    const m = ctx.measureText(String(text));
    const w = m.width;
    const align = ctx.textAlign, dir = ctx.direction === 'rtl';
    let left = x;
    if (align === 'center') left = x - w / 2;
    else if (align === 'right' || (align === 'end' && !dir) || (align === 'start' && dir)) left = x - w;
    const asc = m.actualBoundingBoxAscent || 0, desc = m.actualBoundingBoxDescent || 0;
    const t = ctx.getTransform();
    const pts = [[left, y - asc], [left + w, y - asc], [left, y + desc], [left + w, y + desc]].map(([px, py]) => [t.a * px + t.c * py + t.e, t.b * px + t.d * py + t.f]);
    b.labels.push({ text: String(text), l: Math.min(...pts.map(p => p[0])), r: Math.max(...pts.map(p => p[0])), t: Math.min(...pts.map(p => p[1])), b: Math.max(...pts.map(p => p[1])) });
  }

  for (const name of ['fillText', 'strokeText']) {
    const real = P[name];
    P[name] = function (text, x, y, ...rest) { try { record(this, text, x, y); } catch (e) {} return real.call(this, text, x, y, ...rest); };
  }

  window.__sauceMarks = {
    labels() {
      const out = [];
      for (const cv of canvases) {
        if (!cv.isConnected) continue;
        const b = batches.get(cv);
        if (!b) continue;
        const r = cv.getBoundingClientRect();
        if (!r.width || !r.height || !cv.width || !cv.height) continue;
        const sx = r.width / cv.width, sy = r.height / cv.height;
        for (const l of b.labels) out.push({ canvas: cv, text: l.text, left: r.left + l.l * sx, right: r.left + l.r * sx, top: r.top + l.t * sy, bottom: r.top + l.b * sy });
      }
      return out;
    },
  };
})();
