# The run, in full

1. **Get the screen.** Find the code that renders it and run it. Judge what people see, not only the code.
   - **Only a link:** `reduce.mjs save <url> work/original.html` keeps an editable copy of the rendered page (scripts removed, runtime styles kept, a `<base>` so assets load) and `original.live.png` beside it. Render the copy, compare it with the live screenshot, and describe anything script-drawn that did not survive.
   - **Only a screenshot:** rebuild it as one static HTML file at its real size, matching it closely, and check the two side by side before going on. That file is the original.
   - Either way the result is a redesigned page in code for whoever owns the real site; say so in the report.
2. **Taste it.** `check --as 0-before`, then read the screenshot and the marked copy yourself. The check measures; it does not judge.
3. **Inventory.** Eight to twelve things only this product has: its name and what it means, its objects, its numbers, its place, its rituals (`sauce/references/idea.md`). Run the check again with `--inventory`.
4. **Decide how much to change.** Read the report honestly, then choose one depth and say which:
   - **Thick:** tells across colour, type, marks and copy, and an inventory that does not show. The full reduction below.
   - **Thin:** a designed screen with a handful of tells. Fix only those. Keep its palette, type, layout and visuals; bigger ideas go in the report as suggestions, not changes.
   - **Already good:** no FAIL, a few defensible WARN, the inventory shows. Say so plainly, offer at most three refinements with exact values, and stop unless they say yes. Never change a good screen to make it different.
   - **No base:** the tells are fixable but there is nothing to keep and the person wants more than a clean-up. Offer `sauce` instead.
5. **Write the reduction note.** Five short lines, shown with the tell count as you start:
   - **Keeps:** the content, sections and order, the real brand assets, the features.
   - **Idea:** one sentence tying an inventory item to the product's world. ("A firing is read the way a potter reads it, by the curve and by the cones bending.")
   - **House:** where the decisions come from. The closest Sauce style (its type pairing, palette proportions and motion language, not its whole costume), or the brand's own system when it has a real one.
   - **Moment:** the one or two places that get the richness: a chart drawn with care, a real object, a piece of art, a live reading.
   - **Signature:** one small detail only this product would have, used wherever it belongs and nowhere else.

   Then go straight on: the note is said, not put up for approval, and the person judges the reduced screen. Stop for an answer only when they asked to see the note first.
6. **Reduce in passes, in order, across the whole screen each time** (`passes.md` has the values). After each pass, `check --as <n>-<pass>`. When nearly every line changes, plan the passes, then write the new screen in one go with every pass applied, and still record a check per pass if they want the plate.
   1. **Words.** First, because the length of a headline decides its size and the words show what the product really is.
   2. **Rhythm.** Spacing on one scale; same things the same size; groups by distance.
   3. **Colour.** One ground and its tone steps, three inks, one accent spent where it means something.
   4. **Type.** Families from the house, a short scale, weight used rarely, figures that line up.
   5. **Marks.** Emoji to one icon set, badges, counts, status, the logo, the signature.
   6. **Surface.** Radius by size, rules instead of shadows, no glass, no glow.
   7. **Layout.** The same sections in the same order, composed: one primary action, one thing that leads.
   8. **Moment.** The rich thing from the note: built in code, drawn with `sauce-imagegen`, or staged with `sauce-stage`.
   9. **Motion.** Last, so it fits a screen that already works: `sauce-motion`.
7. **Check.** `check --as final` with zero FAIL and every WARN fixed or defended in one line; the inventory shows on the first screen; `sauce-responsive` at 1440 and 390 with zero FAIL; and a side-by-side read of before and after: every piece of content that was there is still there.
8. **Film it,** when they want something to share or show: `reduce.mjs film` (`film.md`).
9. **Report:** the depth you chose, the note, a line or two per pass, the tell count before and after, any claim or figure that needs confirming, what you replaced as placeholder, and what is left.

Keep a run quick. Read screenshots at the start, after colour, after layout and at the end; the check between passes is cheap and does not need you to look. When art is needed, start generating it right after the note and keep reducing while it runs.
