---
name: sauce-reduce
description: Use when an existing page, app screen or dashboard has to stop looking AI-made or templated without being rebuilt from scratch - "clean this up", "make it look designed", "de-AI this", "polish my vibecoded app", "it looks like every other SaaS", a redline, an evidence-only proof sheet or design review of a screen that already exists, or a live site where all you have is a link or a screenshot. Also use to measure how templated a page is (the tells check), to check any Sauce build for slop before calling it done, and to film a redesign, the page reducing itself, as a video and stills to post.
---

# Sauce reduce

To reduce a sauce is to boil off the water until what is left tastes of what went in. A page gets the same treatment: everything that does no job (the glows, the gradient text, the emoji, the filler, the loops, the pile of buttons) is boiled off, and what only this product has is turned up until the page could not belong to anyone else. The product, its content and its sections stay. What changes is that every colour, size, word and mark is chosen.

`sauce` builds a site from a brief. `sauce-reduce` starts from a screen that already exists. When the person wants a whole new site, or the page has no idea worth keeping and they want one, hand over to `sauce` (ask first).

## Review without reducing

If asked to review or hand off a screen without changing it, make a **proof sheet** instead of running the redesign. Split the work into Keep, Change and Unverified. Tie each decision to its source and a check that a second person could repeat. A report that leaves the original alone is a complete deliverable.

Use `references/proof-sheet.md` and `scripts/proof-sheet.mjs` to make one self-contained HTML sheet. It embeds approved screenshots and requires no server, so the file still works on somebody else's computer. It does not ship with the product or replace the before-and-after plate.

## Taste before you cook

`scripts/reduce.mjs check` loads the page in headless Chrome and runs `scripts/tells.js`: a measured list of the marks a page picks up when nobody decided, from text cut out of gradients to emoji standing in for icons, numbers nobody can check and loops that never stop. It saves the first screen, a copy with every tell on it outlined in red, and a report.

```bash
node scripts/reduce.mjs check http://localhost:3000/ --as 0-before --inventory "kiln,cone 6,glaze,shelf"
```

`--inventory` takes the things only this product has (below). The check counts how many can be seen on the first screen: none is a FAIL, because with the name swapped the screen would fit a competitor. `references/tells.md` lists every tell, what it looks like and its fix. Inside any browser tool, inject `tells.js` and call `await sauceTells({ log: true })`.

**Tells are relative to a style.** A heavy display weight, a mono label or uppercase is slop when nobody chose it and right when a style uses it to do a job. On a page that loads a Sauce style, the style's tokens decide (`--display-weight`, `--display-case`, `--radius`). Mark the rest on purpose: `<meta name="sauce-allow" content="tracked-caps">` for the page, `data-sauce-allow="loop"` on one element, `data-live` on something that really is live. Give the reason in the one line that defends it in the report, not in a code comment.

## The run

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
6. **Reduce in passes, in order, across the whole screen each time** (`references/passes.md` has the values). After each pass, `check --as <n>-<pass>`. When nearly every line changes, plan the passes, then write the new screen in one go with every pass applied, and still record a check per pass if they want the plate.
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
8. **Film it,** when they want something to share or show: `reduce.mjs film` (below).
9. **Report:** the depth you chose, the note, a line or two per pass, the tell count before and after, any claim or figure that needs confirming, what you replaced as placeholder, and what is left.

Keep a run quick. Read screenshots at the start, after colour, after layout and at the end; the check between passes is cheap and does not need you to look. When art is needed, start generating it right after the note and keep reducing while it runs.

## Film it

`reduce.mjs film` shows the reduction as it happens, on the page itself, from any before and after:

```bash
node scripts/reduce.mjs film work/original.html src/new.html --name "Kiln Log"
node scripts/reduce.mjs film http://localhost:3000/old http://localhost:3000/ --format square
```

1. **Tasting.** The tells are outlined in red on the before, one rule at a time, while the count climbs.
2. **Boiling off.** The marks and every word that does not survive rise and fade, and the colour drains from the page.
3. **Reducing.** An ember line sweeps down the screen. Behind it the new surfaces appear, every word that survives glides and resizes to its new place, and the count falls to the after's.
4. **After.** The new screen holds, with its count.

It works by capturing each page three ways (as it is, as text alone, and with its text taken out) and matching the words the two pages share, so nothing has to be authored by hand and the page underneath never changes. It writes to `<out>/plate/`:

- `<format>-film.mp4`: about 8 seconds at 30 frames a second (needs ffmpeg).
- `<format>-plate.png`: the still. Wide puts the two whole screens side by side, with the count under each and a line naming what boiled off. Square and tall meet at an ember seam.
- `<format>-tells.png` and `<format>-after.png`: the marked before and the finished after, for a thread.

Formats: `wide` (1920x1080, the count and the steps beside the screen; for a README, a site or a talk), `square` (1080, cropped from the left edge so a sidebar stays whole) and `tall` (1080x1350, cropped on the centre of the page; for phones). `--crop-x` moves the crop across the page. `--no-video` makes only the stills.

`reduce.mjs plate` does the same from the checks in `log.json` (its first and last), and adds `strip.png`: every pass in order with its count, so the reduction reads as a process. Label passes so they read: `--as 3-colour` shows as "Colour".

## Keep the product

- Never rename the product or redraw a real logo. When the logo is itself a tell (an emoji, a sparkle on a gradient tile), offer a flat mark in one ink or the wordmark alone, and ask.
- Keep every feature, section and piece of content, in the order it came. Placeholder content (lorem, `$123,456`, a fake chart) may become plausible content; list each one in the report.
- Never invent a number, quote, customer or claim. Ask about every claim the check flags; cut it if nobody can confirm it.
- Do not replace one trend with another (glass with grain, neon with bento, gradients with noise). Boiled off means gone.
- Do not give every product the same reduction. The idea and the house choose the tint, the type and the moment, not habit.

## Files

| File | What it is |
|---|---|
| `scripts/tells.js` | The in-page check: every tell with where it lives, style-aware, plus the inventory test |
| `scripts/reduce.mjs` | `check`, `save`, `film` and `plate`, in headless Chrome over the DevTools protocol; Node 22+, nothing to install |
| `references/tells.md` | Every tell: what it looks like, why it reads as unmade, the fix, and when a style may keep it |
| `references/passes.md` | The nine passes with their rules and values |
| `examples/before.html`, `examples/after.html` | A vibecoded studio dashboard (134 tells) and its reduction (0); `examples/README.md` gives the idea, world and signature; the type is self-hosted in `examples/fonts` (SIL Open Font License) |

## Check

- `check --as final`: zero FAIL; each WARN fixed or defended in one sentence.
- The inventory shows on the first screen (two or more items).
- `sauce-responsive` sweep at 1440 and 390 with zero FAIL.
- Before and after side by side: same sections, same order, same content, nothing invented.
- Cover the logo and the name: could someone who knows the product still tell whose screen it is? If not, push the idea harder in the words, the moment and the signature.
