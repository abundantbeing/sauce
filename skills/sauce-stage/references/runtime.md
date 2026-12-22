# What the runtime does

| Feature | How |
|---|---|
| Camera script | Scroll progress through the track picks two shots; the camera orbits between them (azimuth, elevation, log-distance, target, field of view) with a smootherstep, then follows with damping. |
| Framing | A shot's `side` puts the object right, left or centre of the screen (copy goes in the free side); phones put it in the upper part; narrower screens pull the camera back automatically, and a shot's `phone` framing replaces that for objects wider than they are tall. Callouts on the same side stack so they never overlap. |
| Explode | Each part moves along its own offset on a critically damped spring; `order` staggers them, outermost first; a part that seats flashes its outline in the accent. |
| Drag to look | Drag orbits the camera; on release it eases back to the scripted shot. On touch, horizontal drags look and vertical drags scroll the page. |
| Fly to a part | Tap a part, or its hotspot button, to fly in; the part lifts out of the assembly and its callout shows. Escape, scroll or "Back to the overview" returns. |
| Look | Toon shading in three tones, an inverted-hull outline with a constant pixel width, crease lines on hard edges, a soft contact shadow. All colours read from CSS and update on theme change. |
| Lit look | `look: 'lit'` for a product whose surface is the point (a printed tin, a steel kettle, a ceramic cup): physical materials under a studio light (a soft room for reflections, a faintly warm key from the front left and a cool rim from behind that separates the edge in shadow from the ground), each part's `finish` one of `metal`, `brushed`, `gloss`, `satin` or `matte`, no outline unless `outline` is set. Colours still come from CSS and stay true to their tokens: the light is tone-mapped neutrally, so a brand yellow is still that yellow in the lit face. `tone: 'film'` gives the filmic curve, which washes bright colours paler, for a scene that wants that look. |
| Turns on its own | `turn: 18` (degrees a second) turns the object slowly once nobody has touched it for `turnAfter` ms (default 2500), and stops the moment a hand or a focus takes over, as `sauce/references/hero-craft.md` asks. |
| Spin in the hand | `spin: true`: a drag turns the object itself, not the camera, with a slight tilt; let go and it keeps spinning and slows like a real thing on a turntable. Use it for a product the visitor holds; keep the camera look-around for a machine they explore. |
| Cost | Renders only while something moves; pauses off screen; caps the pixel ratio at 1.75 (1.5 on phones). |
| Reduced motion | No flights or sway: scroll cuts between shots, parts jump to their positions, the camera holds still. |
| No WebGL | The poster images inside the host stay visible. A poster shows one state of the object, so anything that changes the object (a picked variant, a hero that cycles on its own) waits for the stage, and the poster hides for any other state rather than show the wrong one. |

## Files

| File | What it is |
|---|---|
| `stage/stage.js` | The runtime: `createStage(opts)` returns `{ fly, leave, setProgress, snapshot, dispose, groups, camera, scene }` |
| `stage/parts.js` | Part builders and `part()` |
| `stage/look.js` | Palette from CSS, toon ramp, hull outline, crease lines, contact shadow |
| `stage/stage.css` | Canvas, poster, hotspots, callouts, back button (role tokens only) |
| [stage/README.md](../stage/README.md) | Every option of the four files above |
| `scripts/poster.py` | Captures `poster-light.webp` and `poster-dark.webp` with headless Chrome |
| `examples/keyswitch/` | The demo page, model and camera script (its `README.md` walks through them) |
| `build.md` | Modelling: parts lists, units, materials, explode axes, detail, a client's own GLB, keeping the colour flat, poster mode |
| `shots.md` | Writing the camera script and the chapters |
| `verify.md` | What to check and how |
