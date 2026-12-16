---
name: sauce-motion
description: Use when adding or reviewing motion on a website - scroll animations, reveals and fades, staggered entrances, masked headline reveals, parallax, loading screens, page and theme transitions, hover and press feedback, marquees, counters, springs and physics, or anything that should feel fluid and alive. Also use when a page feels static or flat, when motion feels cheap, janky or random, and whenever reduced motion must be handled.
---

# Sauce motion

Motion is how a page proves it is physical. Every move answers to the page's idea (a sheet feeding out of a printer, a cable pulling taut, a print developing in the tray, a part seating with a click) and is built from the style's own motion language in its `STYLE.md`. Generic fades on everything are not motion design; they are a delay.

Drop-in kit: `assets/sauce-motion.css` and `assets/sauce-motion.js` (no dependencies). Every helper and its options are in [assets/README.md](assets/README.md). `assets/develop.js` is the developing print: `develop(box, { duration, safelight, lightsOn, onDone })` turns the picture inside `box` into paper in the tray and brings it up shadows first under the safelight, ripples the bath where the visitor presses, and returns `{ play, set, agitate, lights, destroy }` (WebGL; the picture must be same-origin or served with CORS). Live demo: `examples/lab.html` (serve the repository root, open `/skills/sauce-motion/examples/lab.html`; add `?reduce=1` for the reduced version). `assets/colourway.js` recolours one section when the visitor picks a colourway (`initColourways()`, house rule 23).

## The layers every page gets

1. **One signature move**, from the style's world, done properly: the thing a visitor remembers (the slack sign, the bore under the road, the exploded stage). Usually physical and responsive to the visitor, not a one-off on load. When it lives in the hero it runs on its own until the visitor takes it over (`attract()`).
2. **Entrances for the parts of every section**: heading, then text, then picture, 60 to 90ms apart, rising 16 to 32px with opacity, once, as the section arrives. Never one fade for a whole block, and never content that stays hidden if the script fails.
3. **Feedback on every control**: hover (pointer devices only), press, focus. Under 200ms, felt not watched.
4. **A moment in every two screens**: something that answers the scroll below the hero (a print developing, a parallax plate, a scrubbed sequence, a drawn line, a short pinned scene, a counter), with one still stretch where something needs reading. Write the journey first, screen by screen (`references/journey.md`). A page whose motion is all in the hero fails the critique (`hero-only motion`).
5. **Transitions between states**: theme change and page change in the style's language (the halftone reprint, the paper feed, the terminator sweep).

That is the budget. More than this competes with the signature move.

## Timing

| Token | Use |
|---|---|
| `--dur-1` 120 to 200ms | press, hover, toggles |
| `--dur-2` 250 to 400ms | menus, small panels, swaps |
| `--dur-3` 600 to 900ms | entrances, wipes, page feed |
| `--dur-4` 1.2 to 1.6s (up to 4s in slow styles) | prints developing, the signature move, ambient |
| `--ease-out` | things arriving (fast then settling): most entrances |
| `--ease-in` | things leaving (they accelerate away) |
| `--ease-io` | things moving from one place to another on screen |
| springs | anything the visitor pushes, drags or throws; anything that should overshoot and settle |

Each style sets these tokens; use them instead of literal values so the whole page shares one rhythm.

## Tempo

The dealer (`sauce/scripts/deal.mjs`) hands each build a tempo, so two sites in the same style do not move alike. The tempo scales the style's durations and sets the stagger and the entrance ease; the style's own easing for presses and swaps stays.

| Tempo | Durations | Stagger | Entrance ease |
|---|---|---|---|
| `brisk` | 0.75 times the style's | 40ms | `cubic-bezier(.16,1,.3,1)` |
| `measured` | the style's own | 70ms | `cubic-bezier(.22,1,.36,1)` |
| `patient` | 1.4 times the style's | 110ms | `cubic-bezier(.33,1,.68,1)` |
| `mechanical` | 0.6 times the style's | 0, things move together | `cubic-bezier(.83,0,.17,1)`, a detent that stops dead |
| `sprung` | the style's own | 50ms | a spring, stiffness 380, damping 29, overshoot under 4 percent |

Set it once at the root: `--tempo: 0.75; --stagger: 40ms; --ease-enter: cubic-bezier(.16,1,.3,1);`, and write durations as `calc(var(--dur-3) * var(--tempo))`. The ranges in Numbers still hold after scaling; a patient tempo on a slow style keeps every reveal under 900ms.

## Numbers

- **Reveals** fire once, when the element is 12 percent visible above the bottom 8 percent of the viewport (the kit's defaults: `threshold` 0.12, `margin` `0px 0px -8% 0px`). Nothing in view stays hidden for more than 900ms, and nothing above the fold waits for a scroll.
- **Staggers**: lines 80 to 110ms apart, list items 50 to 90ms apart, characters 20 to 40ms apart and only in a heading of one to three words. Four steps at most in any one sequence.
- **The first frame** carries the headline, the sentence and the picture, all in the HTML. A site's hero load is choreographed and slow on purpose: 2.5 seconds in all, once, and nothing waits on it (`sauce/references/hero.md`). An app or dashboard settles by 1.2 seconds, with four elements at most.
- **Pinned stages** run at most three screens each, about one screen per step, two per page, with a line of text on every held screen.
- **Text stays readable**: fills start at 45 percent ink, text never dims below 40 percent, blur stays at 8px or less and clears once settled, and nothing moves across text the visitor is reading.

Not on the list: preloaders that hide a fast page, gates before any content (enter, sound, age), counters that outlast the load, custom cursors, wheel hijacking, and scrambled or typed-out text. The page is readable from its first frame.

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
| 0.06 to 0.08s | a cursor follower, a magnetic button |
| 0.12s | pointer parallax, a scrubbed value |
| 0.2 to 0.25s | a tilted card or object |
| 0.35s | a camera along a path, a large plate |

- When the gap falls under a hair (0.1px, or 0.0005 of a progress), set the value to the target and stop the loop; a smoothed value that is never reached keeps the page awake.
- A scene's final hand-over reads the raw scroll progress, not the smoothed one (Scroll, "A pinned scene hands over").
- Pointer parallax: each layer gets a depth from 0 (still) to 1 (the full move); the vertical move is about 0.4 of the horizontal; layers that move are drawn 4 percent oversize so no edge shows; the pointer is measured on a wrapper that does not move; letting go (the pointer leaves) runs about twice as slow as following. Mouse and trackpad only, never under reduced motion.

## Kit

| Helper | What it does |
|---|---|
| `data-reveal="up / fade / scale / clip / mask / print / draw"` + `reveal()` | once-only entrances; `data-stagger` on a parent staggers its children |
| `splitLines(el)` | wraps rendered lines for the masked headline reveal; waits for the font, re-splits on resize, keeps the text for screen readers |
| `data-scrub="rise / parallax / grow"` | scroll-linked effects on native view timelines; `scrub(el)` supplies `--p` where they are missing |
| `.progress` | a reading-progress bar on the root scroll timeline, no script |
| `loop(step, { el })` | a fixed 60 Hz step with an accumulator, paused off screen and in hidden tabs |
| `damp(x, target, tau, dt)`, `win(p, a, b)` | time-based smoothing toward a target; one progress read through its own window |
| `spring({ stiffness, damping })` | a spring you step in a loop or run with `.to(target, onUpdate)` |
| `countTo(el, value)` | figures that roll up and settle, the final figure kept in the HTML; real values only |
| `transition(update)` | a same-document View Transition when allowed, a plain update otherwise |
| `loader({ el, ready, arrive })` | a loading screen that only appears when loading is actually slow, skips on a key or tap, and calls `arrive` partway through its exit (below) |
| `.press`, `.lift`, `.marquee` | control feedback and a seamless marquee that pauses on hover and focus |

## Loading screens

Only where there is a real wait or a brand moment worth a second: a 3D stage or large assets loading, a first visit to a site whose concept starts with a ritual (the press inking up). Never to hide a fast page.

- Appear only if loading takes longer than about 350ms; once shown, stay at least 900ms (no strobe); never longer than 4s; skip on later visits in the session.
- Show progress honestly (an ink bar filling while assets load), in the style's world, and leave with a move that hands over to the first screen (a wipe up, a sheet feeding out).
- Never block reading: the page underneath is ready to scroll the moment the screen leaves.
- A loader worth its second tells a short story with a turn: the waiting shape becomes the brand mark (the ink spot becomes the logo, the eye closes into the star), and that same mark is the favicon. Its phases are scored and overlap (each starts partway into the last), it skips on any key or tap, and the first screen starts arriving partway through its exit, not after it.
- No flash of the wrong colour: a cover in the page's ground is in the HTML before first paint and leaves only when the loader has drawn its first frame. Its clock runs on frame time capped at 0.1s, so a tab in the background never skips the show.

`loader()` implements all of it.

## Scroll

- **Triggered** entrances (once) for most content. **Scroll-linked** (scrubbed) only for one or two moments where the scroll is the story: a sequence, a pinned stage, a drawn line, a parallax plate.
- Never hijack the wheel or override scroll speed. Smooth-scroll libraries are a choice for a reason (a pinned cinematic page), not a default.
- Pinned sections (`position: sticky` in a tall track) need copy that tells the visitor something is happening, and must be short enough not to trap them: three screens at most (see Numbers).
- **A scene tied to the scroll follows the scroll.** When its steps are meant to be read as the visitor scrolls (a first lesson in four steps, a part assembling), its progress is the scroll position inside a pinned track with room for every step (about 60 to 100vh of scroll per step), so the wheel drives each step and scrolling back reverses it. A scene that plays by itself once it is in view is a trigger: it finishes within about a second, or it is not tied to the scroll at all. Check it three ways at 1440 and 390: a slow scroll (each step is seen and held), a fast flick or trackpad throw (it never arrives at its end before it was on screen), and scrolling back up (it reverses or stays finished, never resets half way). A scene the visitor scrolls straight past is a FAIL.
- **A pinned scene hands over.** Its last move is driven by the pin's own scroll progress (not a smoothed, lagging scrub), and the next section's heading is on screen as it lets go. Never a screen of bare background in between (`sauce-sections`, "A scroll scene that hands over").
- **Transitions stay out of the text.** A dither, print or wipe plays inside its own window, in the colours of what arrives, as a thing enters or leaves; never over the card in the middle of the screen that someone is reading.
- **Autoplay waits for the reader.** A rotating set moves on only after a linger long enough to read the item (about 250ms a word, at least 4s), pauses off screen, on hover and on focus, never runs under reduced motion, and shows the item names to jump with instead of an "04 of 08" counter.
- **The page ends where its last element ends.** Nothing may be drawn below it: a start state that moves down, a scale above 1, or an absolute decoration hanging off the footer makes the page taller than its content, so it scrolls on past the footer and snaps back when the piece lands. `reveal()` fades the entrances in the last 96px of the page instead of moving them (`.is-near-end`); a decoration near the end is clipped by its own section. The `sauce-responsive` audit fails it (`past-end`) and the sweep catches the snap (`end-snap`).
- **A scrubbed moment runs while its object is wholly on screen.** Take its progress from the object's own box (with the room its motion needs, a lifted lid or a rising part), not from the section's top: 0 once all of it is in view below the bar, 1 before it reaches the bar. The object sits in a different place on a phone, a tablet and a desktop, so a progress tied to the section starts early on one of them. Finish the action, landing bounce included, well before the end of the range.
- **Objects obey their physics and their layers.** Things fall with gravity, from a source the eye can see (a scoop, a hand, a spout), into an opening that is open; a lid comes off and clears the stream first and goes back after the last piece; pieces that enter a container disappear behind its rim, and nothing passes through or over a solid part. Mark a container moment `data-pour` (with `data-pour-lid`, `data-pour-mouth`, `data-pour-item`) and the `sauce-responsive` sweep checks it every 12px of scroll (`pour`).
- **Moving pieces stay in their section.** Anything that moves on scroll stays inside its section's box at every width; the section gets `overflow-x: clip` as a guard, and the sweep fails a page that grows sideways while scrolling (`scroll-wide`).
- Scroll handlers are passive and do their work in one `requestAnimationFrame`; read layout first, then write styles.

## Physics

Springs and verlet for anything that should feel like an object: hanging letters, cables, a tag on a rail, parts seating. Always on a fixed time step (`loop()`), so behaviour is the same at 60, 120 and 144 Hz and in throttled tabs; always paused off screen; nudged by the visitor (pointer movement, scroll velocity) rather than playing a canned animation. `references/physics.md` has the hanging sign and the cable.

## Reduced motion

`prefers-reduced-motion: reduce` gets the end state, now: no travel, no parallax, no scrubbing, no marquee, no loops, no page-feed; opacity may still cross-fade briefly; physics objects rest in place; scroll stages cut between shots. Information must never depend on motion having played. Every kit helper does this already; custom code checks `reduced()`.

## Performance

Animate `transform` and `opacity` (and `clip-path` for wipes) only. One animation per property per element: two `transform` animations on one element (a float and a hop) both drop off the compositor, so put one on a wrapper or use the separate `translate`, `rotate` and `scale` properties. No SMIL, and no looping `box-shadow`, `filter: drop-shadow` or `stroke-dashoffset`: they repaint every frame. `will-change` only on elements while they animate. Pause everything off screen (one `data-away` attribute and one CSS rule cover a section's loops) and stop a `requestAnimationFrame` loop once it settles. Measure with `sauce-speed/scripts/frames.mjs --phone`: it names every animation that could not run on the compositor, and why.

## Checking motion

- Screenshots lie about motion; read state instead: `document.getAnimations()`, the classes the kit sets (`is-in`), a value sampled twice (`getComputedStyle(el).transform`).
- Headless and background tabs throttle frames: measure the frame rate before judging smoothness.
- Check the reduced version (`?reduce=1` pattern, or the OS setting) and the no-JavaScript version: everything readable.
- Take mid-animation screenshots (wait 200 to 400ms after triggering) when the in-between look matters, such as a wipe or a print-in.

## References

| File | Read it when |
|---|---|
| `references/recipes.md` | building entrances, headline reveals, wipes, print-ins, drawn lines, counters, marquees, pinned stages |
| `references/journey.md` | planning what moves where down the page, and heroes that run on their own until taken over |
| `references/physics.md` | springs, the hanging sign, verlet cables, fixed-step loops |
| `references/video.md` | a camera move made from the hero still: encoding, playing once or looping without a seam, scrubbing a clip by scroll |
| `references/transitions.md` | page feed, theme reprints, View Transitions same-document and cross-document |

