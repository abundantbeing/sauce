# Real transparency on light and dark stock

## Why

Generated art comes back opaque, printed on a paper colour. The tempting fix is CSS: `mix-blend-mode: multiply` to drop white paper on a light page, and an `invert` filter plus `screen` for dark mode. It looks right in desktop Chrome, and on an iPhone the blend is skipped and every print shows as a white (or, inverted, black) rectangle. Never rely on a blend mode to hide a background. Take the background out of the file.

## The methods

**Prints (`sauce_art.py print`).** For art made on a paper colour.
1. The paper colour is estimated from the bright, common colour round the edges, or given with `--paper "#ECE7F1"` (the style's paper; prefer giving it).
2. Each pixel is divided by the paper colour, which turns the paper white and keeps the inks as they printed (the multiply model a real print follows).
3. "Colour to alpha" against white: each pixel gets the least opacity that rebuilds it over white. On the light stock it is pixel-identical to the multiply look, with no box anywhere.
4. The dark twin runs the white-paper print through a CSS-style filter (default `invert(1) hue-rotate(180deg) contrast(1.15) brightness(.92)`: light and dark swap, hues stay), then takes colour to alpha against black. On dark stock it reads as light ink printed on dark paper.

Pass `--dark same` when the inks already read on both stocks (an orange and a mid-blue, say), or a different filter when the style wants a different night look.

**Cutouts (`sauce_art.py cutout`, `logo`).** Codex often returns logos and icons with native alpha when asked for a transparent background; the script keeps it. Otherwise it takes the background colour out the same way as a print. `logo` also trims to the content. A logo's dark version is usually a recolour, not an invert: pass `--dark "invert(1) hue-rotate(180deg)"` only for single-ink marks, and otherwise ask for a second logo job ("the same mark for a dark background").

## Checking

`sauce_art.py check DIR` fails any transparent file that still has opaque paper at its edges, and any image missing from `dimensions.json`. It also notes art that runs off the edge of the frame: that is not a failure, but it means the image shows a straight edge on the page, so place it full-bleed or regenerate it as a floating plate.

Then look: `sheet.py DIR --png sheet.png --light <stock> --dark <night stock>` puts every image on both stocks.

## Markup

With a theme toggle (a `data-theme` attribute), ship both files and let CSS show one:

```html
<img class="art art-light" src="art/hero.webp" srcset="art/hero-800.webp 800w, art/hero.webp 1536w"
     sizes="(max-width: 760px) 92vw, 1200px" width="1536" height="1024" alt="A hammock between two server racks">
<img class="art art-dark" src="art/hero-dark.webp" srcset="art/hero-dark-800.webp 800w, art/hero-dark.webp 1536w"
     sizes="(max-width: 760px) 92vw, 1200px" width="1536" height="1024" alt="">
```

```css
.art-dark { display: none; }
:root[data-theme="dark"] .art-light { display: none; }
:root[data-theme="dark"] .art-dark { display: block; }
@media (prefers-color-scheme: dark) {
  :root:not([data-theme="light"]) .art-light { display: none; }
  :root:not([data-theme="light"]) .art-dark { display: block; }
}
```

The dark copy's `alt` is empty so screen readers announce the image once. Lazy images that are `display: none` are not fetched, so the hidden twin costs nothing until the theme changes.

Without a toggle (the page follows the system only), a `<picture>` with `<source media="(prefers-color-scheme: dark)">` is enough.
