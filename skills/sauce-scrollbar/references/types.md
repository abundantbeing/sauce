# Types and skins

## Page scrollbar types

The rail is the default. Six more types draw the page's scrollbar differently, for when the site's idea wants it; each style names its second type in its `STYLE.md` under "Scrollbar". Any type works with any style and any colours (they read the role tokens). What a style names is a lead, not a lock: a site built from a style picks the type and draws the marker from its own idea, and a style's skin stays with that style.

| Type | What it is | Simple or illustrative |
|---|---|---|
| `rail` | the marker on a track, skinned per style (below) | illustrative |
| `line` | a reading line under the header, ticks at sections, scrub it sideways; a quiet progress line on phones | simple |
| `segments` | one bar per section down the edge, each as tall as its section, each filling as you read it | simple |
| `fill` | the edge fills with the accent as you read; the front stretches into a drip when you scroll fast (`front: 'drip' \| 'flat'`) | simple, playful |
| `map` | a live miniature of the page drawn from its real layout; a slim spine that opens on hover; drag the frame, click to go; on phones the spine and frame only, the sheet never opens | illustrative |
| `dial` | a dial in the corner: turn it to scroll, the ring fills, tap the middle for the list of sections; on phones a slim line with a ring head that rides it, no corner knob | illustrative |
| `walker` | a traveller on a path down the edge: a tram on a transit line with 45 degree jogs, footprints on switchbacks, a pin (`path: 'straight' \| 'metro' \| 'switchback' \| 'meander'`, `walker: 'tram' \| 'steps' \| 'pin'` or your own SVG glyph markup, centred on 0,0 and travelling down; markup you write, never visitor input); on phones a 14px lane with the traveller at half size and a tighter path | illustrative |

```html
<link rel="stylesheet" href="kit/scrollbar.css">
<link rel="stylesheet" href="kit/types.css">
<script type="module">
  import { initScrollbar } from './kit/types.js';
  initScrollbar({ type: 'walker', skin: 'civic', path: 'metro', walker: 'tram' });
</script>
```

`initScrollbar({ type: 'rail', ... })` is the same as `initRail`. A style flavours a type under `.sbar[data-skin="<style>"][data-type="<type>"]` in `kit/types.css`; the hooks are `--sb-progress`, `--sb-ink` (read), `--sb-rest` (to come), `--sb-mark`, `.past`, `[data-active]`, `[data-drag]`, `[data-hover]`, `[data-at-end]`. Live gallery of every type in its style: serve the repository root and open `/skills/sauce-scrollbar/examples/gallery.html`; `?style=<id>&type=<type>` opens one to scroll for real.

## Skins

Every style in `sauce-styles` has a rail skin in `kit/skins.css`, described in its `STYLE.md` under "Scrollbar":

| Style | The rail |
|---|---|
| riso-broadsheet | a plug lowered on an orange cable; section clips; a socket at the end that fills when you arrive |
| field-ready | a drill head pulling the conduit down the road's dashed centreline; survey flags at sections; the exit pit |
| almanac | the moon, waxing from new to full as you read; red-letter dots at chapters |
| darkroom | a film strip with sprocket holes; the current frame circled in red grease pencil |
| datasheet | an oscilloscope timebase graticule; the trace and its beam dot |
| menu-card | a ribbon bookmark hanging from the top of the card |
| exploded-view | a carriage on a machined rail with millimetre ticks and an end stop |
| ledger | the adding-machine tape running down a ruled column; totals as double rules |
| flyer-wall | a strip of gaffer tape; staples in the plaster at each section |
| gallery | a section-cut marker on a dimension line; level markers |
| field-guide | a painted trail blaze on a dashed trail; summits at waypoints |
| civic | "you are here" on the route line; stops at sections |
| floodlit | a lane of the running track; the marker runs, the 100m marks are sections, the finish line lights amber |
| seamless | a roll of paper on its bar; the core runs down and the paper it lets out is what you have read; tape at sections |
| window-seat | the line: the train runs it, the stops fill as you pass them, the terminus at the end |

A new style writes its own skin from the same hooks: `--rail-progress` (0 to 1), `--rail-thumb-y`, `--rail-thumb-h`, `--rail-thumb-size` (set it for a fixed-size marker), `--rail-swing` (with `follow: 'spring'`), `.rail-mark.past`, and `[data-active]`, `[data-drag]`, `[data-at-end]` on the rail.
