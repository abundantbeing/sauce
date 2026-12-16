---
name: sauce-scrollbar
description: Use on every website or page that is built, redesigned or reviewed - every Sauce site ships branded scrollbars on every scroll surface (the page, code blocks, tables, menus, dialogs, panels, horizontal strips and carousels, phones). Also use when a page shows the grey system scrollbar, when a horizontal row has no visible scroll affordance, or when someone asks for a custom scrollbar, a reading progress bar, a scroll minimap, a chapter or section indicator, or a scroll dial.
---

# Sauce scrollbars

The scrollbar is on screen the whole time someone reads, so on a Sauce site it is branded like the header and the footer: every scroll surface, every time. The page gets a rail drawn from the style's world (a plug lowered on a cable, a drill head pulling a conduit, a moon that waxes as you read). Everything else that scrolls gets the style's ink on its tone step. Native scrolling always stays in charge: wheel, keys, touch, find in page and anchors work as usual; the rail draws the scroll and adds what a plain bar cannot.

## The surfaces

| Surface | Treatment | Kit |
|---|---|---|
| The page | The style's rail: a draggable marker, a click-to-jump track, a mark at each section, a tag naming the section you are in with the percentage read, and an end piece | `initRail({ skin })` + `skins.css` |
| Code blocks | Thin bar in the code colours | `scrollbar.css` |
| Tables, panels, menus, dialogs, text areas | Thin bar, the style's ink on its tone step | `scrollbar.css` |
| Horizontal strips, carousels, wide galleries | The system bar hidden, a branded track under the strip with a draggable thumb; edges marked `data-start` / `data-end` for fades or arrows | `initStrip(el)` on `[data-scroll="strip"]` |
| Phones and touch | The rail turns into its phone form: a 1px track line with a 3px progress line and a small head, or the site's marker riding the line, 16px across at most, shown while scrolling, keeping a 44px grab area | automatic; tune with `phone` and `--rail-phone-*` |
| High contrast (forced colours) | System scrollbars come back | automatic |
| Print | No rail | automatic |

## Use

```html
<link rel="stylesheet" href="kit/scrollbar.css">
<link rel="stylesheet" href="kit/skins.css">
<section data-rail-label="Menu"> ... </section>          <!-- each section that gets a mark -->
<div data-scroll="strip"> ... </div>                     <!-- a horizontal row -->
<script type="module">
  import { initRail, initStrip } from './kit/rail.js';
  initRail({ skin: 'menu-card' });                       // the style id
  document.querySelectorAll('[data-scroll="strip"]').forEach(initStrip);
</script>
```

Options: `marks` (selector, default `[data-rail-label]`; the label falls back to the section's first heading), `follow` (`ease`, `spring` for a marker that swings like a weight on a cable, `none`), `parts` (extra elements a skin needs), `idle` (ms before the phone rail hides), `marker` (SVG markup you write, never visitor input, drawn in `currentColor` and centred in its box: the site's own small object as the marker, which turns to the accent under the hand), `roll` (the marker turns as it travels, like a bean, a coin or a wheel rolling down the track). `tint` (default on: the rail takes the colours of the section beside it, so a dark band gets a light rail; `false` keeps the page's colours). `phone` (`'marker'`, the default when a marker is set, keeps the marker on the phone line; `'line'` shows the line and its head only). `rail.skin(id)` switches skins with the theme or style. The rail finds a fixed `[data-nav]` header by itself and starts under it, following it as it hides and returns. Every option of every file in the kit is in [kit/README.md](kit/README.md).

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

## Rules

1. Every surface that scrolls is branded. No grey system bar anywhere on a Sauce page, except in high-contrast mode where the system bar is the accessible choice.
2. One page scrollbar per page: the rail or one of the types, never two. Scrolling stays native. The rail is `aria-hidden` and adds to the native behaviour; it never replaces wheel, keyboard or touch scrolling, never hijacks scroll speed, never adds inertia.
3. The page rail hides the native page scrollbar only while the rail is running (`html.has-rail`), so a failed script never leaves a page with no scrollbar.
4. The rail and the header never share space. On a mouse screen the header gives up the rail's column, exactly as a native scrollbar does: the rail runs the full height and the header stops short of it (`--rail-reserve`, applied by `nav.css`; `initRail({ lane: false })` turns it off). On phones the rail is a thin overlay that starts below the header, below anything the header hangs under itself (set `--nav-extra` on the header for a crimp or a torn edge), and follows it as it hides and returns. Automatic with `[data-nav]`; pass `header: '<selector>'` otherwise, or set `--rail-top`. Its tag and marker never overlap the header or the menu: on a mouse screen the tag, which sticks out to the left of the rail, never rises above the header's bottom edge (`--tag-floor`), and the `sauce-responsive` audit fails any floating piece drawn on the header's links or buttons (`over-nav`, checked again by the sweep with the pointer on the right edge).
5. Grab areas are 44px; the drawn marker can be smaller. On phones the edge types hide when idle and let every touch through to native scrolling; once you scroll they can be grabbed.
6. The tag earns its place. It shows real information (the section you are in and how far through the page you are), and only while a hand is on the bar: hovering or dragging. It never flashes up on load or on an ordinary scroll, where it would sit over the page someone is reading.
7. Reduced motion: the marker jumps to its place, no easing, no swing; jumps from the track scroll instantly.
8. The marker has a set size, about 40 to 72px, drawn as an object from the style's world (`--rail-thumb-size`). A thumb stretched to the share of the page in view reads as a long dark bar down the edge on a short page and a sliver on a long one.
9. An inner panel whose bar is thin or hidden says that it scrolls: an edge fade where there is more, and a count of what is below ("6 more lines") under it. A cut-off panel with no sign looks finished. Code: `sauce-sections`, "Inner scroll areas that say they scroll".
10. Check it at 1440 and 390 in each theme the site ships, while scrolling, while dragging and at the end of the page.
11. Marks and markers sit level. A circle, a strip of tape or a tick slanted by a few degrees reads as a mistake at 20 pixels, not as a hand. Physics may swing a marker (`--rail-swing`), a drawing may use right angles or eighths of a turn, and a rolling marker turns as a whole; nothing rests at a slant. The repo check `rail-level` fails a slanted mark in the kit.
12. The marker is the site's own small object, not the skin's by default. Find the smallest real thing in the client's world that could travel down a track and be grabbed: a coffee bean, a seed, a pebble, a bobbin, a bead, a ticket stub, a chess pawn, a fishing float, a bolt, a pill of solder, a bus token, a pressed flower. Draw it at 18 to 30 pixels with one detail that names it (the bean's crease, the bobbin's thread), and pass it as `marker`. Two sites in a row never share a marker.
13. The rail takes the colours of the section it sits beside when the page changes ground section by section: its ink, track and marker read the same tokens as the section, so it never sits as a dark bar on a dark section or a pale one on a pale section.
14. Each screen size gets its own bar, designed, not shrunk. Desktop with a fine pointer: the style's full rail. Phones and touch tablets: the phone form, a slim line 16px across at most (the `sauce-responsive` audit fails anything wider and the system bar, `phone-scrollbar`). Make the phone line belong to the style through its tokens: `--rail-phone-track` (the line: a dashed film edge, a stitched seam, a dotted route), `--rail-phone-ink` (the progress line), `--rail-phone-head`, `--rail-phone-head-w` and `--rail-phone-head-h` (the head's shape: a knob, a diamond, a cut tab), `--rail-phone-size` (the grab length). Never set a phone back to the system bar.
15. One centre line. The track, the progress line, the thumb and anything drawn on it share the bar's centre line at every width, placed from the middle (`left: calc(50% - w / 2)`), never from an edge offset that only holds at one width. A drawn thumb turns about its own centre. The audit measures the pieces and fails with `thumb-centre`.
