import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

export function part(name, geometry, slot, opts = {}) {
  const mesh = new THREE.Mesh(geometry);
  mesh.name = name;
  if (opts.at) mesh.position.fromArray(opts.at);
  if (opts.rot) mesh.rotation.set(...opts.rot.map(d => THREE.MathUtils.degToRad(d)));
  mesh.userData.part = {
    name, slot,
    explode: opts.explode || [0, 0, 0],
    order: opts.order ?? 0,
    label: opts.label || null,
    hotspot: !!opts.hotspot,
    finish: opts.finish || null,
    group: opts.group || name,
  };
  return mesh;
}

export const box = (w, h, d, r = 0.4, seg = 3) => new RoundedBoxGeometry(w, h, d, seg, Math.min(r, w / 2, h / 2, d / 2));

export function taper(geom, k = 0.8, pivot = 0) {
  const p = geom.attributes.position;
  const box3 = new THREE.Box3().setFromBufferAttribute(p);
  const h = box3.max.y - box3.min.y || 1;
  for (let i = 0; i < p.count; i++) {
    const t = (p.getY(i) - box3.min.y) / h;
    if (p.getY(i) < pivot) continue;
    const s = 1 + (k - 1) * t;
    p.setX(i, p.getX(i) * s); p.setZ(i, p.getZ(i) * s);
  }
  p.needsUpdate = true;
  geom.computeVertexNormals();
  return geom;
}

export const cyl = (rTop, rBottom, h, seg = 40) => new THREE.CylinderGeometry(rTop, rBottom, h, seg, 1);

export const lathe = (profile, seg = 56) => new THREE.LatheGeometry(profile.map(([r, y]) => new THREE.Vector2(r, y)), seg);

export const tube = (points, radius, tubular = 96, radial = 14) =>
  new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points.map(p => new THREE.Vector3(...p))), tubular, radius, radial, false);

export function coil(r, wire, turns, height, seg = 320) {
  const pts = [];
  for (let i = 0; i <= seg; i++) {
    const t = i / seg, a = t * turns * Math.PI * 2;
    const ends = 0.9 / turns;
    const yT = t < ends ? t * 0.35 : t > 1 - ends ? 1 - (1 - t) * 0.35 : 0.35 * ends + (t - ends) * (1 - 0.7 * ends) / (1 - 2 * ends);
    pts.push(new THREE.Vector3(Math.cos(a) * r, yT * height, Math.sin(a) * r));
  }
  return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), seg, wire, 10, false);
}

export function plateWithHole(w, d, t, hw, hd, r = 0.6) {
  const s = roundedRect(w, d, r);
  s.holes.push(roundedRect(hw, hd, Math.min(r, 0.4)));
  const g = new THREE.ExtrudeGeometry(s, { depth: t, bevelEnabled: true, bevelThickness: 0.15, bevelSize: 0.15, bevelSegments: 2, curveSegments: 6 });
  g.rotateX(-Math.PI / 2);
  g.translate(0, -t / 2, 0);
  return g;
}

export function extrude(points, depth, bevel = 0.12) {
  const s = new THREE.Shape(points.map(([x, y]) => new THREE.Vector2(x, y)));
  return new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 1, curveSegments: 8 });
}

export function roundedRect(w, h, r) {
  const s = new THREE.Shape(), x = -w / 2, y = -h / 2;
  s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r);
  s.lineTo(x + w, y + h - r); s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r);
  s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y);
  return s;
}
