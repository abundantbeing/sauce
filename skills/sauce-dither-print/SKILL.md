---
name: sauce-dither-print
description: Use when a character, mascot, face, logo, product shot or big figure should feel printed and alive on a web page - cards that stack as you scroll, stat tiles, a call-to-action ticket, team or founder cards, a "portrait developing" moment. The picture is printed in two colours as an 8 by 8 Bayer dither, starts as a cloud of loose dots, flies together as its card scrolls into place, then turns over dot by dot to a second picture (a happy face, a solid ink) with a little hop. Also use when someone asks for "dithered cards", "pixel faces that form", "a face that assembles as you scroll", "make the friend smile when the card lands" or "numbers that print in".
---

# Sauce dither print

A picture made of dots that come together. Every dot is one cell of an 8 by 8 Bayer dither, in one ink on one paper. While its card is on the way, the dots are scattered around the frame like loose static; as the card rises they fly home along their own lines, each leaving at its own moment, and the picture is whole just before the card lands. On landing the picture turns over to its second state, dot by dot in Bayer order, and hops. Scroll back and it comes apart again.

It reads as print (a riso, a halftone, a thermal receipt, a pixel screen), so it belongs to any style with a printed or digital world. It is cheap: one small canvas per print, about 80 dots across, redrawn only while the scroll moves it.

## When it is right

- **A card stack** where each card is a rule, a value, a service or a step, and each has a character. The character forms as its card rises into the stack and smiles as it lands. This is the strongest use.
- **Figures.** Big numbers ("1 person", "0 handoffs", "1 day") printed half inked as they form, then inked solid on landing. A figure with a unit stacks it on two lines (`text: '1\nday'`); every line is centred by its ink, never by its type box, so a descender cannot push a word off centre. A soft radial dither of a lighter tone behind the figure (`.dp__glow`) gives it light without busying the tile.
- **A ticket or badge** at the close of a page: the stub printed with the mascot, who forms as the ticket arrives and hops when poked.
- **A team or founder card** with no photo yet: the mascot or the mark, "developing".

Not for: body copy, anything that has to be read while it moves, logos that must stay exact (print the logo only if its owner is happy to see it as dots), more than about six prints on one screen.

## The rules

1. **Two inks, one paper.** The dots are one colour on one flat paper. Choose them from the section's own ground: dark ink on a light card, the brand's bright on a dark one (`light: true` prints the bright parts of the picture). The frame is a step deeper or lighter than the card, never a new colour.
2. **The dither is Bayer, 8 by 8.** Not random noise, not a halftone of circles: ordered dots, so the forming state and the turn-over both read as print. A cell is 3 to 4 CSS pixels (the kit picks 4 in a frame 200px or taller, 3 below), scaled up crisp with `image-rendering: pixelated`.
3. **It forms with the scroll, it turns on the landing.** Progress comes from the card's own position: 0 as its top reaches the foot of the screen, 1 as it reaches the `top` it sticks at. Whole by about 0.88 of the way, the second picture at the landing (`p > 0.985`). Never on a timer that ignores the scroll.
4. **The second picture is a change of state, not a new picture.** Calm to happy, half inked to solid, eyes open to closed. The same outline, so the turn-over reads as the same thing reacting.
5. **It hops once.** The hop is a squash and stretch on the canvas (650 ms, a little overshoot). One per landing, one per poke. No idle bobbing.
6. **A caption says what is happening.** Mono, small, along the foot: who it is on the left, the state on the right ("Developing", blinking slowly, then "Agrees", "Says hi", "Checked"). Crop marks belong only on a frame with square corners: on a rounded frame they read as a mistake, so leave them out. Captions are decoration: the frame is `aria-hidden`, and what it shows is said in the text beside it (or a visually hidden figure for a number).
7. **Effects stay out of the text.** The print lives in its own frame. Under words, use only a faint dither of the card's ink rising from its foot (alpha 0.1 to 0.16, below about half the card's height).
8. **Cheap or not at all.** The stills are fetched small (128px is plenty for 80 dots) and only when the frame is within a screen and a half. No loop runs while nothing moves. Reduced motion shows the finished second picture, still.

## The kit

`kit/dither-print.js` (no dependencies), `kit/dither-print.css`, and `kit/DitherPrint.tsx` (a React wrapper). Every option is in [kit/README.md](kit/README.md).

```html
<link rel="stylesheet" href="kit/dither-print.css">
<li class="card" style="position: sticky; top: 6rem">
  <h3>You own what runs your business</h3>
  <div class="dp" style="--panel: #e7dfcf; --ink: #0d0c16; height: 9.5rem" aria-hidden="true">
    <span class="dp__cap"><span>Bear</span><span class="dp__state"><b data-when="forming">Developing</b><b data-when="happy">Agrees</b></span></span>
  </div>
</li>
<script type="module">
  import { ditherPrint, scrollProgress } from './kit/dither-print.js';
  const card = document.querySelector('.card');
  const print = ditherPrint(card.querySelector('.dp'), { calm: 'bear.webp', happy: 'bear-happy.webp', ink: '#0d0c16' });
  scrollProgress(card, {
    end: () => parseFloat(getComputedStyle(card).top),          // the top it sticks at
    onProgress: (p) => { print.set(p / 0.88); print.smile(p > 0.985); },
  });
</script>
```

`ditherPrint(frame, options)` puts a canvas inside the frame and returns `{ set(p), smile(on), hop(), destroy() }`. Options: `calm` and `happy` (a URL, an image, a canvas, or a function `(ctx, w, h)` that draws into the grid), or `text` for words; `ink`; `light`; `zoom` (look into the middle of a still that has room around it, 1.3 for a sun with rays); `seed` (each print scatters differently, the same way every time); `cell`; `lazy`. The frame's `data-dp` reads `forming`, `whole` or `happy`, which the caption's CSS follows. `scrollProgress(el, { end, onProgress })` is a library-free scroll reading; with GSAP use a ScrollTrigger from `'top bottom'` to the sticky top instead (`references/recipes.md`).

Demo: serve the repository root and open `/skills/sauce-dither-print/examples/stack.html`: three rule cards that stack, a bear, a cat and a ghost drawn in code that form and smile, then three figures that print in.

## Pictures that print well

A character with a pale body, a darker outline and solid dark eyes prints best: the body becomes a light texture or nothing, the outline a dotted edge, the eyes solid with their glints left as holes. For the second picture, closed or curved eyes (`^ ^`) read at 80 dots; small details (a mouth, freckles) vanish. Render both states from the same camera so the outline does not move. A transparent background is required (the alpha is the shape). Check the print at its real size before choosing: `references/recipes.md` has a ten-line Python check.

## Check

- Scroll slowly through the whole stack at 1440 and at 390: every print forms from scattered dots, is whole before its card lands and smiles as it lands; scrolling back scatters it again.
- Read every card while its print forms: no dots cross the words, the faint foot dither stays under the text's baseline or reads as paper.
- The network panel: each still is fetched once, small, and only when the section is near.
- With reduced motion on: every print is whole and happy, and nothing moves.
- The performance panel while scrolling the stack: no long tasks, and nothing redraws while the page is still.
