# exploded-view

**The product is a machine you can take apart.** The hero is a real 3D object, built from many small precise parts, rendered as a coloured technical illustration: flat tone bands and crisp outlines, the look of a great service manual. The scroll is a camera script: an establishing shot, an orbit, a push in close to the mechanism, the parts coming apart along their axes, and back together at the call to action. The visitor can drag to look from any angle and tap a part to fly in.

Built with `sauce-stage` (the 3D kit). For static figures inside articles, the `anatomy` skill's isometric SVG figures can wear this style's tokens through `bridge.css`.

![sample](sample.webp)

## Fits

Hardware and devices, developer tools and infrastructure explained by their mechanism, AI products with a real pipeline, robotics, engineering firms, product launches, technical explainers, science communication.

Does not fit: services with no object, editorial content, anything where a 3D hero would be a gimmick.

## What it replaces

The tech template: a dark gradient void with glowing blobs, a floating product with neon rim light and plastic shading, a blurred background, "Built for the future". Here the object is drawn like an engineering illustration with real parts, the colours are real materials, and the motion explains how it works.

## Palette

| Role | Light (drafting film) | Dark (shop at night) | Use |
|---|---|---|---|
| `--bg` | #ECEEEA | #0F1211 | the ground the object sits on |
| `--bg-2`, `--bg-3` | #E1E4DF, #D2D6D0 | #161A18, #1F2422 | tone steps |
| `--ink` | #121513 | #E8ECE9 | text, callout lines |
| `--accent` | #2346E0 | #6B86FF | layout-dye blue: the part that matters, the action |
| `--signal-2` | #FF6A2A | #FF7A3D | safety orange: a second signal, used rarely |
| `--mat-1..6` | dye blue, safety orange, aluminium, black oxide, brass, white delrin | night twins | the 3D materials |
| `--outline` | #121513 | #050606 | the 3D outline colour |

Machinists coat metal in blue layout dye so scribed lines show; the accent is that dye. Every part takes one material from `--mat-*`; the page reads them at runtime so the object recolours with the theme.

## Type

- **Display and text:** Host Grotesk. Headlines tight and moderate; the object is the big thing, not the type.
- **Data:** Martian Mono, small, for real measurements on callouts (travel 4.0 mm, actuation 45 gf) and specs.

## Layout

- **Hero stage:** the canvas fills the viewport and stays pinned while its scroll range plays (about three screens). The headline and one line of copy sit in the lower left corner; the action in the lower right. Nothing covers the object.
- **Chapters:** after the hero, each section is one camera shot of one subassembly with a short text panel on the opposite side: what this part does, its real numbers. The stage stays pinned through the chapters on desktop; on phones each chapter shows a still render (the real renderer at that shot) above its text.
- **Callouts:** short leader lines from a part to a label with a measurement, only in the shot about that part, at most three at a time.
- **Specs:** a plain table after the stage releases.
- The footer: the object reassembled small, and contact.

## Components

- Buttons: square, accent fill with white text, or a 2px ink outline.
- Hotspots on the object: small accent rings attached to parts in screen space; focusable buttons for keyboard users with the part's name as the label.

## Motion language

Cinematic but mechanical: camera moves are smooth and long, parts move on springs and seat with a tiny overshoot.

| Move | What it does |
|---|---|
| Camera script | Scroll maps to a path through shots (position, target, field of view), eased between them. |
| Explode | Parts move out along their own assembly axes with staggered springs, outermost first; reassemble in reverse. |
| Seat | A part that clicks home gets a short accent flash on its outline. |
| Drag to look | Dragging orbits the camera with damping; letting go eases it back to the scripted shot. |
| Fly to part | Tapping a part flies the camera to its close-up and shows its callout; Escape or the back control returns. |
| Idle drift | When nobody touches it, the object turns very slowly. |

Reduced motion: no scroll camera and no drift; the stage shows a fixed hero shot, and the chapters show still renders. Tapping a part cuts (no flight) to its close-up.

## Signature interaction

The whole stage: scroll to direct the camera and explode the object, drag to look, tap to fly in. That is the one thing people will remember; every other effect on the page stays quiet.

## Art direction

- **Design the object with turnarounds first:** `kind: turnaround` and `kind: exploded` jobs in this style (`art-style.txt`) give a parts list, proportions and material choices before modelling.
- **Build the object** in `sauce-stage` from primitives (bevelled boxes, lathed profiles, tubes, springs, screws), with every part named and given a material and an explode axis.
- **Backdrop plates and spots:** generate them with a render of the real object attached (`refs`) so the camera, palette and outlines match.
- The poster frame for reduced motion and no-WebGL is a real render captured from the stage, never a generated image.

## Navigation

- **Header:** a machined nameplate bar. A small product mark and the name on the left; links (the product's parts or chapters, Specs, In the box, Support) in the centre with the current one underlined in the accent; on the right a live readout of the stage (Assembled, Exploded 62%, or the part in focus) in mono, the theme control, and the primary action. Transparent over the stage until scrolled, then a solid bar with a 2px rule.
- **Theme control** (two-theme sites only): a keycap with a per-key LED, off in light, lit in the accent in dark; it depresses when pressed. (For other products, a material swatch of the two stocks.)
- **Phone:** the mark and name, the action, and a "Menu" keycap. The menu is a parts tray sliding up from the bottom: a ruled 2-column grid of compartments, each a large link with a one-line description, then the action and the theme keycap.

Working reference: `sauce-stage/examples/keyswitch/`.

## Footer

The nameplate and what is in the box. The product name returns at full width on an engraved plate with a screw at each corner (`fitText`), with a one-line description under it; then "What's in the box" as a real packing list with quantities, and groups for Product, Support (manuals, warranty, repairs and parts, contact) and Company; the legal line. On phones: the plate, the packing list, then Support.

## Scrollbar

The page rail is a carriage riding a machined aluminium rail with millimetre ticks and an end stop (`skin: 'exploded-view'`); chapter marks are stop blocks that turn accent as you pass them, and the tag names the shot (Assembled, Exploded, Board and LED). The specs table and any parts strips use the thin ink bar. Working reference: `sauce-stage/examples/keyswitch/`. Second type: `dial`, for a long specification page: a machined knob in the corner with an engraved index. See `sauce-scrollbar`.

## Rules of this style

- Allowed here: a pinned full-screen stage, callout lines with real measurements, mono numbers, materials beyond the ink palette.
- Banned here: glow and bloom, gradient voids, plastic gloss, depth-of-field blur, floating blobs, a "Fig n" card frame around the hero, text over the object, a stage that does not work without WebGL.
