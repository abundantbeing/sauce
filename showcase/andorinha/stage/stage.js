import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { halo } from './look.js';

const D2R = Math.PI / 180;
const lerp = (a, b, t) => a + (b - a) * t;
const damp = (a, b, rate, dt) => lerp(a, b, 1 - Math.exp(-rate * dt));
const easeIn = t => t * t * t;
const easeOut = t => 1 - Math.pow(1 - t, 3);

export function createStage(opts) {
  const host = opts.host;
  const reduce = () => matchMedia('(prefers-reduced-motion: reduce)').matches || document.documentElement.dataset.reduceMotion === 'true';

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
  } catch (e) {
    host.classList.add('stage-nogl');
    return null;
  }
  renderer.setClearColor(0x000000, 0);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  const canvas = renderer.domElement;
  canvas.className = 'stage-canvas';
  canvas.setAttribute('aria-hidden', 'true');
  host.prepend(canvas);

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.03).texture;
  scene.environmentIntensity = 0.85;
  pmrem.dispose();

  const camera = new THREE.PerspectiveCamera(opts.view.fov, 1, 10, 6000);
  const hemi = new THREE.HemisphereLight(0xfff6ea, 0xd9a860, 0.9);
  const key = new THREE.DirectionalLight(0xfff3e2, 2.4);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  key.shadow.radius = 7;
  key.shadow.bias = -0.0004;
  key.shadow.normalBias = 0.6;
  Object.assign(key.shadow.camera, { left: -260, right: 260, top: 260, bottom: -260, near: 50, far: 1400 });
  const rim = new THREE.DirectionalLight(0xffffff, 1.1);
  rim.position.set(260, 220, -320);
  scene.add(hemi, key, key.target, rim);

  const model = opts.build(renderer);
  scene.add(model.root);

  const sweep = sweepGeometry();
  const catcher = new THREE.Mesh(sweep, new THREE.ShadowMaterial({ color: 0x000000, opacity: 0.3, side: THREE.DoubleSide }));
  catcher.receiveShadow = true;
  scene.add(catcher);
  const contact = halo(opts.fit.width * 0.66, new THREE.Color(0x000000), 0.55);
  contact.position.y = 0.15;
  scene.add(contact);

  function sweepGeometry() {
    const pts = [], depth = 260, cove = 140, wall = 900, n = 48;
    pts.push([0, 700]);
    pts.push([0, -depth]);
    for (let i = 1; i <= n; i++) { const a = (i / n) * Math.PI / 2; pts.push([cove - Math.cos(a) * cove, -depth - Math.sin(a) * cove]); }
    pts.push([wall, -depth - cove]);
    const width = 2400, pos = [], idx = [];
    pts.forEach(([y, z], i) => { pos.push(-width / 2, y, z, width / 2, y, z); if (i) { const a = (i - 1) * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); } });
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setIndex(idx);
    g.computeVertexNormals();
    return g;
  }

  let W = 1, H = 1, visible = true, raf = 0, last = 0;
  const state = { angle: opts.startAngle ?? -0.35, spin: 0, drag: null, takenAt: -1e9, slide: 0, light: 0, swap: null };
  const autoSpeed = (Math.PI * 2) / (opts.turnSeconds || 36);
  const idleMs = opts.idle ?? 6000;

  function setPalette(p) {
    catcher.material.color.set(p.shadow);
    contact.material.color.set(p.shadow);
    hemi.groundColor.set(p.bounce);
    wake();
  }

  function camFor(w, h) {
    const f = opts.frame(w, h);
    const fov = opts.view.fov, t = 2 * Math.tan((fov * D2R) / 2), aspect = w / h;
    const dH = opts.fit.height / (f.fill * t);
    const dW = opts.fit.width / (f.maxWidth * t * aspect);
    return { ...f, dist: Math.max(dH, dW), fov };
  }

  function place(w, h) {
    const c = camFor(w, h);
    const az = (opts.view.az || 0) * D2R, el = (c.el ?? opts.view.el) * D2R;
    const ty = opts.fit.center;
    camera.fov = c.fov;
    camera.aspect = w / h;
    camera.position.set(c.dist * Math.cos(el) * Math.sin(az), ty + c.dist * Math.sin(el), c.dist * Math.cos(el) * Math.cos(az));
    camera.lookAt(0, ty, 0);
    camera.setViewOffset(w, h, w * (0.5 - c.fx), h * (0.5 - c.fy), w, h);
    camera.updateProjectionMatrix();
  }

  function resize() {
    W = host.clientWidth || 1; H = host.clientHeight || 1;
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, W < 760 ? 1.5 : 1.75));
    renderer.setSize(W, H, false);
    place(W, H);
    wake();
  }

  function lightAt(t) {
    const a = (-38 + 26 * Math.sin(t)) * D2R;
    key.position.set(Math.sin(a) * 520, 560, Math.cos(a) * 520);
    key.target.position.set(0, 40, 0);
  }

  function slideSpan() {
    const f = framing();
    const perUnit = Math.max(1e-3, (f.width * W) / opts.fit.width);
    return (Math.max(f.right, 1 - f.left) * W + f.width * W * 0.15) / perUnit;
  }

  function swap(apply, dir = 1) {
    if (reduce()) { apply(); wake(); return; }
    if (state.swap && !state.swap.applied) state.swap.apply();
    state.swap = { start: performance.now(), apply, applied: false, dir: dir < 0 ? -1 : 1, span: slideSpan(), from: state.slide };
    wake();
  }

  function onDown(e) {
    if (e.button !== undefined && e.button !== 0) return;
    state.drag = { x: e.clientX, y: e.clientY, a: state.angle, id: e.pointerId, touch: e.pointerType === 'touch', claimed: false, lastX: e.clientX, lastT: performance.now(), v: 0 };
    state.takenAt = performance.now();
    host.dataset.taken = '';
  }
  function onMove(e) {
    const d = state.drag;
    if (!d || e.pointerId !== d.id) return;
    const dx = e.clientX - d.x, dy = e.clientY - d.y;
    if (d.touch && !d.claimed) {
      if (Math.abs(dy) > Math.abs(dx) && Math.abs(dy) > 8) { state.drag = null; return; }
      if (Math.abs(dx) > 8) { d.claimed = true; try { canvas.setPointerCapture(e.pointerId); } catch (_) {} } else return;
    }
    const now = performance.now();
    const k = 2.6 / Math.max(260, W * 0.32);
    state.angle = d.a + dx * k;
    d.v = ((e.clientX - d.lastX) * k) / Math.max(1, now - d.lastT) * 1000;
    d.lastX = e.clientX; d.lastT = now;
    state.takenAt = now;
    wake();
  }
  function onUp(e) {
    const d = state.drag;
    if (!d || e.pointerId !== d.id) return;
    state.spin = Math.max(-9, Math.min(9, d.v || 0));
    state.drag = null;
    state.takenAt = performance.now();
    wake();
  }
  canvas.addEventListener('pointerdown', onDown);
  addEventListener('pointermove', onMove, { passive: true });
  addEventListener('pointerup', onUp);
  addEventListener('pointercancel', onUp);

  function nudge(rad) {
    state.takenAt = performance.now();
    host.dataset.taken = '';
    state.spin += rad * 3;
    wake();
  }

  const ro = new ResizeObserver(resize);
  ro.observe(host);
  const io = new IntersectionObserver(es => { visible = es[0].isIntersecting; if (visible) wake(); });
  io.observe(host);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) wake(); });

  function wake() { if (!raf && visible && !document.hidden) { last = performance.now(); raf = requestAnimationFrame(frame); } }

  let clock = 0;
  function frame(now) {
    raf = 0;
    const dt = Math.max(0, Math.min(0.05, (now - last) / 1000)); last = now;
    const rm = reduce();
    const taken = !!state.drag || now - state.takenAt < idleMs;
    if (!taken && host.dataset.taken !== undefined) delete host.dataset.taken;
    let moving = false;

    if (!state.drag) {
      const target = rm || taken ? 0 : autoSpeed;
      state.spin = damp(state.spin, target, taken ? 2.4 : 0.9, dt);
      state.angle += state.spin * dt;
      if (Math.abs(state.spin - target) > 1e-3) moving = true;
      if (!rm && !taken) moving = true;
    }
    if (!rm) { clock += dt; moving = true; }
    lightAt(rm ? 0 : clock * (Math.PI * 2) / 16);

    if (state.swap) {
      const s = state.swap, out = opts.slideOut ?? 0.26, back = opts.slideIn ?? 0.5;
      s.t = (now - s.start) / 1000;
      const exit = opts.side ?? -s.dir, enter = opts.side ?? s.dir;
      if (s.t < out) state.slide = s.from + (exit * s.span - s.from) * easeIn(s.t / out);
      else {
        if (!s.applied) { s.applied = true; s.apply(); }
        const u = Math.min(1, (s.t - out) / back);
        state.slide = enter * (1 - easeOut(u)) * s.span;
        if (u >= 1) { state.slide = 0; state.swap = null; opts.onSet && opts.onSet(); }
      }
      moving = true;
    }

    model.root.rotation.y = state.angle;
    model.root.position.x = state.slide;
    contact.position.x = state.slide;
    contact.material.opacity = 0.55;
    contact.scale.set(1, 1, 1);

    renderer.render(scene, camera);
    opts.onFrame && opts.onFrame();
    if (visible && !document.hidden && (moving || state.drag)) raf = requestAnimationFrame(frame);
  }

  function framing() {
    const keep = model.root.position.x;
    model.root.position.x = 0;
    model.root.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(model.root);
    model.root.position.x = keep;
    model.root.updateMatrixWorld(true);
    let l = 1, t = 1, r = 0, b = 0;
    const v = new THREE.Vector3();
    for (const x of [box.min.x, box.max.x]) for (const y of [box.min.y, box.max.y]) for (const z of [box.min.z, box.max.z]) {
      v.set(x, y, z).project(camera);
      const px = (v.x + 1) / 2, py = (1 - v.y) / 2;
      l = Math.min(l, px); r = Math.max(r, px); t = Math.min(t, py); b = Math.max(b, py);
    }
    return { left: l, top: t, right: r, bottom: b, width: r - l, height: b - t, cx: (l + r) / 2, cy: (t + b) / 2 };
  }

  function packshot(apply, w, h, o = {}) {
    const saved = { slide: state.slide, angle: model.root.rotation.y };
    apply();
    catcher.visible = false;
    contact.visible = o.floor !== false;
    model.root.rotation.y = -0.32; model.root.position.x = 0; contact.position.x = 0;
    contact.material.opacity = 0.55; contact.scale.set(1, 1, 1);
    renderer.setPixelRatio(1); renderer.setSize(w, h, false);
    camera.aspect = w / h;
    const el = 5 * D2R, ty = opts.fit.center, t = 2 * Math.tan((opts.view.fov * D2R) / 2);
    const dist = Math.max(opts.fit.height / (0.7 * t), opts.fit.width / (0.7 * t * (w / h)));
    camera.position.set(0, ty + dist * Math.sin(el), dist * Math.cos(el));
    camera.lookAt(0, ty, 0);
    camera.clearViewOffset(); camera.updateProjectionMatrix();
    lightAt(0);
    renderer.render(scene, camera);
    const url = canvas.toDataURL(o.type || 'image/png', 0.92);
    catcher.visible = true;
    contact.visible = true;
    model.root.rotation.y = saved.angle; model.root.position.x = saved.slide; contact.position.x = saved.slide;
    resize();
    renderer.render(scene, camera);
    return url;
  }

  resize();
  lightAt(0);
  renderer.render(scene, camera);
  host.classList.add('stage-live');
  wake();

  return {
    scene, camera, renderer, model,
    swap, nudge, setPalette, framing, packshot, wake,
    get taken() { return !!state.drag || performance.now() - state.takenAt < idleMs; },
    dispose() {
      cancelAnimationFrame(raf);
      ro.disconnect(); io.disconnect();
      removeEventListener('pointermove', onMove); removeEventListener('pointerup', onUp); removeEventListener('pointercancel', onUp);
      renderer.dispose(); canvas.remove();
      host.classList.remove('stage-live');
    },
  };
}
