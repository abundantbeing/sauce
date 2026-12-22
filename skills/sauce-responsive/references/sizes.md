# Each size is its own design

Design the phone, the tablet and the desktop each on purpose, then check each. A shrunk desktop fails even when nothing overflows.

| | Phone (to 759px) | Tablet (760 to 1079px) | Desktop (1080px up) |
|---|---|---|---|
| Navigation | mark and menu button, the menu an animated sheet; buy actions in a bottom dock | mark, menu, at most one small action | the full bar or the style's own pattern |
| Scrollbar | the style's slim phone line, shown while scrolling | the phone line on touch, the rail with a fine pointer | the style's full rail |
| Sticky | only a slim bar (a clock, a tab strip); tall sticky panels become plain blocks | side panels only if the column beside them is at least 60% of the width | side panels and pinned art |
| Hero title | fitted to the width minus its ring of clearance, three lines at most | fitted with a 40px ring | the style's full scale |
| Decoration | larger on screen, fewer pieces, all inside the column | inside the page with the gutter | may cross columns, never the page edge |
| Scroll motion | from the object's own box, in shorter runs, since a phone scrolls faster | as the phone | as designed, still from the object's box |
| Measure | 30 to 40 characters for display text | 45 to 65 characters | 45 to 75 characters |

## The method

- **Intrinsic first.** `grid-template-columns: repeat(auto-fit, minmax(min(100%, 18rem), 1fr))`, `clamp()` spacing, `min()` widths.
- **Breakpoints come from the content**, where the design breaks, not from a list of devices. 480, 760, 1080 and 1440 suit most Sauce pages. A component that lives in several places uses a container query (`container-type: inline-size`).
- **Write the phone with the section.** Every multi-column section declares its phone version in the same component, with a reason for its order.
- **Compose the phone.** The hero's art may move above the headline, a table becomes a list of pairs, a side rail becomes a top strip, a hover preview becomes a tap.
