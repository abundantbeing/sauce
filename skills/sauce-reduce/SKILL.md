---
name: sauce-reduce
description: Use when a page, app screen or dashboard that already exists has to stop looking AI-made or templated without starting over - "clean this up", "de-AI this", "polish my vibecoded app" - or for a review of a screen with no edits, for measuring how templated a page is, and for filming a redesign. Works from code, a link or a screenshot.
---

# Sauce reduce

To reduce a sauce is to boil off the water until what is left tastes of what went in. Everything that does no job goes (glows, gradient text, emoji, filler, loops, a pile of buttons), and what only this product has is turned up. The product, its content and its sections stay.

`sauce` builds from a brief; this starts from a screen that exists. When there is nothing worth keeping and the person wants a whole new site, offer `sauce` and ask first.

**Only a review?** Make a proof sheet: Keep, Change and Unverified, each decision with its source and a check somebody else can repeat, and the original left alone. `references/proof-sheet.md`, `scripts/proof-sheet.mjs`.

## The run

1. **Get the screen.** Run the code that draws it. Only a link: `reduce.mjs save <url> work/original.html`. Only a screenshot: rebuild it as one file at its real size first.
2. **Taste it.**
   ```bash
   node scripts/reduce.mjs check http://localhost:3000/ --as 0-before --inventory "kiln,cone 6,glaze,shelf"
   ```
   It measures the tells, outlines each in red on a copy, and counts how much of the subject shows on the first screen. Then read the picture yourself.
3. **Choose the depth and say it.** **Thick:** tells everywhere, the subject nowhere; the full reduction. **Thin:** a designed screen with a handful of tells; fix those only. **Already good:** say so, offer three refinements at most, and stop. Never change a good screen to make it different.
4. **Say the note in five lines and go on:** what it keeps, the idea, where the decisions come from (a Sauce style, or the brand's own system), the moment, the signature.
5. **Reduce in passes, each across the whole screen:** words, rhythm, colour, type, marks, surface, layout, moment, motion. `references/passes.md` has the values. `check --as <n>-<pass>` after each.
6. **Check** (below), then **film it** if they want to show it: `reduce.mjs film work/original.html src/new.html --name "Kiln Log"`. `references/film.md`.
7. **Report:** the depth, the note, a line a pass, the count before and after, every claim that needs confirming, every placeholder you replaced.

`references/run.md` has each step in full.

## Tells are relative to a style

A heavy display weight or a mono label is slop when nobody chose it and right when a style gives it a job. On a page with a Sauce style its tokens decide. Mark the rest on purpose: `<meta name="sauce-allow" content="tracked-caps">`, `data-sauce-allow="loop"` on one element, `data-live` on what really is live, with the reason in the report.

## Keep the product

- Never rename it, never redraw a real logo. A logo that is itself a tell gets a flat mark offered, and a question.
- Every feature, section and piece of content stays, in its order. Placeholder content may become plausible content, listed in the report.
- Never invent a number, a quote or a customer. Ask about each claim; cut what nobody can confirm.
- One trend is not replaced by another. Boiled off means gone.
- No two products get the same reduction.

## Files

| File | What it is |
|---|---|
| `scripts/reduce.mjs` | `check`, `save`, `film`, `plate`; Node 22 and Chrome, nothing to install |
| `scripts/tells.js` | the check inside a page: `await sauceTells({ log: true })` |
| `references/tells.md` | every tell, why it reads as unmade, the fix, when a style may keep it |
| `references/passes.md` | the nine passes with their values |
| `examples/before.html`, `after.html` | a vibecoded studio dashboard and its reduction |

## Check

- `check --as final`: zero FAIL, every WARN fixed or defended in a sentence, two or more things of the subject's own on the first screen.
- `sauce-responsive` at 1440 and 390 with zero FAIL.
- Before beside after: same sections, same order, same content, nothing invented.
- Cover the logo and the name. Could someone who knows the product still tell whose screen it is?
