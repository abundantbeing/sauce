# The scrollbar kit

Branded scrollbars for every scroll surface. The native scroll stays in charge (wheel, keys, touch, find, anchors); the kit only draws it in the style's world. The drawing is `aria-hidden`, it never runs under a fixed `[data-nav]` header, grab areas are 44px, reduced motion gets no easing, and high contrast (forced colours) gets the system bar back.

## rail.js

A page rail that stands in for the page's scrollbar, plus custom tracks for horizontal strips. The rail adds what a plain bar cannot: section marks, the name of the section you are in, and a thumb you can grab.

```js
import { initRail, initStrip } from './kit/rail.js';
initRail({ skin: 'exploded-view' });
document.querySelectorAll('[data-scroll="strip"]').forEach(initStrip);
```

The skin is CSS (`skins.css`). The rail exposes `--rail-progress` (0 to 1), `--rail-thumb-y` and `--rail-thumb-h` on its root, `.past` on marks you have scrolled by, and `data-active` while you scroll, hover or drag.

### `initRail({ skin, marks = '[data-rail-label]', minThumb = 44, idle = 1200, follow = 'ease', end = true, parts })`

```
skin     the style id, set as data-skin on the rail (skins.css styles it)
marks    selector for elements that get a mark on the rail; the label is data-rail-label,
         or the element's first heading
follow   'ease' (the thumb glides to the scroll position), 'spring' (it lags and settles like
         a weight on a cable), or 'none'
parts    extra child elements the skin needs, as class names (e.g. ['rail-cable'])
```

And, for the page's rail:

- `marker`: SVG markup you write (never a visitor's input), drawn in `currentColor` and centred in its box. The site's own small object; it turns to the accent under the hand.
- `roll`: the marker turns as it travels, like a bean, a coin or a wheel rolling down the track.
- `tint`: on by default. The rail takes the colours of the section beside it, so a dark band gets a light rail. `false` keeps the page's colours.
- `phone`: `'marker'` (the default when there is one) keeps the marker on the phone line; `'line'` shows the line and its head only.

On touch screens and below 761px the rail draws its phone form instead of the skin: `.rail-line` (a 1px track with a 3px progress line on `::after`) and `.rail-head` in the thumb, or the marker riding the line. Style it per site with:

```
--rail-phone-track    the line's paint (a colour or a repeating gradient: dashes, stitches, dots)
--rail-phone-ink      the progress line and the head
--rail-phone-head     the head's clip-path (default a 5x22 rounded bar)
--rail-phone-head-w   head width, 16px at most across the bar
--rail-phone-head-h   head height
--rail-phone-size     the thumb's length (default 24px)
``` Returns `{ el, measure, tint, skin(id), destroy }`; `skin(id)` switches the skin and measures again. Does nothing under forced colours.

### `initStrip(el)`

Gives a horizontal scroller (a gallery strip, a card row, a wide table) a branded track under it instead of the system bar: a thumb sized to the visible part, draggable, plus `data-start` and `data-end` on the strip so CSS can fade or mark the edges.

## types.js

Six more ways to draw the page's scrollbar, beside the side rail, on the same contract.

```js
import { initScrollbar } from './kit/types.js';
initScrollbar({ type: 'walker', skin: 'civic', path: 'metro', walker: 'tram' });
```

```
rail      the side rail with a style skin (rail.js, skins.css)
line      a reading line under the header; ticks at sections; scrub it sideways
segments  one bar per section down the edge, each filling as you read it
fill      the edge soaks up ink as you read; the front drips when you scroll fast
map       a live miniature of the page; drag the frame, the map opens on hover
dial      a corner dial: turn it to scroll, tap it for the list of sections
walker    a traveller on a path down the edge: footprints on a trail, a tram on its line, a pin
```

Every type exposes `--sb-progress` (0 to 1) on its root, `.past` on marks you have passed, and `data-active`, `data-drag` and `data-at-end`. Looks live in `types.css`, from role tokens.

### `initScrollbar({ type = 'rail', skin, marks = '[data-rail-label]', header = '[data-nav]', idle, ...typeOptions })`

```
type     one of SCROLL_TYPES
skin     the style id, set as data-skin (skins.css for the rail, types.css for the rest)
marks    elements that become marks; the label is data-rail-label or the first heading
header   the fixed header to start under (false for none)
fill:    front: 'drip' | 'flat'
map:     select: the elements drawn on the map (default: headings, text, media, buttons)
walker:  path: 'straight' | 'metro' | 'switchback' | 'meander';
         walker: 'steps' | 'tram' | 'pin' | '<svg markup centred on 0,0, travelling down>'
```

Returns `{ el, measure, skin(id), destroy }`, or `null` under forced colours.

## scrollbar.css

1. Native bars everywhere: the page, code, tables, menus, dialogs, textareas.
2. The custom page rail (`rail.js`): structure and states. Looks live in `skins.css`.
3. Horizontal strips with their own track (`initStrip`).

## skins.css

One page rail per Sauce style, each drawn from its world. Set with `initRail({ skin: '<style id>' })`. Built from the style's role tokens, so every skin follows light and dark. Hooks: `--rail-progress` (0 to 1), `--rail-thumb-y`, `--rail-thumb-h`, `--rail-swing`, `.rail-mark.past`, `[data-active]`, `[data-drag]`, `[data-at-end]`.

## types.css

The looks for line, segments, fill, map, dial and walker (`types.js`). Built from role tokens, so every type follows light, dark and a recoloured brand. A style flavours a type under `.sbar[data-skin="<style>"][data-type="<type>"]`, at the bottom of the file. Hooks: `--sb-progress` (0 to 1) on the root, `.past` on passed marks, `[data-active]`, `[data-drag]`, `[data-hover]`, `[data-at-end]`, and `[data-open]` on the dial.
