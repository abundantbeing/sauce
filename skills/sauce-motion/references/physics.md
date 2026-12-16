# Physics

## Fixed time step

Physics stepped by the frame's own `dt` behaves differently at 60 and 120 Hz and explodes after a hitch. Step it in fixed slices instead:

```js
import { loop } from './sauce-motion.js';
loop(dt => {            // dt is always 1/60
  // integrate here
  return true;          // false = nothing moving, stop asking for frames until wake()
}, { el: stageElement }); // paused while stageElement is off screen
```

`loop` keeps an accumulator, runs at most 12 steps per frame (so a long pause cannot freeze the page catching up), and pauses in hidden tabs.

## Springs

`spring({ stiffness, damping, mass })`. Rules of thumb with mass 1:

| Feel | stiffness | damping |
|---|---|---|
| Snappy UI, no overshoot | 300 | 35 (about critical: 2 * sqrt(k)) |
| Lively settle, small overshoot | 170 | 20 |
| Hanging, swinging object | 40 to 70 | 3 to 6 |
| Heavy, slow | 80 | 18, mass 3 |

Drive springs with the visitor: add pointer `movementX` or scroll velocity to the velocity, not to the position, so the object is pushed and reacts.

## The hanging sign

Each letter hangs from a wire on its own spring for rotation and drop. While someone is active, the target is straight; after about 3.8s with no input, each letter eases to its own "comfortable" lazy angle and droop (a small table of angles and fractions of the letter height), with a weaker, more damped spring. Pointer movement near a letter adds to its angular velocity. When "powered", the targets stay straight and a fluorescent underprint hums (`text-shadow` offset by a slow sine). Physics stops when the sign is off screen.

## The tear-off

A ticket, a stub, a coupon or a page from a pad that the visitor takes must come away. Draw the object as two layers cut by the same perforation path (`clip-path: path()` or two SVG halves sharing one jagged polyline, its teeth a few pixels deep), so the edge each half keeps is the edge the other lost. On the press, the stub tilts away from the tear's far end first (a spring on its angle, pivoting on the last uncut tooth), then lets go: it gets a velocity down and away, spins a little, falls under gravity on the fixed step and fades or drops out of the section; the half that stays shows its torn edge and settles with a small spring. Reduced motion: the stub is simply gone and the torn edge shows. The end state is the point: whatever the button then says (the reference, the seat), the object on screen is in two pieces.

## The developing print

A photograph that comes up in the tray develops by its tones, not by a fade. The deepest shadows got the most light under the enlarger, so they come up first; the mid-tones follow and the highlights last, and every tone only ever darkens from bare paper to its own value. Under the safelight the whole sheet is red; the room lights come on when it is done. The bath moves: a press stirs it, and a ring of ripples runs out from the hand and settles. `assets/develop.js` does all of it in one shader, at four to six seconds for a hero (the real one to two minutes, compressed). A `filter: brightness()` fade on the whole picture is the opposite of this, since it brings the highlights up first; it is never the hero.

## Verlet cable

A rope is a chain of points that remember their previous position; each step moves every point by its velocity (position minus previous) plus gravity, then several passes pull neighbours back to their rest distance. One end is pinned; the other can be dragged (pin it to the pointer while dragging) and snaps into a socket when released close enough. Draw it as a smooth path through midpoints with quadratic curves on a canvas. Run it on the fixed step, with 3 to 8 constraint passes, and keep it inside a "wall" at the screen edge.

## Dividers that sag

Section rules drawn as an SVG quadratic curve whose control point sags with the distance of the rule from the reading line: `sag = t * t * 24` where `t` goes from 1 (low on screen) to 0 (a third of the way down), so rules pull taut as they rise into view. Cheap: one `requestAnimationFrame` per scroll, only rules on screen.

## Decoration that rests

Props scattered round a section (chillies, beans, screws, leaves, tickets) behave like things in a room: they fall, land, lie down and stay put. They never spin on their own, never hover in mid air, and never sink into each other.

- **No idle spin.** A piece turns only when something turns it: it rolled, it was knocked, the visitor pushed it. A prop on an endless `rotate(360deg)` reads as a loading icon and as generated filler (the critique scan warns: `idle-spin`).
- **A pile is solid.** Long pieces lie down and stack; round ones roll to a stop. `pile(box, pieces)` in the kit pours them in, settles them as rigid capsules on the box's floor and on each other, and puts the loop to sleep once nothing moves. Pointer movement over the box knocks nearby pieces, and the pile settles again.
- **Gravity points one way.** Everything in a scene falls toward the same floor. A piece glued to a wall or a ceiling needs a reason the picture shows (a magnet, a pin, a string).
- **The same size family.** Pieces of one kind are within about 20 percent of each other's size; one giant among small ones reads as a mistake, not a joke.
- **Out of the words.** A pile sits in its own box, below or beside the text, clipped by that box (`overflow: clip`); it never lands on a headline or a button.
- Reduced motion shows the settled pile at once, computed, not animated.

## Reduced motion

Physics objects rest at their targets and do not respond; the signature interaction still works as a control (the socket still powers the sign on click), without the swinging.
