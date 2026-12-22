# The motion kit

Small, dependency-free motion helpers: `sauce-motion.js` with `sauce-motion.css`, and `develop.js`, the developing print (`../references/physics.md` has its options).

The principles the helpers keep: content is visible by default (a start state applies only to an element `reveal()` is watching, and anything already on screen animates in at once rather than waiting on an observer); reduced motion shows the end state at once; nothing measures text before its font has loaded; loops pause off screen and run on a fixed 60 Hz step, so they behave the same at 60, 120 and 144 Hz.

## sauce-motion.js

```js
import { reveal, splitLines, scrub, loop, attract, pile, damp, win, spring, countTo, transition, loader, offscreen, reduced } from './sauce-motion.js';
reveal();
```

### `reveal(root = document, { margin = '0px 0px -8% 0px', threshold = .12 })`

`[data-reveal="up|fade|mask|clip|print|draw|scale"]` gets `.is-in` once, the first time it enters. Only an element still off screen waits (`.is-waiting`); the returned function shows everything now. Children of `[data-stagger]` get `--i` = their index, so CSS staggers them (`--stagger`, default 70ms).

### `splitLines(el)`

Wraps each rendered line of el's text in `.line > span`, for masked line reveals. Waits for fonts, re-splits when the width changes, keeps the real text for screen readers.

### `scrub(el, { start = 1, end = 0, target = el })`

Sets `--p` from 0 to 1 on `target` as `el` travels from `start` (fraction of the viewport height, its top edge) to `end`. Use it where CSS scroll-driven animations are missing; CSS reads `var(--p)`.

### `loop(step, { el })`

Runs `step(dt)` on a fixed 1/60 s step with an accumulator, only while `el` (if given) is on screen and the tab is visible. Returns `{ stop }`. step returns false to stop asking for frames until `wake()` is called.

### `attract(el, step, { idle = 6000, every = 0 })`

Runs a hero on its own until a visitor takes over. `step(dt)` plays the self-running loop (every > 0 calls it once per `every` ms of real time instead, for a hero that steps through states). A pointer, wheel, key or touch inside `el` hands control to the visitor (el gets `data-taken`); `idle` ms without input hands it back. Pauses off screen, never runs under reduced motion. Returns `{ stop, take, release }`.

### `pile(box, els, { gravity = 2600, bounce = .1, friction = .8 })`

Pours decorative pieces into `box` and lets them settle on its floor and on each other, like things tipped into a tray. Each piece is a rigid capsule as long and thick as its box, so long pieces lie down and stack instead of standing on end or sinking into each other. Pieces turn only when something turns them, and the pile sleeps once still. Pointer movement over the box pushes nearby pieces. Reduced motion: the settled pile, at once. Give the box `overflow: clip`. Returns `{ wake, stop }`.

### `damp(current, target, tau, dt)`

Moves current toward target by the time since the last frame, not a fixed share per frame, so a follower feels the same at 60 and 144 Hz. tau is the time constant in seconds (0.12 for pointer and scrub, 0.35 for a camera); dt is clamped to 0.1 so a returning tab does not leap. Stop the loop once the gap is under a hair (`../references/choreography.md`, "Smoothing").

### `win(p, start, end)`

The part of a progress p that falls inside its own window, from 0 at start to 1 at end, held at 0 before and 1 after. One progress drives a whole change; each piece reads its own window of it, and neighbouring windows overlap a little so nothing stops dead in between.

### `spring({ stiffness = 170, damping = 26, mass = 1, value = 0 })`

A 1D spring you step yourself (inside loop) or let it run: `s.to(target, onUpdate)` animates and calls `onUpdate(value)`. Defaults are a soft, slightly lively settle; damping = 2 * sqrt(stiffness * mass) is critical.

### `countTo(el, value, { duration = 1400, decimals = 0, format })`

Rolls a number up to a REAL value when it enters the view, easing out like a meter needle settling. The final figure stays in the markup until the element is a quarter screen away, so no script, reduced motion and anything that reads the page early all get the real value. Leave value out to read it from the element's text and end on that text exactly as written. Text with no digits is left alone. Never use it for made-up stats.

### `transition(update, { types })`

Runs a same-document change inside a View Transition when the browser has them and motion is allowed, else just runs it. types become `:active-view-transition-type()`.

### `loader({ el, ready, showAfter = 350, minShow = 900, maxShow = 4000, once = 'session', leaveMs = 700, handover = 0.33, arrive })`

A loading screen that only appears when loading is actually slow: it stays hidden if `ready` resolves within showAfter ms, stays up at least minShow ms once shown (no strobe), never outlasts maxShow, and is skipped on later visits in the session. el gets `data-state` hidden | shown | leaving; CSS animates; the element is removed after leaving. Any key or tap skips straight to the exit. `arrive` is called once, `handover` of the way through the exit (or at once when the loader never showed), so the first screen starts arriving while the loader is still leaving.

### `offscreen(root = document, { selector = '.marquee, [data-loop]' })`

Sets `data-offscreen` on each matching element while it is out of view, so CSS can pause a marquee or a loop. Returns a function that stops watching.

### `reduced()`

True when the visitor asks for reduced motion, or the page sets `data-reduce-motion="true"` on `<html>`.

## colourway.js

### `initColourways(scope = document)`

House rule 23 as a helper: picking a colourway recolours the section it was picked in, never the page. Mark the section `data-colourways` and give each pick its colours:

```html
<section data-colourways>
  <button data-colourway="forest" data-bg="#0F3B2E" data-ink="#F3EEE4" data-accent="#E8A33D" data-default>Forest</button>
  <button data-colourway="chalk" data-bg="#F4F1EA" data-ink="#1B1B1B" data-accent="#C2410C">Chalk</button>
</section>
```

Each pick sets every role token on the section alone (`--bg` to `--accent-ink`, the tone steps and rules mixed in OKLab), keeps the accent where it reads and falls back to the ink where it would be text too faint to read, sets `aria-pressed` and `data-colourway-on`, and fires a `colourway` event. A colourway whose ink is under 4.5 to 1 on its ground is refused. `roles({ bg, ink, accent })` returns the tokens without touching the page.

## sauce-motion.css

The motion layer. It uses a style's motion tokens when present: `--ease-out`, `--ease-in`, `--ease-io`, `--dur-1` to `--dur-4`. Everything is visible by default: a start state applies only to an element `reveal()` is watching (`.is-waiting`), so a page reads fine without JavaScript, in print, and in a screenshot taken before anything scrolls.
