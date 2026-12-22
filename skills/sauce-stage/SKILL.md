---
name: sauce-stage
description: Use when a hero or section should show a product, a machine or an object in 3D on a page - a scroll-driven camera, parts that come apart, a thing turned in the hand, a camera that flies to a part - or when a 3D scene looks flat, plastic or heavy, or has no fallback.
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

## Rules

- The object is real and specific, built from purposeful parts; never an abstract blob, a floating logo or a glossy sphere.
- No glow, bloom, depth-of-field blur, gradient void or plastic gloss. The look is the style's flat illustration, or under `look: 'lit'` the object's real finishes: metal is metal, a printed label is satin or matte, and only what is really glossy is `gloss`.
- No frame or "Fig n" card around the hero, and nothing covers the object.
- When the canvas spans the hero's full width, put an empty box marked `data-hero-subject` over the space the object fills, so the responsive audit's `hero-framing` check measures the object, not the canvas.
- Every number in a callout is true.
- Copy stays readable: chapters sit on the side the shot leaves free; on phones they sit at the bottom on a solid ground.
- The page works without WebGL and with reduced motion, and the hero's poster is a real render, never a generated image.

## Read

| File | When |
|---|---|
| `references/build.md` | modelling: parts lists, materials, explode axes, a client's own GLB |
| `references/shots.md` | the camera script and its chapters |
| `references/runtime.md` | what the stage does by itself: framing, the lit look, turning, spinning, cost, no WebGL |
| `references/verify.md` | what to check and how |
| [stage/README.md](stage/README.md) | every option of `stage.js`, `parts.js`, `look.js` and `stage.css` |
