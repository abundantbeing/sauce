# Choreography and smoothing

## Choreography

Timing makes motion correct; these make it feel authored. Write them into the spec's tables (`sauce/references/spec.md`) before any code.

- **Leaving is quicker than arriving.** An exit takes about half its entrance, on `--ease-in`, and the next thing starts arriving before the last has gone (overlap by a third of the exit). A slow exit reads as lag.
- **Idle motion never moves in step.** Each floating, breathing or bobbing piece gets its own period (3.1s, 4.7s, 5.3s, never one value for all) and its own start offset. Things that rise and fall together read as a single machine.
- **The anchors hold still.** While the signature plays, the brand name, the nav, the progress marks and the reading copy do not move. Motion reads as motion against what stays.
- **One value drives the change.** A transition is one progress from 0 to 1, and every property of every piece is a function of it (with its own window inside it), so the middle is always an exact mix and a reverse is the same path backwards. An interrupted change starts from where things are now: read the live value, or `commitStyles()` then `cancel()` a Web Animation, and never jump back to a start state.
- **A section builds by role, not as one block.** When a section arrives, its parts come in the order they explain it: the rule or frame first, then the heading's lines, then the structure (a grid, a track), then the data or picture's content, then the small labels, each on its own offset (60 to 120ms apart for roles, 70 to 90ms between repeated rows). The whole build is done within about 1.2s, anything still running at about 2.5s is finished at its end state, and the photograph never moves. Fading a whole block in at once is the template tell.
- **Timing is data.** Keep each sequence as a small table of element, from, to, delay, duration and easing in the code, and loop over it; never scatter delays through the stylesheet. Changing the feel is then one edit.
- **Settle after input.** Anything the visitor drags, flicks or scrolls through to a set of positions eases to the nearest one about 150ms after the input stops, at its own easing; it never snaps mid-gesture.

## Smoothing

Anything that follows a moving target (the pointer, a scrub, a camera walking a path) eases toward it by the time since the last frame, not by a fixed share per frame, so it feels the same at 60 and 144 Hz:

`x += (target - x) * (1 - Math.exp(-dt / tau))`, with `dt` in seconds and clamped to 0.1 (a returning tab must not leap).

| `tau` | For |
|---|---|
| 0.06 to 0.08s | a label that trails the pointer, a magnetic button |
| 0.12s | pointer parallax, a scrubbed value |
| 0.2 to 0.25s | a tilted card or object |
| 0.35s | a camera along a path, a large plate |

- When the gap falls under a hair (0.1px, or 0.0005 of a progress), set the value to the target and stop the loop; a smoothed value that is never reached keeps the page awake.
- A scene's final hand-over reads the raw scroll progress, not the smoothed one (Scroll, "A pinned scene hands over").
- Pointer parallax: each layer gets a depth from 0 (still) to 1 (the full move); the vertical move is about 0.4 of the horizontal; layers that move are drawn 4 percent oversize so no edge shows; the pointer is measured on a wrapper that does not move; letting go (the pointer leaves) runs about twice as slow as following. Mouse and trackpad only, never under reduced motion.

## Staying smooth

Animate `transform` and `opacity` (and `clip-path` for wipes) only. One animation per property per element: two `transform` animations on one element (a float and a hop) both drop off the compositor, so put one on a wrapper or use the separate `translate`, `rotate` and `scale` properties. No SMIL, and no looping `box-shadow`, `filter: drop-shadow` or `stroke-dashoffset`: they repaint every frame. `will-change` only on elements while they animate. Pause everything off screen (one `data-away` attribute and one CSS rule cover a section's loops) and stop a `requestAnimationFrame` loop once it settles. Measure with `sauce-speed/scripts/frames.mjs --phone`: it names every animation that could not run on the compositor, and why.

## Reading motion back

- Screenshots lie about motion; read state instead: `document.getAnimations()`, the classes the kit sets (`is-in`), a value sampled twice (`getComputedStyle(el).transform`).
- Headless and background tabs throttle frames: measure the frame rate before judging smoothness.
- Check the reduced version (`?reduce=1` pattern, or the OS setting) and the no-JavaScript version: everything readable.
- Take mid-animation screenshots (wait 200 to 400ms after triggering) when the in-between look matters, such as a wipe or a print-in.
