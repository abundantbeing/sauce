# Verifying a stage

Serve the page (any static server), then check each of these and look at the screenshots yourself.

| Check | How |
|---|---|
| Every shot, desktop | At 1440x900, scroll to each shot's `at` (`scrollTo(0, track.offsetTop + at * (track.offsetHeight - innerHeight))`), wait 2.5 s, screenshot. The object is whole, on its side, nothing covers it, callouts are on screen and away from the copy. |
| Establishing framing | At 1440x900 and 1920x1080, scroll to the top, wait 2.5 s, read `stage.framing()`: `height` about .55 to .75, `cx` on the object's third, nothing under .02 or over .98. The console has no `sauce-stage` framing warning. |
| Every shot, phone | The same at 390x844. The object sits in the upper part, the chapter at the bottom is readable on its solid ground, one callout at a time. |
| Both themes | Add `?theme=dark` and `?theme=light`. Materials and outlines recolour; outlines still separate the object from the ground. |
| No horizontal overflow | `document.documentElement.scrollWidth <= document.documentElement.clientWidth` at both widths. |
| Fly to every part | `stage.fly('<group>')` for each labelled group, or tap each hotspot: the part lifts out, its callout shows, the back control appears and returns. |
| Keyboard | Tab reaches every hotspot button; Enter flies; Escape returns. |
| Reduced motion | `?reduce=1` (the demo maps it to `data-reduce-motion`), or the OS setting. Scrolling cuts between shots, the camera does not drift (read `stage.camera.position` twice a second apart: identical). |
| No WebGL | Block WebGL (Chrome: `--disable-webgl`) and reload: the poster shows, nothing errors. Wait past the hero's idle and pick another variant: the text and the poster still agree. |
| Posters | `scripts/poster.py`, then look at both files on their stocks (`sauce-imagegen/scripts/sheet.py`). |
| Console | No errors or warnings. |
| Cost | The loop stops when nothing moves (`requestAnimationFrame` count drops to zero after about 4.5 s idle) and when the stage is off screen. |

Two traps:

- **A lagging camera is not a wrong shot.** The camera follows its goal with damping; read `stage.camera.position` and compare with the shot before changing the script.
- **Headless and background tabs throttle frames.** If motion looks broken in an automated browser, measure the frame rate first (`requestAnimationFrame` count over two seconds).
