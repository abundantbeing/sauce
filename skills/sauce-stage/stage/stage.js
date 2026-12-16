import * as THREE from 'three';
import { readPalette, toonRamp, lights, bodyMaterial, litMaterial, studio, hullMaterial, edgeMaterial, hullGeometry, edgeGeometry, halo } from './look.js';
import * as parts from './parts.js';

const D2R = Math.PI / 180;
const clamp01 = x => Math.min(1, Math.max(0, x));
const smoother = t => t * t * t * (t * (t * 6 - 15) + 10);
const lerp = (a, b, t) => a + (b - a) * t;
const damp = (a, b, rate, dt) => lerp(a, b, 1 - Math.exp(-rate * dt));

export function createStage(opts) {
  const host = opts.host;
  const track = opts.track || host.parentElement;
  const written = [...opts.shots].sort((a, b) => a.at - b.at);
  let shots = written;
  const reduce = () => matchMedia('(prefers-reduced-motion: reduce)').matches || document.documentElement.dataset.reduceMotion === 'true';
  const lit = opts.look === 'lit';
  const outlinePx = opts.outline ?? (lit ? 0 : 2);
  const turn = opts.turn || 0;

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: !!opts.preserve });
  } catch (e) {
    host.classList.add('stage-nogl');
    return null;
  }
  renderer.setClearColor(0x000000, 0);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  if (lit) { renderer.toneMapping = opts.tone === 'film' ? THREE.ACESFilmicToneMapping : THREE.NeutralToneMapping; renderer.toneMappingExposure = opts.exposure ?? 1; }
  const canvas = renderer.domElement;
  canvas.className = 'stage-canvas';
  canvas.setAttribute('aria-hidden', 'true');
  host.prepend(canvas);
  host.classList.add('stage-live');

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(30, 1, 1, 4000);
  const rig = lights(scene, lit);
  if (lit) { scene.environment = studio(renderer); rig.amb.intensity *= 0.25; }
  const ramp = toonRamp(opts.ramp);
  let pal = readPalette(host);

  const root = opts.build({ THREE, ...parts });
  scene.add(root);
  const restX = root.rotation.x;
  root.updateMatrixWorld(true);
  const slotMats = {};
  const colourOf = slot => (slot === 'accent' ? pal.accent : pal.mats[(+slot || 3) - 1]);
  const matFor = (slot, finish) => slotMats[`${slot}|${finish || ''}`] ||= lit ? litMaterial(colourOf(slot), finish) : bodyMaterial(colourOf(slot), ramp);
  const items = [];
  const groups = new Map();
  root.traverse(o => {
    const p = o.isMesh && o.userData.part;
    if (!p) return;
    if (!(lit && o.userData.keepMaterial)) o.material = matFor(p.slot, p.finish);
    const hull = new THREE.Mesh(hullGeometry(o.geometry), hullMaterial(pal.outline));
    hull.raycast = () => {};
    const edges = new THREE.LineSegments(edgeGeometry(o.geometry), edgeMaterial(pal.outline));
    edges.raycast = () => {};
    hull.visible = edges.visible = outlinePx > 0;
    o.add(hull, edges);
    const it = { mesh: o, hull, edges, base: o.position.clone(), dir: new THREE.Vector3(...p.explode), part: p };
    items.push(it);
    let g = groups.get(p.group);
    if (!g) groups.set(p.group, g = { name: p.group, label: null, hotspot: false, items: [], order: p.order, t: 0, v: 0, flash: 0 });
    g.items.push(it);
    if (p.label && !g.label) g.label = p.label;
    if (p.hotspot) g.hotspot = true;
    g.order = Math.min(g.order, p.order);
  });
  const maxOrder = Math.max(0, ...[...groups.values()].map(g => g.order));
  const bounds = new THREE.Box3().setFromObject(root);
  const size = bounds.getSize(new THREE.Vector3());
  const shadow = halo(Math.max(size.x, size.z) * 0.62, pal.halo, opts.haloOpacity ?? 0.09);
  shadow.position.set((bounds.min.x + bounds.max.x) / 2, bounds.min.y - 0.05, (bounds.min.z + bounds.max.z) / 2);
  scene.add(shadow);

  const ui = document.createElement('div');
  ui.className = 'stage-ui';
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('class', 'stage-lines'); svg.setAttribute('aria-hidden', 'true');
  ui.append(svg);
  const back = Object.assign(document.createElement('button'), { type: 'button', className: 'stage-back', textContent: opts.backLabel || 'Back to the overview' });
  back.hidden = true;
  back.onclick = () => leave();
  ui.append(back);
  host.append(ui);
  const spots = [], labels = new Map();
  for (const g of groups.values()) {
    if (g.label) {
      const el = document.createElement('div');
      el.className = 'stage-callout';
      el.innerHTML = `<b></b>${g.label.spec ? '<span></span>' : ''}`;
      el.querySelector('b').textContent = g.label.title;
      if (g.label.spec) el.querySelector('span').textContent = g.label.spec;
      const line = document.createElementNS('http://www.w3.org/2000/svg', 'line');
      svg.append(line);
      ui.append(el);
      labels.set(g.name, { el, line, on: 0 });
    }
    if (g.hotspot) {
      const b = Object.assign(document.createElement('button'), { type: 'button', className: 'stage-spot' });
      b.setAttribute('aria-label', (g.label && g.label.title) || g.name);
      b.onclick = e => { e.stopPropagation(); fly(g.name); };
      ui.append(b);
      spots.push({ b, g });
    }
  }

  const cam = { az: 0, el: 20, dist: 60, fov: 30, tx: 0, ty: 0, tz: 0, fx: .5, fy: .5 };
  const frameFor = opts.frame || ((w, h, side = 'right') => w >= 900 ? [side === 'left' ? 0.36 : side === 'center' ? 0.5 : 0.64, 0.47]
    : w >= 600 ? [side === 'left' ? 0.4 : side === 'center' ? 0.5 : 0.6, 0.42] : [0.5, 0.34]);
  const portraitScale = (w, h) => (w / h < 1.6 ? Math.pow(1.6 / (w / h), 0.62) : 1);
  const pullBack = shot => (shot.fitted ? 1 : portraitScale(W, H));
  let goal = { ...cam }, explodeGoal = 0, callouts = [];
  let progress = 0, focus = null, dragAz = 0, dragEl = 0, dragging = null;
  let lastInput = performance.now(), idle = 0, raf = 0, last = 0, visible = true, flashAt = 0;
  let spinV = 0, tilt = 0, turning = 0;
  const center = new THREE.Vector3(), tmp = new THREE.Vector3();

  function shotAt(p) {
    const framed = shot => ({ ...shot, dist: shot.dist * pullBack(shot) });
    if (p <= shots[0].at) return { ...framed(shots[0]), u: 0, near: shots[0] };
    const lastShot = shots[shots.length - 1];
    if (p >= lastShot.at) return { ...framed(lastShot), u: 1, near: lastShot };
    let i = 0;
    while (i < shots.length - 2 && p > shots[i + 1].at) i++;
    const a = shots[i], b = shots[i + 1];
    const u = (p - a.at) / (b.at - a.at || 1);
    if (reduce()) return { ...framed(u < 0.5 ? a : b), u, near: u < 0.5 ? a : b };
    const e = smoother(clamp01(u));
    const ta = a.target || [0, 0, 0], tb = b.target || ta;
    return {
      az: lerp(a.az, b.az, e), el: lerp(a.el, b.el, e),
      dist: Math.exp(lerp(Math.log(a.dist * pullBack(a)), Math.log(b.dist * pullBack(b)), e)),
      fov: lerp(a.fov || 30, b.fov || a.fov || 30, e),
      target: [0, 1, 2].map(k => lerp(ta[k], tb[k], e)),
      explode: lerp(a.explode || 0, b.explode || 0, e),
      frame: (fa => (fb => [lerp(fa[0], fb[0], e), lerp(fa[1], fb[1], e)])(b.frame || frameFor(W, H, b.side)))(a.frame || frameFor(W, H, a.side)),
      u, near: Math.abs(u) < 0.5 ? a : b,
      settled: Math.min(u, 1 - u) < 0.18,
    };
  }

  function groupCenter(g, out) {
    const b = new THREE.Box3();
    g.items.forEach(it => b.expandByObject(it.mesh));
    return b.getCenter(out);
  }
  function groupRadius(g) {
    const b = new THREE.Box3();
    g.items.forEach(it => b.expandByObject(it.mesh));
    return b.getSize(tmp).length() / 2;
  }

  function computeGoal() {
    const s = shotAt(progress);
    explodeGoal = s.explode || 0;
    callouts = s.settled !== false ? (s.near.callouts || []) : [];
    if (W < 600) callouts = callouts.slice(0, 1);
    if (focus) {
      const g = groups.get(focus);
      groupCenter(g, center);
      const r = Math.max(groupRadius(g), 2);
      const [fx, fy] = frameFor(W, H, s.near.side);
      goal = { az: s.az + 28, el: 24, dist: Math.max(r * 7, 30) * portraitScale(W, H), fov: 26, tx: center.x, ty: center.y, tz: center.z, fx, fy };
      callouts = [focus];
    } else {
      const t = s.target || [0, 0, 0];
      const [fx, fy] = s.frame || frameFor(W, H, s.side);
      goal = { az: s.az, el: s.el, dist: s.dist, fov: s.fov || 30, tx: t[0], ty: t[1], tz: t[2], fx, fy };
    }
  }

  function onScroll() {
    const r = track.getBoundingClientRect();
    const range = Math.max(1, r.height - innerHeight);
    progress = clamp01(-r.top / range);
    lastInput = performance.now();
    if (focus && opts.leaveFocusOnScroll !== false) leave(true);
    wake();
  }
  addEventListener('scroll', onScroll, { passive: true });

  canvas.addEventListener('pointerdown', e => {
    dragging = { x: e.clientX, y: e.clientY, az: dragAz, el: dragEl, rot: root.rotation.y, tilt, lx: e.clientX, lt: performance.now(), moved: 0, id: e.pointerId, touch: e.pointerType === 'touch' };
    spinV = 0;
    lastInput = performance.now();
  });
  addEventListener('pointermove', e => {
    if (!dragging || e.pointerId !== dragging.id) return;
    const dx = e.clientX - dragging.x, dy = e.clientY - dragging.y;
    if (dragging.touch && !dragging.claimed) {
      if (Math.abs(dy) > Math.abs(dx) && Math.abs(dy) > 6) { dragging = null; return; }
      if (Math.abs(dx) > 6) { dragging.claimed = true; canvas.setPointerCapture(e.pointerId); }
      else return;
    }
    dragging.moved = Math.max(dragging.moved, Math.hypot(dx, dy));
    if (opts.spin) {
      const now = performance.now(), step = Math.max(1, now - dragging.lt);
      root.rotation.y = dragging.rot + dx * 0.0105;
      tilt = Math.max(-0.35, Math.min(0.35, dragging.tilt + dy * 0.004));
      spinV = lerp(spinV, ((e.clientX - dragging.lx) * 0.0105) / (step / 1000), 0.5);
      dragging.lx = e.clientX; dragging.lt = now;
    } else {
      dragAz = dragging.az - dx * 0.35;
      dragEl = Math.max(-35, Math.min(45, dragging.el + dy * 0.25));
    }
    lastInput = performance.now();
    wake();
  });
  addEventListener('pointerup', e => {
    if (!dragging || e.pointerId !== dragging.id) return;
    const tap = dragging.moved < 6;
    dragging = null;
    if (tap) pick(e);
    wake();
  });
  addEventListener('keydown', e => { if (e.key === 'Escape' && focus) leave(); });

  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
  function pick(e) {
    const r = canvas.getBoundingClientRect();
    ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    const hit = ray.intersectObjects(items.map(i => i.mesh), false)[0];
    const name = hit && hit.object.userData.part.group;
    if (name && groups.get(name).label) fly(name); else if (focus) leave();
  }

  function fly(name) {
    if (!groups.has(name)) return;
    focus = name;
    back.hidden = false;
    opts.onFocus && opts.onFocus(name);
    wake();
  }
  function leave(silent) {
    focus = null;
    back.hidden = true;
    if (!silent) opts.onFocus && opts.onFocus(null);
    wake();
  }

  function recolour() {
    pal = readPalette(host);
    for (const [key, m] of Object.entries(slotMats)) m.color.copy(colourOf(key.split('|')[0]));
    items.forEach(it => { it.hull.material.uniforms.color.value.copy(pal.outline); it.edges.material.color.copy(pal.outline); });
    shadow.material.color.copy(pal.halo);
    wake();
  }
  const mo = new MutationObserver(recolour);
  mo.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme', 'class', 'style'] });
  const mq = matchMedia('(prefers-color-scheme: dark)');
  mq.addEventListener('change', recolour);

  let W = 1, H = 1;
  function resize() {
    W = host.clientWidth || 1; H = host.clientHeight || 1;
    shots = W < 600 ? written.map(shot => (shot.phone ? { ...shot, ...shot.phone, fitted: shot.phone.dist !== undefined } : shot)) : written;
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, W < 760 ? 1.5 : 1.75));
    renderer.setSize(W, H, false);
    camera.aspect = W / H;
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    wake();
  }
  const ro = new ResizeObserver(resize);
  ro.observe(host);
  const io = new IntersectionObserver(es => { visible = es[0].isIntersecting; if (visible) wake(); });
  io.observe(host);

  function wake() { if (!raf && visible) { last = performance.now(); raf = requestAnimationFrame(frame); } }

  function frame(now) {
    raf = 0;
    const dt = Math.max(0, Math.min(0.05, (now - last) / 1000)); last = Math.max(last, now);
    const rm = reduce();
    computeGoal();
    if (!dragging) { dragAz = rm ? 0 : damp(dragAz, 0, 2.2, dt); dragEl = rm ? 0 : damp(dragEl, 0, 2.2, dt); }
    idle = rm ? 0 : damp(idle, now - lastInput > 3500 && !focus ? 1 : 0, 0.8, dt);
    const sway = opts.spin ? 0 : idle * 7 * Math.sin(now / 4200);
    if (opts.spin && !dragging) {
      spinV *= Math.exp(-1.6 * dt);
      if (rm) spinV = 0;
      root.rotation.y += spinV * dt;
      tilt = rm ? 0 : damp(tilt, 0, 2.4, dt);
    }
    turning = rm || dragging || focus ? 0 : damp(turning, now - lastInput > (opts.turnAfter ?? 2500) ? 1 : 0, 0.9, dt);
    if (turn) root.rotation.y += turn * D2R * turning * dt;
    if (opts.spin) root.rotation.x = restX + tilt;
    for (const k of Object.keys(cam)) cam[k] = rm ? goal[k] : damp(cam[k], goal[k], 4.2, dt);
    let moving = false;
    const S = 0.22;
    for (const g of groups.values()) {
      let target = clamp01((explodeGoal * (1 + S * maxOrder) - S * g.order));
      if (focus === g.name && g.items.some(it => it.dir.lengthSq() > 0)) target = Math.max(target, 0.35);
      if (rm) { g.t = target; g.v = 0; }
      else { const k = 90, c = 2 * Math.sqrt(k); g.v += (k * (target - g.t) - c * g.v) * dt; g.t += g.v * dt; }
      if (g.prev > 0.06 && g.t < 0.01 && target === 0) g.flash = 1;
      g.prev = g.t;
      g.flash = Math.max(0, g.flash - dt * 2.4);
      if (Math.abs(target - g.t) > 1e-3 || Math.abs(g.v) > 1e-3 || g.flash > 0) moving = true;
      for (const it of g.items) {
        it.mesh.position.copy(it.base).addScaledVector(it.dir, g.t);
        const col = it.hull.material.uniforms.color.value;
        col.copy(pal.outline).lerp(pal.accent, g.flash);
        it.edges.material.color.copy(col);
      }
    }
    const az = (cam.az + dragAz + sway) * D2R, el = Math.max(-80, Math.min(85, cam.el + dragEl)) * D2R;
    camera.fov = cam.fov;
    camera.position.set(cam.tx + cam.dist * Math.cos(el) * Math.sin(az), cam.ty + cam.dist * Math.sin(el), cam.tz + cam.dist * Math.cos(el) * Math.cos(az));
    camera.lookAt(cam.tx, cam.ty, cam.tz);
    camera.setViewOffset(W, H, W * (0.5 - cam.fx), H * (0.5 - cam.fy), W, H);
    camera.updateProjectionMatrix();
    const focal = (H / 2) / Math.tan((camera.fov * D2R) / 2);
    items.forEach(it => { const u = it.hull.material.uniforms; u.focal.value = focal; u.px.value = outlinePx; });
    renderer.render(scene, camera);
    overlay(dt, rm);
    if (opts.onFrame) {
      const gs = [...groups.values()].filter(g => g.items.some(it => it.dir.lengthSq() > 0));
      opts.onFrame({ focus, label: focus && groups.get(focus).label, explode: gs.length ? Math.max(...gs.map(g => g.t)) : 0, progress });
    }
    const settling = Object.keys(cam).some(k => Math.abs(cam[k] - goal[k]) > 1e-3) || Math.abs(dragAz) > 0.01 || Math.abs(dragEl) > 0.01;
    if (!settling && !moving && !dragging) checkFraming();
    const spinning = Math.abs(spinV) > 0.002 || Math.abs(tilt) > 0.001 || (turn && !rm);
    if (visible && (moving || settling || dragging || spinning || idle > 0.001 || now - lastInput < 4500)) raf = requestAnimationFrame(frame);
  }

  function framing() {
    const box = new THREE.Box3().setFromObject(root);
    let l = 1, t = 1, r = 0, b = 0;
    for (const x of [box.min.x, box.max.x]) for (const y of [box.min.y, box.max.y]) for (const z of [box.min.z, box.max.z]) {
      const p = project(new THREE.Vector3(x, y, z));
      l = Math.min(l, p.x / W); r = Math.max(r, p.x / W); t = Math.min(t, p.y / H); b = Math.max(b, p.y / H);
    }
    return { left: l, top: t, right: r, bottom: b, width: r - l, height: b - t, cx: (l + r) / 2, cy: (t + b) / 2 };
  }

  let framingChecked = false;
  function checkFraming() {
    if (framingChecked || W < 900 || progress > 0.02) return;
    framingChecked = true;
    const f = framing();
    if (Math.max(f.height, f.width * H / W * 1.6) < 0.45) console.warn(`sauce-stage: the establishing shot frames the object small (${Math.round(f.height * 100)}% of the screen's height). Move the camera in (dist) or lower the elevation until it fills about 60%.`);
    if (f.left < 0.02 || f.right > 0.98 || f.top < 0.06 || f.bottom > 0.98) console.warn('sauce-stage: the establishing shot pushes the object off an edge of the screen. Frame it whole, on its side of the copy.');
  }

  function project(v) {
    tmp.copy(v).project(camera);
    return { x: (tmp.x + 1) / 2 * W, y: (1 - tmp.y) / 2 * H, behind: tmp.z > 1 };
  }

  function overlay(dt, rm) {
    const apart = Math.max(0, ...spots.map(s => s.g.t));
    const first = spots.reduce((m, s) => (!m || s.g.order < m.g.order ? s : m), null);
    for (const sp of spots) {
      const { b, g } = sp;
      const p = project(groupCenter(g, center));
      const show = !focus && !p.behind && p.x > 0 && p.x < W && p.y > 0 && p.y < H && (apart > 0.15 || sp === first);
      b.style.transform = `translate(${p.x.toFixed(1)}px, ${p.y.toFixed(1)}px)`;
      b.classList.toggle('on', show);
      b.tabIndex = show || !focus ? 0 : -1;
    }
    const placed = [];
    for (const [name, l] of labels) {
      const want = callouts.includes(name) ? 1 : 0;
      l.on = rm ? want : damp(l.on, want, 9, dt);
      l.el.style.opacity = l.on.toFixed(3);
      l.line.style.opacity = l.on.toFixed(3);
      if (l.on < 0.01) { l.el.style.visibility = 'hidden'; continue; }
      l.el.style.visibility = 'visible';
      const p = project(groupCenter(groups.get(name), center));
      const right = W < 600 ? p.x < W * 0.5 : cam.fx >= 0.5;
      const lw = l.el.offsetWidth || 160;
      const lh = l.el.offsetHeight || 44;
      const lx = right ? Math.min(W - 16 - lw, p.x + Math.min(160, W * 0.16)) : Math.max(16 + lw, p.x - Math.min(160, W * 0.16));
      placed.push({ l, p, right, lx, lh, ly: Math.max(24, Math.min(H - 24, p.y - 28)) });
    }
    for (const side of [true, false]) {
      const column = placed.filter(c => c.right === side).sort((a, b) => a.ly - b.ly);
      for (let i = 1; i < column.length; i++) {
        const above = column[i - 1], here = column[i];
        here.ly = Math.max(here.ly, above.ly + (above.lh + here.lh) / 2 + 8);
      }
      for (let i = column.length - 1; i >= 0; i--) {
        const below = column[i + 1], here = column[i];
        const floor = below ? below.ly - (below.lh + here.lh) / 2 - 8 : H - 16 - here.lh / 2;
        here.ly = Math.min(here.ly, floor);
      }
    }
    for (const { l, p, right, lx, ly } of placed) {
      l.el.style.transform = `translate(${lx.toFixed(1)}px, ${ly.toFixed(1)}px) translate(${right ? '0' : '-100%'}, -50%)`;
      l.line.setAttribute('x1', p.x.toFixed(1)); l.line.setAttribute('y1', p.y.toFixed(1));
      l.line.setAttribute('x2', (lx + (right ? -6 : 6)).toFixed(1)); l.line.setAttribute('y2', ly.toFixed(1));
    }
  }

  resize();
  onScroll();
  computeGoal();
  Object.assign(cam, goal);
  wake();
  opts.onReady && opts.onReady();

  return {
    scene, camera, renderer, root, groups,
    fly, leave,
    get focused() { return focus; },
    framing,
    setProgress(p) { progress = clamp01(p); wake(); },
    snapshot({ shot = 0, width = 1600, height = 1000 } = {}) {
      const s = typeof shot === 'number' ? shots[shot] : shot;
      const saved = { W, H, progress };
      progress = s.at ?? 0; computeGoal(); Object.assign(cam, goal);
      for (const g of groups.values()) { g.t = clamp01(s.explode || 0); g.v = 0; g.items.forEach(it => it.mesh.position.copy(it.base).addScaledVector(it.dir, g.t)); }
      renderer.setPixelRatio(1); renderer.setSize(width, height, false); camera.aspect = width / height; W = width; H = height;
      const az = cam.az * D2R, el = cam.el * D2R;
      camera.fov = cam.fov;
      camera.position.set(cam.tx + cam.dist * Math.cos(el) * Math.sin(az), cam.ty + cam.dist * Math.sin(el), cam.tz + cam.dist * Math.cos(el) * Math.cos(az));
      camera.lookAt(cam.tx, cam.ty, cam.tz); camera.clearViewOffset(); camera.updateProjectionMatrix();
      const focal = (height / 2) / Math.tan((camera.fov * D2R) / 2);
      items.forEach(it => { it.hull.material.uniforms.focal.value = focal; });
      renderer.render(scene, camera);
      const url = canvas.toDataURL('image/png');
      progress = saved.progress; resize();
      return url;
    },
    dispose() {
      cancelAnimationFrame(raf);
      removeEventListener('scroll', onScroll);
      ro.disconnect(); io.disconnect(); mo.disconnect(); mq.removeEventListener('change', recolour);
      renderer.dispose(); canvas.remove(); ui.remove();
      host.classList.remove('stage-live');
    },
  };
}
