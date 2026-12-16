# Recipes

All of these are in `assets/` and shown in `examples/lab.html`. Load the CSS, then:

```js
import { reveal, splitLines, countTo, win } from './sauce-motion.js';
splitLines(document.querySelector('h1'));
reveal();
```

## Section entrance, staggered

```html
<section data-stagger>
  <h2 data-reveal="up">Seven parts, all replaceable</h2>
  <p data-reveal="up">Keycap, stem, top housing ...</p>
  <img data-reveal="clip" src="..." width="1200" height="800" alt="...">
</section>
```

`data-stagger` gives each child `--i`; the CSS delays each by `--stagger` (70ms). Order the markup the way the eye should read it.

## Masked headline

`<h1 data-reveal="mask">` plus `splitLines(h1)`. Each rendered line sits in its own `overflow: clip` box and rises from below. It waits for the font, because lines measured in the fallback font are different lines. Use it on the one big headline, not on every heading.

**The mask must be taller than the line box.** Display type set with a line-height under 1 (poster capitals at .8) hangs out of its line box; a mask that only fits the box slices the bottoms off every capital, and nothing in the layout reveals it. The kit pads the mask by `--mask-pad` (default .18em; raise it for tighter type). Whenever you write your own mask, give it padding below at least the font's descent plus the amount the line-height is under 1, cancelled by a negative margin. The `sauce-responsive` audit measures the real letter outlines and fails with `ink-clipped`.

## Wipe (clip)

`data-reveal="clip"` unclips from the top, like a sheet coming out of a slot. The kit watches the element's parent, because a fully clipped element never counts as visible.

## Print-in (halftone)

`data-reveal="print"`: the picture appears as halftone dots that grow until solid (an animated `@property --dot` inside a radial-gradient mask), then the mask is dropped. Riso and print-world styles only.

## Developing (darkroom)

```css
.develop { transition: filter 1.6s var(--ease-out); }
.develop.is-waiting { filter: brightness(2.2) contrast(.4) grayscale(1); }
```

Darkest tones arrive last, like a print in the tray. Use with `data-reveal` and a custom class: the start state goes on `.is-waiting`, never on the element itself, so the picture is never stuck undeveloped.

## Drawn line

SVG paths with `pathLength="1"` inside `data-reveal="draw"`; stagger multiple strokes with `style="--i:n"`. Good for cables, routes, signatures, chart lines (`datasheet`: draw linearly, like a scope beam: override the timing function to `linear`).

## Counters

Write the final figure in the HTML (`<b class="count">41</b>`) and call `countTo(el, 41)`, or `countTo(el)` to read it from the markup and end on it exactly as written (`98.6%`, `€1,240`). The figure stays as written until it nears the screen, drops to zero just before it shows, and rolls up when 60% visible, easing out like a meter needle. Without script, under reduced motion and for anything that reads the page before it scrolls (a crawler, a link preview, a screenshot), the real figure is there. Only for real numbers the reader cares about; never invented stats.

## Marquee

Duplicate the content once inside `.marquee-track` (the copy `aria-hidden`), set `--marquee-dur`. It loops seamlessly at -50%, pauses on hover and focus, and stops for reduced motion. Call `offscreen()` once and it also pauses while out of view: it marks each `.marquee` and `[data-loop]` with `data-offscreen` until it scrolls back, and the CSS holds every animation inside. Give any other endless CSS loop `data-loop` so it pauses the same way. Give the `.marquee` an `aria-label` with the content once.

Every marquee on a page runs at one speed, whatever its length: set the duration from the track's width, 60 to 90px a second for words that are read and up to 140 for pictures, and measure again when the width changes.

```js
const speed = 72;
new ResizeObserver(([e]) => e.target.style.setProperty('--marquee-dur', `${e.target.scrollWidth / 2 / speed}s`)).observe(track);
```

## Reading fill

A paragraph that matters (the one sentence of the idea, a manifesto line) fills word by word as it is read: each word starts at 45 percent ink and reaches full as the paragraph travels from 80 to 20 percent of the screen's height. Opacity only, never blur or movement, and only once per page.

```html
<p class="fill" style="--n:14"><span style="--i:0">Every</span> <span style="--i:1">print</span> ...</p>
```

```css
.fill span { opacity: clamp(.45, calc(.45 + (var(--p, 1) * var(--n) - var(--i)) * .55), 1); }
```

```js
scrub(document.querySelector('.fill'), { start: .8, end: .2 });
```

The text is whole and readable without script (`--p` falls back to 1), and reduced motion gets the filled paragraph.

## Hover and press

`.press` on every button and card (press sinks 1px), `.lift` on cards in pointer-only media. A style's own feedback replaces these: the riso misregistration ghost, the keycap that depresses, the survey flag that pops.

## Scrubbed moments

```html
<p data-scrub="rise">Rises as you scroll</p>
<img data-scrub="parallax" style="--depth:-120px" ...>
<div class="bar" data-scrub="grow"></div>
```

Native `animation-timeline: view()` drives them; where it is missing, call `scrub(el, { start: 1, end: .35 })` and the same CSS reads `--p`.

## Pinned stage

A tall track holds a screen-sized sticky stage, and one progress from the track drives everything on it.

```html
<section class="stage-track" style="--screens:3">
  <div class="stage">...</div>
</section>
```

```css
.stage-track { height: calc(var(--screens) * 100svh); }
.stage { position: sticky; top: 0; height: 100svh; overflow: clip; }
```

```js
const steps = [
  { el: plate, from: 0, to: 0.45, set: (el, q) => el.style.scale = 1.12 - 0.12 * q },
  { el: line1, from: 0, to: 0.3, set: (el, q) => el.style.opacity = 1 - q },
  { el: line2, from: 0.28, to: 0.62, set: (el, q) => el.style.opacity = q },
  { el: form, from: 0.6, to: 0.95, set: (el, q) => { el.style.opacity = q; el.inert = q < 0.98; } },
];
const draw = () => {
  const box = track.getBoundingClientRect();
  const p = win(-box.top, 0, box.height - innerHeight);
  for (const s of steps) s.set(s.el, win(p, s.from, s.to));
};
```

- **The progress is the track's own and raw.** Read it from the track's box, never from a smoothed scrub, so the last step lands as the pin lets go.
- **Windows overlap a little.** Each piece's window starts 0.01 to 0.05 before the last one ends, so the stage never stops dead between steps; the table is the timing, kept in one place.
- **Controls wait for their window.** A button, link or field on the stage stays `inert` until its own window passes 0.98, so nobody presses a thing that is still arriving.
- **Every held screen has words.** One line per step tells the reader something is happening; three screens at most (Numbers).
- **Reduced motion gets a short track.** One screen, the stage cuts between its states as each comes into view, and every control is live.
- **The sky behind it stays put.** A sky, shader or noise field on the stage is drawn once at screen size, never re-drawn as the track grows.
