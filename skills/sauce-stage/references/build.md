# Building the object

## Units and axes

Model in millimetres of the real object, y up, the object standing on y = 0 or just above it. Real units keep proportions honest and make callout numbers easy to check. The camera script's distances are in the same units.

## The parts list comes first

Write it before any geometry. A hero needs at least 15 named parts; the demo switch has about 40 meshes in 9 groups. Group them by what moves together:

| Group | Parts | Slot | Explode | Order | Callout |
|---|---|---|---|---|---|
| keycap | cap, dish | 1 | [0, 31, 0] | 0 | Keycap / PBT, 1.5 mm walls |
| stem | body, rail, tab, cross x2 | 2 | [0, 22, 0] | 1 | Stem / travel 4.0 mm |
| ... | | | | | |

- **Slot** is the material: `1` to `6` map to the style's `--mat-1` to `--mat-6`; `'accent'` is the style's accent. Give the part the reader should watch the accent or slot 1.
- **Explode** is the offset at full explode, along the axis the part really assembles on (a keycap lifts straight up; a side clip slides out sideways). Leave the frame (plate, base, chassis) at `[0, 0, 0]` so the eye has an anchor.
- **Order** staggers the motion: 0 moves first. Outer parts come off first and go back last.
- **Callout**: a title and one real number. Only groups with a label can be focused or tapped.
- **Hotspot**: put one on four to six groups at most.

Give every mesh in a group the same `group`, `explode` and `order` (the demo sets them in a loop), and put the label and hotspot on the group's main mesh.

## Primitives (`stage/parts.js`)

| Builder | Use |
|---|---|
| `box(w, h, d, r)` | housings, plates, caps, PCBs; `r` is the edge radius |
| `taper(geom, k)` | narrow the top of a shape (keycaps, frustums, housings) |
| `cyl(rTop, rBottom, h)` | pins, posts, screws, pads, shafts |
| `lathe([[r, y], ...])` | anything turned: knobs, bottles, nozzles, lenses |
| `tube(points, radius)` | cables, pipes, hoses |
| `coil(r, wire, turns, height)` | springs, with closed ends |
| `plateWithHole(w, d, t, hw, hd)` | a plate with one cut-out (for several, build the `Shape` with `holes`, as the demo's plate does) |
| `extrude(points, depth)` | any outline in 2D pushed into 3D: leaves, brackets, clips |
| `roundedRect(w, h, r)` | a `THREE.Shape` for extrusions and holes |

Anything Three.js can make works: `part()` only adds the metadata.

## Detail is the difference

A model that reads as a few slabs looks like a placeholder. Look at the turnaround sheet and add the parts that hold the parts: screws at plate corners (a cylinder and a slot), clips, pins through the board, solder pads, an LED and its window, chamfers, a seam line, a label plate. Every detail belongs to the mechanism; nothing is noise. Check it zoomed in: tap each hotspot and look at the close-up.

## Materials and colour

Never hard-code colours in the model. Slots resolve to `--stage-mat-n`, which `bridge.css` maps to the style's `--mat-n`; a page can override any `--stage-*` token. The outline is `--stage-outline` (default `--outline` or `--ink`), the contact shadow `--stage-halo`. Theme switches recolour everything live.

For a brand, set `--mat-1` to the brand colour and keep the others as real materials (aluminium, black oxide, brass, white plastic): one brand colour on an object of real materials reads as a product, six brand colours read as a toy.

## A model the client already has

When the client has a CAD export or a product model, use it instead of rebuilding it, and keep the stage's look. `build()` runs at once, so load the file first and hand the stage its meshes:

```js
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';

const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
const { scene: file } = await loader.loadAsync('model/valve.glb');
file.updateMatrixWorld(true);
const meshes = [];
file.traverse((m) => m.isMesh && meshes.push(m));

const SLOTS = { body: 1, brass: 2, seal: 3, label: 4 };
const PARTS = { stem: { explode: [0, 4, 0], order: 1, label: 'Stem, 316 stainless', hotspot: true } };
createStage({ host: stage, track, shots: SHOTS, build: ({ THREE, part }) => {
  const root = new THREE.Group();
  for (const m of meshes) {
    const geometry = m.geometry.clone().applyMatrix4(m.matrixWorld);
    root.add(part(m.name, geometry, SLOTS[m.material.name] ?? 1, PARTS[m.name] || {}));
  }
  return root;
} });
```

- **Rename before you build.** CAD exports name parts `Body_002`; the parts list needs `valve body`, `stem`, `seat`. Rename in the file or in `PARTS`, which also carries each part's explode axis, order and callout.
- **The colours come from the page.** The file's own materials are thrown away and only their names choose a slot; the slots read the style's tokens as for any built part.
- **Light enough to ship.** Compress with meshopt or Draco to 2 or 3MB, merge the screws and other tiny pieces nobody will tap, and reduce a scan's millions of triangles to tens of thousands; the outline and crease lines are drawn from the geometry, so a dense mesh doubles their cost too.
- **Check the normals.** Toon bands and crease lines read the normals: a part that shades in stripes or shows no creases needs them recomputed (`geometry.computeVertexNormals()`) or its hard edges split.

## Aimed at flat colour

The stage's toon look draws each band as a set colour, so the object can sit on the page as if printed. Keep it that way:

- **No tone mapping on the toon look.** It is off by default; adding ACES or a filmic curve shifts every token. The lit look keeps its tone mapping for real finishes.
- **The lightest band is the token.** Sample a pixel of the lit face in `stage.snapshot()` and compare it with the slot's hex; off by more than a step means a light or a ramp is wrong, not the token.
- **A long lens.** Field of view 20 to 35 degrees for products, with the camera further back, so the shapes stay true and the flat colours read as shapes, not as perspective.

## Poster frames

The poster is the first paint, the no-WebGL fallback and the share image. The page supports a poster mode: with `?poster=<progress>&theme=<light|dark>` it adds `poster-mode` to `<html>`, hides everything except the stage, makes the page background transparent and calls `stage.setProgress()`. The demo's `<style>` and `<script>` show the few lines it takes. Then:

```bash
python3 scripts/poster.py http://127.0.0.1:8770/path/page.html --out path/folder --at 0 --size 1600x1000
```

Use `stage.snapshot({ shot, width, height })` in the browser for a quick PNG data URL of any shot.

## Loading three.js

The demo pins `three@0.170.0` from jsDelivr through an import map. For production, install `three` with the project's package manager or copy the two files into the site, and keep the version pinned.
