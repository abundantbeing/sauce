# The dither print kit

A picture (a character, a mascot, a logo, a figure) printed in two colours, one dot per cell of an 8 by 8 Bayer dither. It starts as a cloud of loose dots, comes together as the page says (usually the scroll), and then turns over to a second picture in the same Bayer order (a happy face, a solid ink) with a little hop. No dependencies.

## dither-print.js

```js
import { ditherPrint, scrollProgress } from './dither-print.js';
const print = ditherPrint(frame, { calm: 'bear.webp', happy: 'bear-happy.webp', ink: '#0d0c16' });
scrollProgress(card, { end: 96, onProgress: (p) => { print.set(p / 0.88); print.smile(p > 0.985); } });
```

### `ditherPrint(host, options)`

`host` is the frame; a canvas is put inside it, filling it.

```
calm    the first picture: a URL, an image or canvas, or a function (ctx, w, h) that draws into the grid
happy   the picture it turns into
text    words instead of pictures, printed half inked then solid; a new line (\n) stacks them,
        which suits a figure with a unit ('1\nday')
font    the CSS font family for text (default: the host's own)
weight  its weight (600)
ink     '#rrggbb', the colour of the dots (required)
light   print the bright parts of the pictures (for a dark ground)
zoom    how far into the middle of a picture to look (1 is all of it)
cell    CSS pixels per dot (default 4 in a frame 200px or taller, else 3)
seed    scatters each print differently, the same way every time
spread  how much of the progress the dots' start times spread over (0.45)
gain    contrast lift for pictures (1.5)
lazy    wait to load until the frame is within a screen and a half (true)
```

Returns:

```
set(p)      how far the print has come together, from 0 (loose dots) to 1 (whole)
smile(on)   turn over to the second picture (with a hop), or back
hop()       a hop on its own, for a poke
destroy()
```

### `scrollProgress(el, { end = 0, onProgress })`

Scroll progress for one element, with no library: 0 when its top reaches the foot of the screen, 1 when its top reaches `end` pixels from the top of the screen. For a sticky card, `end` is the `top` it sticks at, so it reads 1 the moment it lands. Returns a function that stops listening.

`BAYER` is exported too: the 8 by 8 matrix as thresholds from 0 to 1.

## dither-print.css

The frame a print sits in (`dither-print.js` puts its canvas inside). Set `--panel` (the paper) and `--ink` (the dots, the marks and the caption) on the frame or anything above it.

## DitherPrint.tsx

The dither print as a React component. Copy `dither-print.js` and `dither-print.css` next to it, and import the CSS once. Drive it through the ref: `set(p)` from the scroll, `smile(true)` when it lands, `hop()` on a poke. The frame is decorative (`aria-hidden`): say what it shows in the text beside it.

```
calm, happy        two pictures (URLs), or text instead
ink                '#rrggbb'
light              print the bright parts (for a dark ground)
zoom, seed         as in ditherPrint
name, idle, done   the caption: who, and what it says while forming ('Developing') and once turned ('Done')
className
```
