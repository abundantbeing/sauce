# The scroll journey

A page is a walk, not a poster with a long tail. The hero earns the first five seconds; the rest of the page earns the scroll. When every move is spent on the first screen and the rest only fades in, the visitor feels the page go dead the moment they leave the hero. That is a FAIL in the critique (`hero-only motion`), whatever the hero is worth.

## Write the journey before you build

One line per stretch of the page, top to bottom, before any section is built. Each line names what the scroll does there.

```
hero        live: the moon dial turns through the night on its own; drag to take it
handover    the dial shrinks into the corner as the next heading arrives
the baths   scrubbed: the water line rises with the scroll across three photographs
the hours   a counter rolls each opening time up as its row arrives
the walk    pinned for two screens: the path draws from the gate to the sauna
prices      still: a table, read in peace
footer      payoff: the moon sets behind the wordmark and the night ends on the address
```

The rule: **one moment that answers the scroll in every two screens**, and one still stretch where something needs reading (prices, a form, a long answer). Entrances alone are not a moment; they are housekeeping.

## What counts as a moment

- **Scrubbed:** something that moves with the scroll and back again: a line drawn, a water level, a figure turning, a photograph sliding past another (`scrub()`, `data-scrub`, native view timelines).
- **Pinned, briefly:** a short scene that holds for one to three screens while the scroll plays it, then hands over with the next heading on screen (`sauce-sections`, "A scroll scene that hands over").
- **Counted:** a real number rolling up as it arrives (`countTo()`), or a list that fills in order.
- **Handed to the visitor:** a thing to drag, turn, switch or play with, sitting in the page where its subject is.
- **A change of ground:** the page's colour or light turning as a section arrives, when the idea is a passage of time or place.
- **The footer's payoff:** the last screen closes the idea (see `sauce-nav-footer`, "The footer is the finale").

Mark each one with `data-moment` (or use the kit's attributes, which count already), so the tells check can see the journey: it fails `hero-only-motion` when the first screen moves and nothing below it does.

## Heroes that run on their own

A hero with a live thing in it plays by itself on the first visit: the dial turns, the parts drift apart and back, the sign sways, the sequence steps through its states. A visitor who touches it takes it over, and when they let go and wait, it picks up again from where they left it. Use `attract(el, step, { idle, every })` from the kit:

```js
import { attract } from './sauce-motion.js';
const dial = document.querySelector('.dial');
let hour = 22;
attract(dial, () => setHour(hour = (hour + 1) % 24), { every: 2400, idle: 6000 });
```

- The self-running loop is slow enough to read: at least two seconds a state, about four for anything with words.
- It never fights the visitor: input stops it at once (`data-taken` is set while they hold it), and it resumes only after they stop.
- It pauses off screen and in a background tab, and under reduced motion it shows one good still state with the control still working by hand.
- A hero that cannot run on its own (a static photograph) gets its life from a scroll-linked crop or parallax plate instead, never from a pulsing button.

## Checking it

Scroll the whole page in steps of half a screen and write one word for what moves at each step. Two "nothing" in a row outside a still stretch is a dead patch. Then load the page and keep your hands off for ten seconds: a live hero should have shown at least three states.
