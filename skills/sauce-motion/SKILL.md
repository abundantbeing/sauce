---
name: sauce-motion
description: Use when adding or reviewing motion on a website - entrances, headline reveals, scroll scenes, parallax, loading screens, page and theme transitions, hover and press, counters, springs and physics - or when a page feels static, or its motion feels cheap, janky or random, and whenever reduced motion must be handled.
---

# Sauce motion

Motion is how a page proves it is physical. Every move answers to the page's idea: a sheet feeding out, a cable pulled taut, a part seating with a click. The same fade on everything is not motion design, it is a delay.

## The layers every page gets

1. **One signature move** from the subject's world, done properly, that answers the hand. In a hero it runs by itself until it is taken over (`attract()`).
2. **Entrances by role,** once, as a section arrives: heading, words, picture, 60 to 90ms apart, 16 to 32px. Never one fade for a block. Nothing stays hidden if the script fails.
3. **Feedback on every control** in under 200ms: hover for pointers, press, focus.
4. **A moment in every two screens** that answers the scroll, and one still stretch to read in. Motion that lives only in the hero fails the critique.
5. **Transitions between states:** theme, page, a set of tabs.

That is the budget. More than this competes with the signature.

## Numbers

| Token | Use |
|---|---|
| `--dur-1` 120 to 200ms | press, hover, toggles |
| `--dur-2` 250 to 400ms | menus, panels, swaps |
| `--dur-3` 600 to 900ms | entrances, wipes |
| `--dur-4` 1.2 to 1.6s | prints, the signature |
| `--ease-out`, `--ease-in`, `--ease-io` | arriving, leaving, moving from place to place |
| springs | what the visitor pushes, drags or throws |

- **Reveals** fire once at 12 percent visible, and nothing in view stays hidden past 900ms.
- **Staggers:** lines 80 to 110ms, items 50 to 90, letters 20 to 40 and only in one to three words. Four steps at most.
- **The first frame** already has the headline, the sentence and the picture in the HTML. The hero's load ends within 2.5 seconds (`sauce/references/hero-craft.md`); an app settles within 1.2.
- **Pinned scenes** hold three screens at most, two to a page, with words on every held screen. A 3D stage with a shot list may take one screen a shot.
- **Leaving is twice as quick as arriving.** Idle things never move in step.
- **Words stay readable:** never under 40 percent ink, no blur over 8px, nothing moving across what is being read.

## Tempo

The dealer hands each build one, so two sites in a style do not move alike. Set it at the root (`--tempo`, `--stagger`, `--ease-enter`) and write durations as `calc(var(--dur-3) * var(--tempo))`.

| Tempo | Durations | Stagger | Entrance ease |
|---|---|---|---|
| `brisk` | 0.75 times the style's | 40ms | `cubic-bezier(.16,1,.3,1)` |
| `measured` | the style's own | 70ms | `cubic-bezier(.22,1,.36,1)` |
| `patient` | 1.4 times the style's | 110ms | `cubic-bezier(.33,1,.68,1)` |
| `mechanical` | 0.6 times the style's | 0, things move together | `cubic-bezier(.83,0,.17,1)`, a detent that stops dead |
| `sprung` | the style's own | 50ms | a spring, stiffness 380, damping 29, overshoot under 4 percent |

## Not on the list

Preloaders that hide a fast page, gates before content, counters that outlast the load, a cursor drawn over the real one, a hijacked wheel, scrambled or typed-out text.

## The kit

`assets/sauce-motion.css` and `assets/sauce-motion.js`, no dependencies: `data-reveal` with `reveal()`, `splitLines()`, `data-scrub` with `scrub()`, `loop()`, `damp()`, `win()`, `spring()`, `countTo()`, `attract()`, `transition()`, `loader()`, `.press`, `.lift`, `.marquee`. `assets/develop.js` brings a print up in its tray; `assets/colourway.js` recolours one section. Options are in [assets/README.md](assets/README.md), a demo in `examples/lab.html` (`?reduce=1` for the reduced version).

| Read | When |
|---|---|
| `references/journey.md` | first: what moves where down the page |
| `references/choreography.md` | writing the timeline; following a pointer or a scrub smoothly |
| `references/scroll.md` | anything tied to the scroll: pins, hand-overs, autoplay, moving objects |
| `references/recipes.md` | entrances, headline reveals, wipes, drawn lines, counters |
| `references/physics.md` | springs, hanging signs, cables, tears, prints |
| `references/transitions.md`, `references/loading.md`, `references/video.md` | page and theme changes; a loader that earns its second; film |

## Always

- **Reduced motion** gets the end state at once: no travel, loops, scrub or marquee. Nothing depends on motion having played.
- **Only `transform`, `opacity` and `clip-path`,** one animation for a property on an element. Everything pauses off screen, and a loop stops once it settles.
- **One fixed time step** (`loop()`) for physics, so it feels the same at 60 and 144Hz.

## Check

Screenshots lie about motion: read `document.getAnimations()` and sample a value twice. Scroll slowly, flick, and scroll back up. Look at the reduced version and the one with no script. `sauce-speed/scripts/frames.mjs --phone` names what falls off the compositor.
