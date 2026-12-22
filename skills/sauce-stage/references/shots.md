# Writing the camera script

A shot is a camera position at a point of the scroll track:

```js
{ at: 0.42, az: -92, el: 22, dist: 104, target: [0, 13, 0], fov: 24, explode: 0.62, side: 'left', callouts: ['stem', 'leaves'] }
```

| Field | Meaning |
|---|---|
| `at` | 0 to 1: where in the track this shot is reached |
| `az` | degrees around the target (0 looks from +z, 90 from +x). Shots may go past 360 or below 0: the camera orbits the long way when you ask it to |
| `el` | degrees above the horizon |
| `dist` | distance from the target, in model millimetres, written for a 16:10 screen (narrower screens pull back automatically) |
| `phone` | optional `{ az, el, dist, target, callouts }` used under 600px wide instead of the same keys. Give it to any shot where the object is wider than it is tall: pulling back to fit a tall screen leaves it a sliver, so turn it end-on or move in close and let it run off the sides. A `phone.dist` is used as written, never pulled back |
| `target` | the point the camera looks at |
| `fov` | vertical field of view; 22 to 30 reads as a long lens, which flatters objects |
| `explode` | 0 assembled to 1 fully apart |
| `side` | where the object sits: `right` (copy on the left), `left`, `center` |
| `callouts` | groups whose labels show while this shot is settled |

## A script that works

Five or six shots, one screen of scroll for each (`height: 640vh`). That is longer than any other pinned scene may run (three screens), and it holds only because every shot shows something new and has its words:

1. **Establishing** (`at: 0`): a three-quarter view from just above the object's own eye line (elevation 8 to 20 degrees), assembled, on a long lens, close enough that it fills about 60 percent of the screen's height, on the side the plating gives it, with the words where that plating keeps the calm. This is the cover shot: frame it like a product photograph, not a survey. A camera set high and far back makes a hero object look like a part in a catalogue. `stage.framing()` returns where the object sits on screen, and the stage warns in the console when the establishing shot frames it under 45 percent or pushes it off an edge.
2. **Orbit** (`~0.2`): swing around the side at a lower elevation; the first parts start to lift. No copy here: let the move breathe.
3. **The mechanism** (`~0.4`): close, the parts that explain the idea apart, two callouts, copy on the other side.
4. **Everything apart** (`~0.65`): wide, full explode, three callouts; the picture people screenshot.
5. **A detail** (`~0.8`): something the first look missed (the board, the underside), from a new angle.
6. **Back together** (`1`): assembled again from an angle that differs from the first by about a full turn, so the story closes; the call to action.

Rules of thumb:

- Change two things per move at most (angle and distance, or angle and explode). Three at once reads as chaos.
- Alternate the side the object sits on as the copy alternates.
- The full explode needs a wide shot: the explode distance doubles the object's height.
- Check every shot at 390 wide. If the object fills less than half the screen's width, give that shot a `phone` framing.
- Keep the elevation between about 10 and 40 degrees; directly above or below reads as a diagram. The first and last shots stay low (under 20): they are the ones people judge the object by.
- The object sits on its third, never in a corner: its centre between about 0.55 and 0.72 of the width when it is on the right (0.28 to 0.45 on the left), and nothing of it within 2 percent of an edge.
- Do not put two shots closer than 0.12 apart in `at`: a move needs scroll room to feel deliberate.

## Chapters

Chapters are copy panels that scroll over the pinned stage. Each sits at `top: calc(var(--at) * (100% - 100svh))` inside the track, so it is centred in the viewport exactly when the camera reaches its shot. One chapter per shot that has something to say; none for pure camera moves. On phones they sit at the bottom on a solid ground with a rule above, and the object frames itself in the upper part of the screen.

The first chapter holds the page's `h1` and the main action; the last holds the action again.
