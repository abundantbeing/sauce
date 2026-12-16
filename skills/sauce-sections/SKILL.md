---
name: sauce-sections
description: Use when building, redesigning or reviewing the sections of a web page between the hero and the footer - service and offer lists, feature sections, card rows, work and case lists, pricing, FAQs, calculators and tools, carousels, stacks and accordions, and the hand-off from a scroll scene into the next section. Also use when a section feels like too much to take in, looks slapped together, has no clear job, leaves a screen of bare background after an animation, has pictures or icons hanging off card edges, or plays an effect over its own text.
---

# Sauce sections

Between the hero and the footer a page is a run of sections, and that is where most pages fall apart: two columns, a side panel and a list stacked into one block; an effect playing over the text someone is reading; a screen of empty colour after a scroll scene; a picture hanging over a card edge for no reason. A Sauce section is one object with one job, read at a glance, with its detail one tap away.

## The section test

Before building a section, write one line: what it is for and what the visitor does with it. "The six things we build; each one opens to what is inside and links to its page." If the line will not come, or the owner asks what the section is even for, the section is not ready: give it a job or cut it. Then hold every section to these, in order.

1. **One job.** It answers the one question the visitor has at that point of the page: what do you do, show me, what does it cost, can I trust you, how do I start. A section that answers two is two sections, or one too many.
2. **One object.** It reads as one composed thing from the style's world: a stack, a strip, a receipt, a shelf, a timetable, a stage. Not two columns plus a panel plus a list plus a legend. If the eye has three places to start, it has none.
3. **A glance, then a tap.** At rest it shows the names and one action. The detail (the description, what is included, the fine print) waits one tap away, in place: rows that open, a sheet, a card that turns over. Long reading belongs on the item's own page.
4. **It fits its screen.** A section's resting state fits one desktop screen, or scrolls for a reason. A tool or calculator fits one screen at 1440x900 and 1280x720; on a phone it docks its answer along the bottom and opens the detail in a sheet.
5. **Nothing floats for no reason.** Pictures, icons and decoration sit inside their container: clipped by it, aligned to its grid, clear of its words. Never hanging over a card edge, sitting in the gap between cards, or scattered at random angles to fill space. Whatever crosses a boundary does it on purpose (a product photo breaking out of its frame) and never covers text. If a picture has no reason to be there, it goes.
6. **Effects never cover what is being read.** A dither, wipe, print or veil plays on the way in and on the way out, inside its own window, in the colours of what is arriving. The card in the middle of the screen, the one being read, is never dithered, and a transition never runs through the text under a card.
7. **No blank screens.** When a scroll scene lets go (a pinned stage, a dithered veil, a wipe), the next section's heading is already on screen. A full screen of bare background between two sections is a bug, on desktop and on phones. More than about 40 percent of a screen of plain ground between sections is a hole too (`references/rhythm.md` has the gaps and the ways to close a void).
8. **No price unless the section is about price.** A services overview, a work list and a hero carry no prices. Prices live in one pricing section or page, each with what it includes. A lone "From $6,500" in a menu reads as a filter, not an offer.
9. **No counters, no numbering.** No "04 of 08", no 01 / 02 on cards (house rule 3). Position, a progress tick and the content itself say where you are.
10. **Every word earns its place.** One heading, one supporting sentence, then the object. No intro paragraph that repeats the heading, no instructions for the interface ("click a card to learn more"): if a control needs explaining, redesign the control (item 12).
11. **The page changes ground.** A page is never one colour from top to bottom. Across it, sections take at least three grounds from the style's own palette: its ground, a step darker or lighter (black, paper, a light band), and one band of its strongest colour for the section the page most wants remembered (the set-up, the offer, the close). That colour is one the page already wears: the accent of its buttons and its mark, or a colour of the product itself. A band is never a new hue brought in to make a change; a colour that appears in one section and nowhere else reads as a mistake, not a choice. Before keeping a band, hold it against the mark, the buttons and the moments on it: if it fights them, it goes. Moments and cards keep their own surfaces on every ground, so the product reads the same on each. The footer closes on a ground of its own.
12. **A tool shows it is a tool.** Anything a visitor can move (a slider, tabs, a dial, a picker, something to drag) looks operable before it is touched and proves it when it arrives: a handle with a grip and room to travel, tabs drawn as a row of choices with the chosen one marked, a cursor that changes over it, and one nudge the first time the section comes into view (the handle slides a little way and back, the next tab lights for a beat), never again on that visit and never under reduced motion. The verb sits on the control itself, in the world's words ("Slide to their age"), not in a paragraph about the interface. It starts on a real answer, so a visitor who never touches it still leaves with one. A feature someone could scroll past without knowing it moves is a feature they never saw.
13. **Dense data reads in ten seconds.** A timetable, schedule, menu or comparison shows the answer the visitor came for first (today, their level, the next free place) and folds the rest behind a switch or a tap: one day or one level at a time, never the whole week at once. Its cells sit on one grid with equal rows, so a longer day never pushes the others out of line; the extra goes behind a "3 more" that opens in place. Each slot carries one short status (Full, 2 places, Waiting list) on one line at every width. Two labels stacked in one cell, a word that wraps into its neighbour, or one column running longer than the rest fails. If a stranger cannot say what the section tells them within ten seconds, cut it down until they can.
14. **The short side sticks.** When one column of a section runs much longer than the other (questions beside their heading, a booking form beside what is being booked, a long list beside its picture), the short side stays in view under the header (`data-stick`, `sauce-nav-footer`) for the length of the long one, so the section reads as one object all the way down. Once a page does this, it does it everywhere the shape repeats: a sticky FAQ followed by a form that scrolls alone reads as an oversight. On a phone the columns stack, and a form's summary (what, when, the price) docks above its submit button instead.

## Patterns that pass

| Instead of | Build |
|---|---|
| A list beside a big panel that shows the hovered item | One stack of rows or layers that open in place (`kit/expand.js`), one open at a time |
| A grid of identical icon cards | One object from the style's world (a stack, a receipt, a shelf, a timetable) holding the items |
| A carousel with arrows and an "of 08" counter | Autoplay that moves on once a run has been read, pauses off screen and for reduced motion, with the names to jump to |
| A long form of a calculator | One screen: tiles to tap on one side, the answer printed on the other; on phones the answer docked at the bottom and the detail in a sheet |
| Prices in a menu of services | The menu with names and what is inside, a link into each, prices on the pricing page |
| An icon or picture hanging off a card's corner | The picture inside the card, clipped by it, in a column of its own that the text never runs under |
| A scroll scene that ends on empty colour | The scene's last move tied to the next section's arrival, so its heading rides in right behind it |
| A row of four stat tiles with big numbers | Figures that prove something: each number set inside what it measures (a bar with its usual range and its target, a line against the plan), the value written in the bar, one dataset at a time with tabs when there are several, built in layers as it arrives (the range, then the fill, then the value). Real figures only; invented percentages read as filler |
| Tabs that cut hard from one panel to the next | Tabs whose change replays: the old content fades out (about 140ms), the new one is swapped in while hidden and builds again by role, the marker under the tab grows from where it starts, the panel is a polite live region, and the arrow keys move between tabs. The panel keeps its height so nothing below it jumps |
| An inner panel that scrolls with no sign that it does | Edge fades where there is more, a count of what is below ("6 more lines"), and the style's thin bar (`sauce-scrollbar`) |
| A long form that scrolls on past its own heading | The form beside a sticky column that holds what is being booked, the price and what happens next; on phones that summary docks above the submit |
| A week of every class in every slot | One day or one level at a time with a switch, slots on one grid with equal rows, one short status per slot, the rest of a long day behind "3 more" |
| A slider or a row of tabs that reads as decoration | A handle with a grip, tabs drawn as choices, the verb on the control, one nudge on first arrival, and a real answer showing before anyone touches it |

`references/patterns.md` has tested code for each. `references/rhythm.md` covers the frame, the anchor lines, the voids and the gaps between sections.

## The kit

`kit/expand.css` and `kit/expand.js`, no dependencies: rows, cards or layers that open in place. Every option is in [kit/README.md](kit/README.md).

```html
<link rel="stylesheet" href="kit/expand.css">
<ul class="xp-stack" data-expand="one">  <!-- "one": opening an item closes the others -->
  <li class="xp" id="brand" style="--tone: #e9d8f2; z-index: 1">
    <div class="xp__card">
      <!-- markup says expanded: without the script every panel is open -->
      <button class="xp__head" type="button" aria-expanded="true" aria-controls="p-brand">
        <span class="xp__name">Brand</span><span class="xp__mark" aria-hidden="true"></span>
      </button>
      <div class="xp__panel" id="p-brand"><div class="xp__inner"> ... </div></div>
    </div>
  </li>
</ul>
<script type="module">
  import { initExpand } from './kit/expand.js';
  document.querySelectorAll('[data-expand]').forEach((el) => initExpand(el));
</script>
```

Two looks come with it: `xp-rows` (a ruled list, for questions and details) and `xp-stack` (layers that overlap into one pile, each a tone deeper). The script keeps `aria-expanded` and `inert` in step, folds the height with `grid-template-rows` so no height is ever measured, opens on tap, click, Enter and Space, opens the item a link points at (`#brand`), keeps the tapped row under the finger while a panel above it folds away, honours reduced motion, and leaves every panel open and readable when it does not run. Demo: serve the repository root and open `/skills/sauce-sections/examples/stack.html` (add `?nojs` to see the page without the script).

## Check

- Say each section's job in one line. Then read the page top to bottom as a visitor: on every screen, is there one place to start?
- At 1440 and 390, at rest: every section's resting state fits its screen or scrolls for a reason. Open one item in each and close it again, by touch, by mouse and from the keyboard.
- Scroll slowly through every scroll scene into the section after it, at both widths. A frame of bare background where the next heading should be fails.
- Look at every icon and picture near an edge: inside its container and clear of the words, or crossing it on purpose.
- Search the copy for currency signs outside the pricing section, and for "of 0" counters.
- Find every two-column section whose sides differ a lot in length, the FAQ and the booking form first: the short side sticks under the header all the way down the long one.
- Read every cell of each timetable, schedule and comparison at 1440, 1280 and 390: one line per status, nothing overlapping, rows lined up, and a stranger can say what it tells them in ten seconds.
- Scroll the page at reading speed without touching anything: every slider, tab row and dial shows that it moves, and its section still gave an answer.
