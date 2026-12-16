# Dither print recipes

Tested on the Komet Studios site (the founder page's rule cards, figures and closing ticket).

## A stack of rule cards with GSAP ScrollTrigger

The stack itself is CSS: each card sticky a little lower than the last, and an empty last item
that holds the pile before it goes on up (a sticky card only travels inside its list's content,
so padding would not hold it).

```css
.stack { display: grid; gap: 1rem; list-style: none; padding: 0; }
.stack::after { content: ''; height: 22svh; }
.card { position: sticky; top: calc(5.25rem + var(--i) * 0.85rem); }
@media (min-width: 1024px) { .stack { gap: 2rem; } .card { top: calc(7.5rem + var(--i) * 1.3rem); } }
```

```js
const landAt = (li) => `top ${parseFloat(getComputedStyle(li).top) || 0}px`;
items.forEach((li, i) => {
  const follow = (p) => { prints[i].set(p / 0.88); prints[i].smile(p > 0.985); };
  ScrollTrigger.create({
    trigger: li, start: 'top bottom', end: () => landAt(li), invalidateOnRefresh: true,
    onUpdate: (s) => follow(s.progress), onRefresh: (s) => follow(s.progress),
  });
});
// the card underneath settles back as the next lands on it
items.slice(0, -1).forEach((li, i) => {
  const next = items[i + 1];
  gsap.to(li.querySelector('.card__in'), {
    scale: 0.93, y: -10, ease: 'none',
    scrollTrigger: { trigger: next, start: 'top bottom', end: () => landAt(next), scrub: true, invalidateOnRefresh: true },
  });
});
```

Layout: on a phone the print is a band across the top of the card (about 9.5rem tall) with the
words under it; on a desk it is a square on the right (`clamp(15rem, 23vw, 20rem)`) beside the words.
Give each card its own ground and pick the ink from it:

| Card | Paper (frame) | Ink | light |
|---|---|---|---|
| cream | a step darker cream | near black | no |
| gold | a deeper gold | near black | no |
| ultraviolet | a deeper ultraviolet | gold | yes |
| deep night | a darker night | ice blue | yes |
| cream again | a step darker cream | ultraviolet | no |

## Figures

`text` prints words in the frame's own font (or `font`), half inked while they form and solid when
they land. A new line stacks a figure and its unit (`'1\nday'`): one word over the other beats a
wide word squeezed small. Lines are centred by their ink with descenders left out. A space is
widened for display faces that set words tight. Stagger a row by ending each
tile's progress a little later: `end: innerHeight * (0.45 - i * 0.04)`. Keep the number readable
for everyone: a visually hidden copy in the `dt`, the label in the `dd`.

## A ticket at the close

A cream ticket with notches either side of a dashed perforation (`mask` with two radial gradients,
and a `filter: drop-shadow` on a wrapper because a mask cuts a box shadow), a stub printed with the
mascot (`light: true` on a deep stub, `zoom: 1.3` for a sun with rays), a few rows in mono labels
and a barcode drawn with a repeating linear gradient. It forms as the ticket enters (`start: 'top
bottom'`, `end: 'center 62%'`), says hi on arrival, and `hop()` on `pointerenter`. On a desk tip it
by -2.5deg and straighten it on hover; on a phone stack the stub on top and turn the notches to the
sides.

## Check a picture before using it

```python
from PIL import Image
B = [0,32,8,40,2,34,10,42,48,16,56,24,50,18,58,26,12,44,4,36,14,46,6,38,60,28,52,20,62,30,54,22,
     3,35,11,43,1,33,9,41,51,19,59,27,49,17,57,25,15,47,7,39,13,45,5,37,63,31,55,23,61,29,53,21]
def dither(path, n=72, light=False):
    im = Image.open(path).convert('RGBA').resize((n, n), Image.LANCZOS); px = im.load()
    out = Image.new('L', (n, n), 255); o = out.load()
    for y in range(n):
        for x in range(n):
            r, g, b, a = px[x, y]; L = (0.299*r + 0.587*g + 0.114*b) / 255; a /= 255
            v = min(1, max(0, ((L if light else 1 - L) * a - 0.08) * 1.5))
            if v > (B[(y % 8) * 8 + x % 8] + 0.5) / 64: o[x, y] = 0
    return out.resize((n * 5, n * 5), Image.NEAREST)
dither('bear.webp').save('bear-print.png')
```

If the face is lost, the eyes are not dark enough or the picture has too much room around it
(raise `zoom`). If the body is a solid block on a dark ground, the picture is too bright for
`light` (lower the gain in the kit's options, `gain: 1.2`).

## Traps

- The print is drawn at grid size and scaled by CSS: forgetting `image-rendering: pixelated` blurs every dot.
- A frame with no height (an empty grid cell) never builds: give it a height or an aspect ratio.
- Stills from another origin need CORS (the kit sets `crossOrigin = 'anonymous'`); the image service on the same origin avoids it.
- Under Next.js `next/image`, fetch the small size through `/_next/image?url=...&w=128&q=75` rather than the original.
- Do not run `set()` from a scroll listener without a frame guard: the kit coalesces redraws into one per frame, and `scrollProgress` reads layout once per frame.
