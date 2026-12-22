# Patterns that hold at every width

## Overflow: find it, fix the element

```css
/* grid and flex children default to min-width:auto, so long content pushes them wider */
.grid > *, .row > * { min-width: 0; }
/* long words, URLs, hashes */
.prose, td, .card { overflow-wrap: anywhere; }
/* media never wider than its box */
img, video, svg, canvas, iframe { max-width: 100%; height: auto; }
/* a full-bleed band inside a centred column, without 100vw (which counts the scrollbar) */
.bleed { margin-inline: calc(50% - 50cqi); } /* with container-type: inline-size on the column's parent */
```

Debug in the browser: `[...document.querySelectorAll('*')].filter(e => e.getBoundingClientRect().right > innerWidth + 1)` or the audit's `overflow` culprits.

## A framed box with a fixed part beside the text

A ticket with a barcode, a card with an icon column, a label with a price: the fixed part keeps its width and the text gets the rest, until the rest is narrower than the longest word. Let the box decide, not the page.

```css
.code { container-type: inline-size; border: 2px solid var(--ink); }
.code-in { display: grid; grid-template-columns: auto minmax(0, 1fr); gap: 16px; }
.code-in > p { min-width: 0; overflow-wrap: anywhere; }
@container (max-width: 34rem) {
  .code-in { grid-template-columns: 1fr; }
}
```

## Labels and values that stay whole

The row gives way, never the words in it. A price inside a sentence is held together where it is written.

```css
.actions { display: flex; flex-wrap: wrap; gap: 12px; }
.actions > * { white-space: nowrap; }
.price, time { white-space: nowrap; }
```
```html
<p>One bag is €&nbsp;13,50, ready from 6:30&nbsp;pm.</p>
```

## Words over a picture

The veil lies behind the words only, in the darkest tone taken from the picture itself, so it reads as the picture's own shade. The sweep says how strong it has to be.

```css
.hero { position: relative; isolation: isolate; --shade: #14181f; }
.hero > img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; object-position: 70% 50%; z-index: -2; }
.hero::before { content: ""; position: absolute; inset: 0 40% 0 0; z-index: -1; background: linear-gradient(90deg, var(--shade), transparent); opacity: .45; }
@media (max-width: 759px) { .hero > img { object-position: 60% 20%; } .hero::before { inset: 45% 0 0; background: linear-gradient(0deg, var(--shade), transparent); } }
```

## A big headline in a column

A headline sized with a large `vw` part grows faster than a `fr` column. Cap it by the column, not the screen, and never clip it.

```css
.front { container-type: inline-size; }
.front h1 { font-size: clamp(3rem, 1rem + 13cqi, 11rem); overflow: visible; }
```

## Fluid type and space

```css
:root {
  --t-0: clamp(1rem, .95rem + .25vw, 1.125rem);       /* body */
  --t-2: clamp(1.6rem, 1.3rem + 1.2vw, 2.4rem);       /* section heads */
  --t-4: clamp(2.6rem, 1.8rem + 3.4vw, 5rem);         /* the one big line */
  --gutter: clamp(16px, 3vw, 40px);
  --section: clamp(56px, 8vw, 128px);
}
h1, h2, h3 { text-wrap: balance; }
p { max-width: 68ch; text-wrap: pretty; }
```

The `rem` part keeps text growing when the user zooms; never use a `vw`-only size.

## Text fitted to the width (mastheads, marquees)

```js
const ready = Promise.race([document.fonts.load('900 100px Archivo'), new Promise(r => setTimeout(r, 2500))]);
ready.then(() => { fit(); el.classList.add('ready'); });   // hidden (visibility) until measured
new ResizeObserver(fit).observe(el.parentElement);
```

## Tables on phones

Either a scroll container that shows it scrolls:

```css
.table-wrap { overflow-x: auto; overscroll-behavior-x: contain;
  background: linear-gradient(to right, var(--bg) 30%, transparent) left / 24px 100% no-repeat local,
              linear-gradient(to left, var(--bg) 30%, transparent) right / 24px 100% no-repeat local; }
```

or, for short rows, a reflow into labelled pairs:

```css
@media (max-width: 600px) {
  .reflow thead { position: absolute; clip: rect(0 0 0 0); }
  .reflow tr { display: grid; grid-template-columns: 9em 1fr; padding-block: .75em; border-bottom: 1px solid var(--rule-soft); }
  .reflow td { border: 0; padding: .15em 0; }
  .reflow td::before { content: attr(data-label); color: var(--ink-3); }
}
```

## Hit areas without changing the drawing

```css
.icon-btn { position: relative; width: 24px; height: 24px; }
.icon-btn::after { content: ""; position: absolute; inset: -10px; } /* 44x44 to touch */
```

## Safe areas and the first screen

```html
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
```
```css
.hero { min-height: 100svh; }
.bottom-bar { padding-bottom: max(12px, env(safe-area-inset-bottom)); }
@media (orientation: landscape) and (max-height: 500px) { .hero { min-height: auto; padding-block: 72px 40px; } }
```

## Sticky without overflow-x on body

`position: sticky` stops working inside any ancestor with `overflow` other than `visible` (including `overflow-x: hidden` on `body`). If something overflows, fix it; if a decorative layer must be clipped, clip it in its own wrapper with `overflow: clip`, which does not create a scroll container.

## Hover only where there is a mouse

```css
@media (hover: hover) and (pointer: fine) {
  .card:hover .preview { opacity: 1; }
}
```

On touch, the same information is in the tap target itself or one tap away.

## Images that reserve space and stay sharp

```html
<img src="hero-1600.webp" srcset="hero-800.webp 800w, hero-1600.webp 1600w, hero-2400.webp 2400w"
     sizes="(max-width: 760px) 92vw, 60vw" width="2400" height="1600" alt="..." fetchpriority="high">
```

A crop that differs from the file's ratio goes on a wrapper: `.frame { aspect-ratio: 4 / 3; } .frame img { width: 100%; height: 100%; object-fit: cover; }`.
