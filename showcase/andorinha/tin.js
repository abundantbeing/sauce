import * as THREE from 'three';
import { lathe } from './stage/parts.js';

export const SWALLOW = 'M50 10Q55 12 55 19L55 27L58 31Q78 24 99 38Q80 40 61 47L58 58L73 95L55 68L50 66L45 68L27 95L42 58L39 47Q20 40 1 38Q22 24 42 31L45 27L45 19Q45 12 50 10Z';

export const TIN = { r: 43, label: [10, 86], body: 96, neck: 112, lid: [93.5, 115.2], height: 115.2, width: 90.2 };

const CREAM = '#FBF3E4';

function mixHex(a, b, t) {
  const p = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
  const x = p(a), y = p(b);
  return '#' + x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, '0')).join('');
}

function swallow(ctx, x, y, size, rot, fill) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.scale(size / 100, size / 100);
  ctx.translate(-50, -50);
  ctx.fillStyle = fill;
  ctx.fill(new Path2D(SWALLOW));
  ctx.restore();
}

function fitFont(ctx, text, weight, family, max, width) {
  let size = max;
  ctx.font = `${weight} ${size}px ${family}`;
  const w = ctx.measureText(text).width;
  if (w > width) size = Math.floor(max * width / w);
  ctx.font = `${weight} ${size}px ${family}`;
  return size;
}

const DISPLAY = '"Darker Grotesque", "Arial Narrow", sans-serif';
const TEXT = '"Schibsted Grotesk", system-ui, sans-serif';
const DATA = '"Sometype Mono", ui-monospace, monospace';

export function drawLabel(o) {
  const W = 2400, H = 680, c = document.createElement('canvas');
  c.width = W; c.height = H;
  const x = c.getContext('2d');
  const ink = o.paper.ink, tint = mixHex(o.tin, CREAM, 0.28), deep = mixHex(o.tin, '#000000', 0.18);
  x.fillStyle = o.tin; x.fillRect(0, 0, W, H);
  x.fillStyle = CREAM; x.fillRect(0, 22, W, 8); x.fillRect(0, H - 30, W, 8);
  x.fillStyle = deep; x.fillRect(0, 0, 36, H); x.fillRect(W - 36, 0, 36, H);

  swallow(x, 300, 230, 220, -0.5, tint);
  swallow(x, 560, 420, 150, -0.35, tint);
  swallow(x, 250, 520, 110, -0.7, tint);

  x.fillStyle = CREAM; x.fillRect(800, 66, 800, 548);
  swallow(x, 900, 138, 66, -0.25, o.tin);
  x.fillStyle = o.tin; x.textBaseline = 'alphabetic'; x.textAlign = 'left';
  x.font = `900 76px ${DISPLAY}`; x.fillText('andorinha', 948, 158);
  x.fillStyle = ink; x.textAlign = 'center';
  fitFont(x, o.pt, 900, DISPLAY, 214, 640);
  x.fillText(o.pt, 1200, 352);
  x.font = `600 36px ${TEXT}`; x.fillText(o.farmPt, 1200, 410);
  x.font = `500 26px ${DATA}`;
  x.fillText(`${o.region.toUpperCase()}   ${o.altitude} M   ${o.processPt.toUpperCase()}`, 1200, 458);
  x.font = `italic 400 30px ${TEXT}`; x.fillText(o.notesPt, 1200, 506);
  x.fillStyle = o.tin; x.fillRect(840, 540, 720, 4);
  x.fillStyle = ink; x.font = `500 26px ${DATA}`;
  x.textAlign = 'left'; x.fillText('250 g', 842, 586);
  const [yy, mm, dd] = o.roasted.split('-');
  x.textAlign = 'right'; x.fillText(`torrado ${dd}.${mm}.${yy.slice(2)}`, 1558, 586);

  x.fillStyle = CREAM; x.textAlign = 'left';
  x.font = `600 32px ${TEXT}`; x.fillText('Torrefação Andorinha', 1690, 170);
  x.font = `400 28px ${TEXT}`;
  x.fillText('Rua das Andorinhas 14', 1690, 214);
  x.fillText('Graça, Lisboa', 1690, 252);
  x.fillText('café em grão', 1690, 318);
  x.font = `500 24px ${DATA}`; x.fillText('TORRA', 1690, 420);
  for (let i = 0; i < 5; i++) {
    x.strokeStyle = CREAM; x.lineWidth = 4;
    x.strokeRect(1692 + i * 52, 440, 40, 40);
    if (i < o.level) { x.fillStyle = CREAM; x.fillRect(1692 + i * 52, 440, 40, 40); }
  }
  x.fillStyle = CREAM; x.font = `500 24px ${DATA}`;
  x.fillText('CLARA', 1690, 520); x.textAlign = 'right'; x.fillText('ESCURA', 1940, 520);
  return c;
}

export function drawLid(o) {
  const S = 1024, c = document.createElement('canvas');
  c.width = c.height = S;
  const x = c.getContext('2d');
  x.fillStyle = o.tin; x.fillRect(0, 0, S, S);
  x.strokeStyle = CREAM; x.lineWidth = 10;
  x.beginPath(); x.arc(S / 2, S / 2, 400, 0, Math.PI * 2); x.stroke();
  x.beginPath(); x.arc(S / 2, S / 2, 300, 0, Math.PI * 2); x.stroke();
  swallow(x, S / 2, S / 2, 330, 0, CREAM);
  const words = 'ANDORINHA     TORREFAÇÃO     GRAÇA     LISBOA     ';
  x.fillStyle = CREAM; x.font = `600 46px ${TEXT}`; x.textAlign = 'center'; x.textBaseline = 'middle';
  const chars = [...words], step = (Math.PI * 2) / chars.length;
  chars.forEach((ch, i) => {
    const a = -Math.PI / 2 + i * step;
    x.save(); x.translate(S / 2 + Math.cos(a) * 350, S / 2 + Math.sin(a) * 350); x.rotate(a + Math.PI / 2);
    x.fillText(ch, 0, 0); x.restore();
  });
  return c;
}

function texture(canvas, renderer) {
  const t = new THREE.CanvasTexture(canvas);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  return t;
}

export function buildTin(renderer) {
  const { r } = TIN;
  const root = new THREE.Group();
  const tin = new THREE.Group();
  root.add(tin);

  const steel = new THREE.MeshStandardMaterial({ color: 0xd8dce1, metalness: 1, roughness: 0.24, envMapIntensity: 1.1 });
  const print = new THREE.MeshPhysicalMaterial({ color: 0xc68102, metalness: 0.45, roughness: 0.34, clearcoat: 0.9, clearcoatRoughness: 0.16, envMapIntensity: 0.9 });
  const label = new THREE.MeshPhysicalMaterial({ color: 0xffffff, metalness: 0.18, roughness: 0.4, clearcoat: 0.85, clearcoatRoughness: 0.18, envMapIntensity: 0.8 });
  const lidTop = new THREE.MeshPhysicalMaterial({ color: 0xffffff, metalness: 0.3, roughness: 0.36, clearcoat: 0.9, clearcoatRoughness: 0.16, envMapIntensity: 0.9 });

  const mesh = (geom, mat, name) => {
    const m = new THREE.Mesh(geom, mat);
    m.name = name; m.castShadow = true; m.receiveShadow = true;
    tin.add(m);
    return m;
  };

  const bead = (y0, y1, yc, depth = 0.9) => {
    const pts = [];
    for (let i = 0; i <= 18; i++) {
      const y = y0 + (y1 - y0) * (i / 18);
      const k = Math.exp(-Math.pow((y - yc) / 1.3, 2));
      pts.push([r + depth * k, y]);
    }
    return pts;
  };

  mesh(new THREE.TorusGeometry(r - 0.2, 1.7, 18, 96).rotateX(Math.PI / 2).translate(0, 1.7, 0), steel, 'bottom rim');
  mesh(lathe([[r - 0.9, 1.2], [r, 2.6], ...bead(3, 10, 6.4)], 96), print, 'lower bead');
  const [l0, l1] = TIN.label;
  mesh(new THREE.CylinderGeometry(r, r, l1 - l0, 128, 1, true, Math.PI, Math.PI * 2).translate(0, (l0 + l1) / 2, 0), label, 'label');
  mesh(lathe([...bead(86, 95, 90.5), [r - 0.4, 95.6], [r - 1.3, 96.4]], 96), print, 'upper bead');
  mesh(lathe([[r - 1.3, 96.4], [r - 1.3, 112], [r - 3, 112.6], [r - 6, 112.6]], 96), steel, 'neck');

  const lr = r + 0.7;
  mesh(new THREE.TorusGeometry(lr, 1.35, 18, 96).rotateX(Math.PI / 2).translate(0, TIN.lid[0], 0), steel, 'lid curl');
  mesh(lathe([[lr + 0.6, TIN.lid[0] + 0.4], [lr + 0.35, 96], [lr + 0.3, 113.2], [lr - 0.4, 114.5], [lr - 1.8, 115.1], [lr - 3.4, 115.2]], 96), print, 'lid skirt');
  mesh(lathe([[lr - 3.4, 115.2], [lr - 4.2, 114.6], [lr - 4.6, 114.4]], 96), steel, 'lid step');
  mesh(new THREE.CircleGeometry(lr - 4.6, 96).rotateX(-Math.PI / 2).translate(0, 114.4, 0), lidTop, 'lid top');

  const cache = new Map();
  function setOrigin(o) {
    if (!cache.has(o.key)) cache.set(o.key, { label: texture(drawLabel(o), renderer), lid: texture(drawLid(o), renderer) });
    const t = cache.get(o.key);
    label.map = t.label; label.needsUpdate = true;
    lidTop.map = t.lid; lidTop.needsUpdate = true;
    print.color.set(o.tin);
  }
  return { root, tin, setOrigin, materials: { steel, print, label, lidTop } };
}
