export function buildKeyboard(k) {
  const { THREE, part, box, taper, cyl, coil, plateWithHole, extrude, roundedRect } = k;
  const root = new THREE.Group();
  const KEY_PITCH = 19.05;
  const STEM = { title: 'Stem', spec: 'travel 4.0 mm' };

  const plateShape = roundedRect(KEY_PITCH * 3 + 6, KEY_PITCH + 6, 1);
  for (const x of [-KEY_PITCH, 0, KEY_PITCH]) {
    const h = new THREE.Path();
    const w = 14, r = 0.3, x0 = x - w / 2, y0 = -w / 2;
    h.moveTo(x0 + r, y0); h.lineTo(x0 + w - r, y0); h.quadraticCurveTo(x0 + w, y0, x0 + w, y0 + r);
    h.lineTo(x0 + w, y0 + w - r); h.quadraticCurveTo(x0 + w, y0 + w, x0 + w - r, y0 + w);
    h.lineTo(x0 + r, y0 + w); h.quadraticCurveTo(x0, y0 + w, x0, y0 + w - r);
    h.lineTo(x0, y0 + r); h.quadraticCurveTo(x0, y0, x0 + r, y0);
    plateShape.holes.push(h);
  }
  const plateGeo = new THREE.ExtrudeGeometry(plateShape, { depth: 1.5, bevelEnabled: true, bevelThickness: .15, bevelSize: .15, bevelSegments: 2, curveSegments: 6 });
  plateGeo.rotateX(-Math.PI / 2);
  root.add(part('plate', plateGeo, 3, { at: [0, -1.15, 0], group: 'plate', label: { title: 'Plate', spec: 'aluminium, 1.5 mm' } }));

  for (const [x, z] of [[-KEY_PITCH * 1.5 - 1, -KEY_PITCH / 2 - 1], [KEY_PITCH * 1.5 + 1, -KEY_PITCH / 2 - 1], [-KEY_PITCH * 1.5 - 1, KEY_PITCH / 2 + 1], [KEY_PITCH * 1.5 + 1, KEY_PITCH / 2 + 1]]) {
    root.add(part('plate-screw', cyl(1.1, 1.1, .6, 24), 4, { at: [x, .55, z], group: 'plate' }));
    root.add(part('plate-screw-slot', box(1.6, .2, .35, .05, 1), 3, { at: [x, .9, z], rot: [0, 45, 0], group: 'plate' }));
  }

  const pcb = [];
  pcb.push(part('pcb', box(KEY_PITCH * 3 + 8, 1.6, KEY_PITCH + 8, .5), 1, { at: [0, -5.8, 0], group: 'pcb', explode: [0, -17, 0], order: 5,
    label: { title: 'Circuit board', spec: 'hot-swap sockets, per-key LED' }, hotspot: true }));
  for (const x of [-KEY_PITCH, 0, KEY_PITCH]) {
    pcb.push(part('socket', box(10.5, 1.8, 5.2, .4), 4, { at: [x - .6, -7.5, 3.6], group: 'pcb', explode: [0, -17, 0], order: 5 }));
    pcb.push(part('pad', cyl(1.25, 1.25, .12, 24), 5, { at: [x - 3.81, -4.94, 2.54], group: 'pcb', explode: [0, -17, 0], order: 5 }));
    pcb.push(part('pad', cyl(1.25, 1.25, .12, 24), 5, { at: [x + 2.54, -4.94, 5.08], group: 'pcb', explode: [0, -17, 0], order: 5 }));
    pcb.push(part('led', box(3.2, 1.1, 1.6, .2), 6, { at: [x, -4.45, -4.8], group: 'pcb', explode: [0, -17, 0], order: 5 }));
  }
  pcb.forEach(p => root.add(p));

  for (const [x, cap] of [[-KEY_PITCH, 6], [KEY_PITCH, 4]]) {
    root.add(part('n-bottom', box(14, 5, 14, .6), 4, { at: [x, -2.5, 0], group: 'neighbours' }));
    root.add(part('n-top', taper(box(15, 5.2, 15, .8), .88), 3, { at: [x, 2.6, 0], group: 'neighbours' }));
    root.add(part('n-cap', taper(box(18, 7.6, 18, 1.4, 4), .74), cap, { at: [x, 9.6, 0], group: 'neighbours' }));
  }

  const bottom = [
    part('housing-bottom', box(14, 5, 14, .6), 4, { at: [0, -2.5, 0] }),
    part('post', cyl(2, 2, 3.2, 32), 4, { at: [0, -6.3, 0] }),
    part('pin', cyl(.75, .75, 3.4, 16), 5, { at: [-3.81, -6.4, 2.54] }),
    part('pin', cyl(.75, .75, 3.4, 16), 5, { at: [2.54, -6.4, 5.08] }),
    part('clip', box(2, 2.2, .8, .2), 4, { at: [0, -1.2, 7.3] }),
    part('clip', box(2, 2.2, .8, .2), 4, { at: [0, -1.2, -7.3] }),
  ];
  bottom.forEach(m => { Object.assign(m.userData.part, { group: 'housing-bottom', explode: [0, -8, 0], order: 4 }); root.add(m); });
  bottom[0].userData.part.label = { title: 'Bottom housing', spec: 'nylon, clips into the plate' };

  const leafA = extrude([[0, 0], [1.2, 0], [1.2, 5.2], [2.6, 6.4], [2.6, 7.2], [0, 7.2]], .25, .04);
  const leafB = extrude([[0, 0], [1.1, 0], [1.1, 4.4], [.4, 5.6], [0, 5.6]], .25, .04);
  const leaves = [
    part('leaf', leafA, 5, { at: [-5.6, -4.6, -1.4], rot: [0, 90, 0] }),
    part('leaf', leafB, 5, { at: [-5.6, -4.6, 2.2], rot: [0, 90, 0] }),
  ];
  leaves.forEach(m => { Object.assign(m.userData.part, { group: 'leaves', explode: [-11, 6, 0], order: 3 }); root.add(m); });
  leaves[0].userData.part.label = { title: 'Contact leaves', spec: 'close at 2.0 mm' };
  leaves[0].userData.part.hotspot = true;

  const spring = part('spring', coil(2.4, .3, 9, 7.2), 5, { at: [0, -4.4, 0], group: 'spring', explode: [0, 9, 0], order: 3,
    label: { title: 'Spring', spec: '45 gf at actuation' }, hotspot: true });
  root.add(spring);

  const stem = [
    part('stem-body', box(6.2, 5.6, 6.2, .5), 2, { at: [0, 3.2, 0] }),
    part('stem-rail', box(1.2, 4.6, 9.6, .25), 2, { at: [0, 2.6, 0] }),
    part('stem-tab', box(1.4, 2.4, 1.4, .2), 2, { at: [-3.6, 1.6, 0] }),
    part('stem-cross', box(4.1, 4, 1.3, .15), 2, { at: [0, 7.6, 0] }),
    part('stem-cross', box(1.3, 4, 4.1, .15), 2, { at: [0, 7.6, 0] }),
  ];
  stem.forEach(m => { Object.assign(m.userData.part, { group: 'stem', explode: [0, 22, 0], order: 1 }); root.add(m); });
  stem[0].userData.part.label = STEM;
  stem[0].userData.part.hotspot = true;

  const top = [
    part('housing-top', taper(box(15, 5.2, 15, .8), .88), 3, { at: [0, 2.6, 0] }),
    part('window', box(4.2, .6, 2.2, .2), 6, { at: [0, 5.25, -4.6] }),
  ];
  top.forEach(m => { Object.assign(m.userData.part, { group: 'housing-top', explode: [0, 15, 0], order: 2 }); root.add(m); });
  top[0].userData.part.label = { title: 'Top housing', spec: 'polycarbonate, LED window' };

  const cap = [
    part('keycap', taper(box(18, 7.6, 18, 1.4, 4), .74), 1, { at: [0, 9.6, 0] }),
    part('keycap-dish', taper(box(11.6, .5, 11.6, .4, 2), .96), 1, { at: [0, 13.55, 0] }),
  ];
  cap.forEach(m => { Object.assign(m.userData.part, { group: 'keycap', explode: [0, 31, 0], order: 0 }); root.add(m); });
  cap[0].userData.part.label = { title: 'Keycap', spec: 'PBT, 1.5 mm walls' };
  cap[0].userData.part.hotspot = true;

  return root;
}

export const SHOTS = [
  { at: 0.00, az: 34, el: 26, dist: 150, target: [0, 1, 0], fov: 26, explode: 0, side: 'right' },
  { at: 0.20, az: -40, el: 14, dist: 128, target: [0, 3, 0], fov: 26, explode: 0.15, side: 'right' },
  { at: 0.42, az: -92, el: 22, dist: 104, target: [0, 13, 0], fov: 24, explode: 0.62, side: 'left', callouts: ['stem', 'leaves'] },
  { at: 0.64, az: -146, el: 12, dist: 238, target: [0, 12, 0], fov: 26, explode: 1, side: 'right', callouts: ['keycap', 'spring', 'housing-top'] },
  { at: 0.82, az: -206, el: 40, dist: 132, target: [0, -12, 0], fov: 26, explode: 0.8, side: 'left', callouts: ['pcb', 'housing-bottom'] },
  { at: 1.00, az: -326, el: 24, dist: 146, target: [0, 1, 0], fov: 26, explode: 0, side: 'right' },
];
