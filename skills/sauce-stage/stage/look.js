import * as THREE from 'three';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';

const probe = (() => {
  let c;
  return value => {
    c = c || Object.assign(document.createElement('canvas'), { width: 1, height: 1 }).getContext('2d', { willReadFrequently: true });
    c.clearRect(0, 0, 1, 1);
    c.fillStyle = '#000';
    c.fillStyle = value;
    c.fillRect(0, 0, 1, 1);
    const [r, g, b] = c.getImageData(0, 0, 1, 1).data;
    return new THREE.Color().setRGB(r / 255, g / 255, b / 255, THREE.SRGBColorSpace);
  };
})();

export function readPalette(el = document.documentElement) {
  const cs = getComputedStyle(el);
  const v = (name, fallback) => cs.getPropertyValue(name).trim() || fallback;
  const ink = v('--ink', '#121513');
  return {
    outline: probe(v('--stage-outline', v('--outline', ink))),
    accent: probe(v('--stage-accent', v('--accent', '#2346E0'))),
    halo: probe(v('--stage-halo', ink)),
    mats: [1, 2, 3, 4, 5, 6].map(n => probe(v(`--stage-mat-${n}`, v(`--mat-${n}`, '#C8CCD0')))),
  };
}

export function toonRamp(steps = [0.42, 0.72, 1]) {
  const data = new Uint8Array(steps.length * 4);
  steps.forEach((s, i) => data.set([s * 255, s * 255, s * 255, 255].map(Math.round), i * 4));
  const t = new THREE.DataTexture(data, steps.length, 1, THREE.RGBAFormat);
  t.minFilter = t.magFilter = THREE.NearestFilter;
  t.needsUpdate = true;
  return t;
}

export function lights(scene, lit = false) {
  const amb = new THREE.AmbientLight(0xffffff, 0.38 * Math.PI);
  const key = new THREE.DirectionalLight(lit ? 0xfff6ea : 0xffffff, 0.62 * Math.PI);
  key.position.set(-0.55, 1, 0.7);
  scene.add(amb, key);
  if (!lit) return { amb, key };
  const rim = new THREE.DirectionalLight(0xc6dcff, 0.5 * Math.PI);
  rim.position.set(0.9, 0.45, -1);
  scene.add(rim);
  return { amb, key, rim };
}

export function bodyMaterial(color, ramp) {
  return new THREE.MeshToonMaterial({
    color, gradientMap: ramp,
    polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1,
  });
}

export const FINISHES = {
  metal: { metalness: 1, roughness: 0.3 },
  brushed: { metalness: 1, roughness: 0.55 },
  gloss: { metalness: 0, roughness: 0.16 },
  satin: { metalness: 0, roughness: 0.5 },
  matte: { metalness: 0, roughness: 0.9 },
};

export function litMaterial(color, finish = 'satin') {
  return new THREE.MeshStandardMaterial({ color, ...(FINISHES[finish] || FINISHES.satin), polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 });
}

export function studio(renderer) {
  const room = new THREE.Scene();
  room.background = new THREE.Color(0x5c5c5c);
  const panel = (w, h, at, look, power) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(power, power, power), side: THREE.DoubleSide }));
    m.position.set(...at);
    m.lookAt(...look);
    room.add(m);
  };
  panel(6, 3, [-4, 3, 3], [0, 0, 0], 3.2);
  panel(2, 6, [5, 1, 1], [0, 0, 0], 1.6);
  panel(8, 8, [0, 6, 0], [0, 0, 0], 1.1);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), new THREE.MeshBasicMaterial({ color: 0x151515 }));
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = -2;
  room.add(floor);
  const pmrem = new THREE.PMREMGenerator(renderer);
  const env = pmrem.fromScene(room, 0.04).texture;
  pmrem.dispose();
  return env;
}

export function hullMaterial(color) {
  return new THREE.ShaderMaterial({
    uniforms: { color: { value: color.clone() }, px: { value: 1.6 }, focal: { value: 1000 } },
    vertexShader: `
      uniform float px; uniform float focal;
      void main() {
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        vec3 n = normalize(normalMatrix * normal);
        mv.xyz += n * (px / focal) * -mv.z;   // constant width on screen at any distance
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: `
      uniform vec3 color;
      void main() {
        gl_FragColor = vec4(color, 1.0);
        #include <colorspace_fragment>
      }`,
    side: THREE.BackSide,
  });
}

export function edgeMaterial(color) {
  return new THREE.LineBasicMaterial({ color: color.clone() });
}

const hullCache = new WeakMap();
export function hullGeometry(geom) {
  if (hullCache.has(geom)) return hullCache.get(geom);
  const g = geom.index ? geom.clone() : geom.clone();
  for (const k of Object.keys(g.attributes)) if (k !== 'position') g.deleteAttribute(k);
  const merged = mergeVertices(g, 1e-4);
  merged.computeVertexNormals();
  hullCache.set(geom, merged);
  return merged;
}

const edgeCache = new WeakMap();
export function edgeGeometry(geom, angle = 32) {
  if (edgeCache.has(geom)) return edgeCache.get(geom);
  const e = new THREE.EdgesGeometry(geom, angle);
  edgeCache.set(geom, e);
  return e;
}

export function halo(radius, color, opacity = 0.16) {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const x = c.getContext('2d');
  const g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(0.55, 'rgba(255,255,255,.45)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = g; x.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(c);
  const m = new THREE.MeshBasicMaterial({ map: tex, color, transparent: true, opacity, depthWrite: false });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(radius * 2, radius * 2), m);
  mesh.rotation.x = -Math.PI / 2;
  mesh.renderOrder = -1;
  return mesh;
}
