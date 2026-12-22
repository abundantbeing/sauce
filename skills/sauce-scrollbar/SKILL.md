---
name: sauce-scrollbar
description: Use on every page that is built, redesigned or reviewed - each scroll surface gets a scrollbar drawn for the site (the page, code, tables, menus, dialogs, horizontal strips, phones). Also when a page shows the grey system bar, a row has no sign that it scrolls, or someone wants a reading progress bar, a minimap or a chapter indicator.
---

# Sauce scrollbars

The scrollbar is on screen for the whole visit, so it is drawn like the header and the footer: from this site's own idea. Native scrolling stays in charge (wheel, keys, touch, find in page, anchors); the bar only draws it and adds what a plain one cannot.

## The surfaces

| Surface | Treatment | Kit |
|---|---|---|
| The page | A bar drawn for this site: a small object on a track, a mark at each section | `initRail({ marker, skin })`, `skins.css` |
| Code, tables, panels, menus, dialogs, fields | A thin bar, the page's ink on its tone step | `scrollbar.css` |
| Horizontal strips | The system bar hidden, a track under the strip, fades at the ends | `initStrip(el)` on `[data-scroll="strip"]` |
| Phones | A slim line and a small head, 16px across at most, shown while scrolling | automatic |
| Forced colours, print | The system bar, or none | automatic |

## Use

```html
<link rel="stylesheet" href="kit/scrollbar.css">
<link rel="stylesheet" href="kit/skins.css">
<section data-rail-label="Menu"> ... </section>
<div data-scroll="strip"> ... </div>
<script type="module">
  import { initRail, initStrip } from './kit/rail.js';
  initRail({ marker: '<svg viewBox="0 0 24 24">...</svg>', roll: true });
  document.querySelectorAll('[data-scroll="strip"]').forEach(initStrip);
</script>
```

`marker` is the site's own object: the smallest real thing in the client's world that could travel down a track and be grabbed (a bean, a bobbin, a fishing float, a ticket stub), 18 to 30px, with one detail that names it. Two sites in a row never share one. `skin: '<style id>'` gives a library style's bar, which belongs to that style.

Six other page types draw the scroll differently (`line`, `segments`, `fill`, `map`, `dial`, `walker`): `initScrollbar({ type })` from `kit/types.js`. Pick one when the idea wants it. `references/types.md` has them, the skins and how to write one; every option is in [kit/README.md](kit/README.md). Gallery: `/skills/sauce-scrollbar/examples/gallery.html`.

## Rules

1. Every surface that scrolls is drawn. No grey system bar, except under forced colours.
2. One page bar, never two. No hijacked wheel, no added inertia. The bar is `aria-hidden`.
3. The native bar hides only while the script runs (`html.has-rail`).
4. The bar and the header never share space (`--rail-reserve`, `--nav-extra`).
5. Grab areas are 44px. On phones it hides when idle and lets every touch through.
6. The tag shows the section and how far, and only while a hand is on the bar.
7. Reduced motion: no easing, no swing.
8. The marker keeps its size (40 to 72px long at most), whatever the page's length.
9. An inner panel says that it scrolls: a fade, and a count of what is below.
10. Marks sit level and share one centre line at every width.
11. The bar takes the colours of the section beside it.
12. Each screen size gets its own bar, designed, not shrunk.

The numbers and the audit's names for each are in `references/rules.md`.

## Check

At 1440 and 390 in each theme it ships: while scrolling, while dragging, over every ground, at the very end of the page. `sauce-responsive` fails `phone-scrollbar`, `over-nav` and `thumb-centre`.
