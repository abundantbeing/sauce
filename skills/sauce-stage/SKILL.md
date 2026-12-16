---
name: sauce-stage
description: Use when a hero or section should show a product, device, machine or mechanism as a real 3D object - cinematic camera moves on scroll, multiple angles, zooming in close, an exploded view, drag to look around, tap a part to inspect it - in a site's own colours rather than generic 3D. Also use when an isometric figure feels too static or locked to one angle, or a "3D hero" request risks becoming a floating glossy blob.
---

# Sauce stage

A 3D hero kit built on Three.js. The object is built from many small, real, named parts and rendered as a coloured technical illustration: flat tone bands, a crisp outline and crease lines, in the page's own palette (any Sauce style's `--mat-*` tokens), following the page's theme. The scroll is a camera script; the visitor can drag to look from any angle and tap a part to fly in close. It is the engine of the `exploded-view` style and works inside any style.

Working demo: `examples/keyswitch/` (three keys of a keyboard; the middle switch comes apart). Serve the repository root and open `/skills/sauce-stage/examples/keyswitch/index.html`.

## Quick start

```html
<link rel="stylesheet" href="tokens.css"> <!-- a Sauce style -->
<link rel="stylesheet" href="bridge.css">
<link rel="stylesheet" href="stage/stage.css">
<script type="importmap">{ "imports": {
  "three": "https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js",
  "three/addons/": "https://cdn.jsdelivr.net/npm/three@0.170.0/examples/jsm/" } }</script>

<section class="track" id="track" style="position:relative;height:640vh">
  <div class="stage" id="stage">
    <img class="stage-poster art-light" src="poster-light.webp" width="1600" height="1000" alt="...">
    <img class="stage-poster art-dark" src="poster-dark.webp" width="1600" height="1000" alt="">
  </div>
  <!-- chapters: absolutely positioned panels at top: calc(var(--at) * (100% - 100svh)) -->
</section>

<script type="module">
  import { createStage } from './stage/stage.js';
  import { build, SHOTS } from './model.js';
  createStage({ host: stage, track, build, shots: SHOTS });
</script>
```

A model is a function that returns a `THREE.Group` made with `kit.part(name, geometry, slot, opts)`; `opts` gives the rest position, the explode offset, the explode order, the callout label and whether it gets a hotspot. A shot is `{ at, az, el, dist, target, fov, explode, side, callouts, phone }`.

## The run

1. **Find the object.** The thing whose working is the explanation (a switch for a keyboard, a valve for a water company, a printhead for a print shop). Say in one sentence what comes apart and what that shows.
2. **Design it with image generation first.** `kind: turnaround` and `kind: exploded` jobs in the page's style give proportions, a parts list and materials before modelling (`sauce-imagegen`).
3. **Write the parts list.** At least 15 named parts for a hero, grouped into assemblies, each with a material slot, an explode axis and order, and the callout text with a real number. `references/build.md`.
4. **Model it** from primitives in `stage/parts.js` (rounded boxes, tapers, cylinders, lathes, tubes, coils, plates with holes, extrusions), in millimetres of the real thing. Detail is what makes it read as real: screws, clips, pins, pads, windows, chamfers.
5. **Write the camera script**: five or six shots across the track; an establishing shot, an orbit, a close-up of the mechanism with callouts, the full explode, a detail, and back together for the call to action. `references/shots.md`.
6. **Write the chapters** that ride over the stage, one per shot that has something to say, on the side the shot leaves free (`side`).
7. **Capture the posters** (`scripts/poster.py`) for first paint, no WebGL and previews.
8. **Verify** at 1440 and 390, in each theme the site ships, every shot, reduced motion, no WebGL, and a tap on every hotspot. `references/verify.md`.

## What the runtime does

| Feature | How |
|---|---|
| Camera script | Scroll progress through the track picks two shots; the camera orbits between them (azimuth, elevation, log-distance, target, field of view) with a smootherstep, then follows with damping. |
| Framing | A shot's `side` puts the object right, left or centre of the screen (copy goes in the free side); phones put it in the upper part; narrower screens pull the camera back automatically, and a shot's `phone` framing replaces that for objects wider than they are tall. Callouts on the same side stack so they never overlap. |
| Explode | Each part moves along its own offset on a critically damped spring; `order` staggers them, outermost first; a part that seats flashes its outline in the accent. |
| Drag to look | Drag orbits the camera; on release it eases back to the scripted shot. On touch, horizontal drags look and vertical drags scroll the page. |
| Fly to a part | Tap a part, or its hotspot button, to fly in; the part lifts out of the assembly and its callout shows. Escape, scroll or "Back to the overview" returns. |
| Look | Toon shading in three tones, an inverted-hull outline with a constant pixel width, crease lines on hard edges, a soft contact shadow. All colours read from CSS and update on theme change. |
| Lit look | `look: 'lit'` for a product whose surface is the point (a printed tin, a steel kettle, a ceramic cup): physical materials under a studio light (a soft room for reflections, a faintly warm key from the front left and a cool rim from behind that separates the edge in shadow from the ground), each part's `finish` one of `metal`, `brushed`, `gloss`, `satin` or `matte`, no outline unless `outline` is set. Colours still come from CSS and stay true to their tokens: the light is tone-mapped neutrally, so a brand yellow is still that yellow in the lit face. `tone: 'film'` gives the filmic curve, which washes bright colours paler, for a scene that wants that look. |
| Turns on its own | `turn: 18` (degrees a second) turns the object slowly once nobody has touched it for `turnAfter` ms (default 2500), and stops the moment a hand or a focus takes over, as hero 1c asks. |
| Spin in the hand | `spin: true`: a drag turns the object itself, not the camera, with a slight tilt; let go and it keeps spinning and slows like a real thing on a turntable. Use it for a product the visitor holds; keep the camera look-around for a machine they explore. |
| Cost | Renders only while something moves; pauses off screen; caps the pixel ratio at 1.75 (1.5 on phones). |
| Reduced motion | No flights or sway: scroll cuts between shots, parts jump to their positions, the camera holds still. |
| No WebGL | The poster images inside the host stay visible. A poster shows one state of the object, so anything that changes the object (a picked variant, a hero that cycles on its own) waits for the stage, and the poster hides for any other state rather than show the wrong one. |

## Rules

- The object is real and specific, built from purposeful parts; never an abstract blob, a floating logo or a glossy sphere.
- No glow, bloom, depth-of-field blur, gradient void or plastic gloss. The look is the style's flat illustration, or under `look: 'lit'` the object's real finishes: metal is metal, a printed label is satin or matte, and only what is really glossy is `gloss`.
- No frame or "Fig n" card around the hero, and nothing covers the object.
- When the canvas spans the hero's full width, put an empty box marked `data-hero-subject` over the space the object fills, so the responsive audit's `hero-framing` check measures the object, not the canvas.
- Every number in a callout is true.
- Copy stays readable: chapters sit on the side the shot leaves free; on phones they sit at the bottom on a solid ground.
- The page works without WebGL and with reduced motion, and the hero's poster is a real render, never a generated image.

## Files

| File | What it is |
|---|---|
| `stage/stage.js` | The runtime: `createStage(opts)` returns `{ fly, leave, setProgress, snapshot, dispose, groups, camera, scene }` |
| `stage/parts.js` | Part builders and `part()` |
| `stage/look.js` | Palette from CSS, toon ramp, hull outline, crease lines, contact shadow |
| `stage/stage.css` | Canvas, poster, hotspots, callouts, back button (role tokens only) |
| [stage/README.md](stage/README.md) | Every option of the four files above |
| `scripts/poster.py` | Captures `poster-light.webp` and `poster-dark.webp` with headless Chrome |
| `examples/keyswitch/` | The demo page, model and camera script (its `README.md` walks through them) |
| `references/build.md` | Modelling: parts lists, units, materials, explode axes, detail, a client's own GLB, keeping the colour flat, poster mode |
| `references/shots.md` | Writing the camera script and the chapters |
| `references/verify.md` | What to check and how |
