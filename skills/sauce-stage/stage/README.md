# The stage kit

A cinematic 3D hero for a real object built from parts, on three.js.

## stage.js

```js
import { createStage } from './stage/stage.js';
const stage = createStage({ host, track, build, shots });
```

```
host   the element the canvas fills (make it position: sticky; top: 0; height: 100svh)
track  the tall element whose scroll range plays the shots (defaults to host's parent)
build  (kit) => THREE.Object3D made with kit.part(...), in millimetres, y up
shots  [{ at, az, el, dist, target, fov, explode, callouts, phone }], at = 0..1 through the track
       az, el in degrees around target; dist in mm; explode 0..1; callouts: part groups to label
       phone: { az, el, dist, target, callouts } replaces those values under 600px wide, framed as written
```

Scroll plays the shots (eased, orbiting around the target), drag looks around and eases back, tapping a part flies in to it, parts explode along their own axes on staggered springs, colours come from the page's CSS and follow the theme, rendering stops when nothing moves or the stage is off screen, and reduced motion cuts between shots instead of flying.

It returns `{ scene, camera, renderer, root, groups, fly, leave, focused, framing, setProgress, snapshot, dispose }`:

```
framing()                               where the whole object sits on screen now, as fractions of the width and height
setProgress(p)                          play the shots to p (0..1) without the scroll
snapshot({ shot, width, height })       render one frame at a shot (index or object) as a PNG data URL with transparency
```

## parts.js

Part builders. Units are millimetres of the real object; y is up. Every visible piece is made with `part()`, which records its name, its material slot (1 to 6, from the style's `--mat-*` tokens), how it moves in the exploded view and what its callout says.

### `part(name, geometry, slot, opts)`

Returns a `THREE.Mesh`.

```
slot      1..6, the material from --mat-1..--mat-6 (or 'accent')
explode   [x, y, z] offset at full explode, in mm, along the axis it assembles on
order     0 moves first when exploding (outermost part), higher numbers later
label     { title, spec } shown in a callout when this part is in focus
hotspot   true: a focusable button sits on this part; tapping it flies the camera in
at        [x, y, z] position at rest
finish    under look: 'lit', the surface: metal, brushed, gloss, satin or matte
```

### The geometry

```
box(w, h, d, r)                       a box with rounded edges; r is the edge radius in mm
taper(geom, k, pivot)                 scales the top of a geometry (y above pivot) by k, like a keycap or a frustum
cyl(rTop, rBottom, h)                 a cylinder or a cone
lathe(profile)                        a turned part from a profile of [radius, y] points, bottom to top
tube(points, radius)                  a pipe or cable along points [[x, y, z], ...]
coil(r, wire, turns, height)          a coil spring with flat ground ends, like a real spring
plateWithHole(w, d, t, hw, hd, r)     a flat plate with a rectangular hole, lying in the XZ plane
extrude(points, depth, bevel)         any outline drawn as a 2D shape and extruded along z (then place it with rot and at)
roundedRect(w, h, r)                  a rounded rectangle as a THREE.Shape (plateWithHole cuts one from another)
```

## look.js

The look: coloured technical illustration. Flat tone bands (toon shading with three steps), a silhouette outline (an inverted hull, a constant width in pixels) and crease lines on hard edges. Colours come from the page's CSS (a Sauce style's `--stage-*` and `--mat-*` tokens), so the object recolours with the theme.

```
readPalette(el)          the palette from CSS custom properties on el, resolved through var()
toonRamp(steps)          three flat tones by how a face meets the key light: shade, side, lit
lights(scene)            a key light from the upper left front, plus ambient; 1.0 on a lit face
litMaterial(color, f)    the 'lit' look: a real surface, one of FINISHES (metal, brushed, gloss, satin, matte)
hullMaterial(color)      the outline shell: back faces pushed out along smooth normals, a fixed number of pixels wide
hullGeometry(geom)       a smooth-normal copy of a geometry for the hull, so hard corners do not open gaps
edgeGeometry(geom)       the crease lines on hard edges
halo(radius, color)      a soft contact shadow under the object, drawn in --stage-halo
```

## stage.css

The canvas, the poster fallback, the hotspots, the callouts and the back control, built only from Sauce role tokens (`--bg`, `--ink`, `--accent`, `--f-data` ...).
