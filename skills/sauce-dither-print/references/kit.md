# The kit, option by option

`ditherPrint(frame, options)` putsa canvas inside the frame and returns `{ set(p), smile(on), hop(), destroy() }`. Options: `calm` and `happy` (a URL, an image, a canvas, or a function `(ctx, w, h)` that draws into the grid), or `text` for words; `ink`; `light`; `zoom` (look into the middle of a still that has room around it, 1.3 for a sun with rays); `seed` (each print scatters differently, the same way every time); `cell`; `lazy`. The frame's `data-dp` reads `forming`, `whole` or `happy`, which the caption's CSS follows. `scrollProgress(el, { end, onProgress })` is a library-free scroll reading; with GSAP use a ScrollTrigger from `'top bottom'` to the sticky top instead (`recipes.md`).

## Pictures that print well

A character with a pale body, a darker outline and solid dark eyes prints best: the body becomes a light texture or nothing, the outline a dotted edge, the eyes solid with their glints left as holes. For the second picture, closed or curved eyes (`^ ^`) read at 80 dots; small details (a mouth, freckles) vanish. Render both states from the same camera so the outline does not move. A transparent background is required (the alpha is the shape). Check the print at its real size before choosing: `recipes.md` has a ten-line Python check.
