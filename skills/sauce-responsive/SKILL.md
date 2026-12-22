---
name: sauce-responsive
description: Use when building or checking any web page for phones, tablets and desktops - breakpoints, fluid type, touch targets, images that shift or look soft, sideways scroll, words that break or get cut, text over photographs, landscape phones, zoom and larger text, in every theme the site ships. Also use before calling any page done, and when something "looks off on mobile", overflows, jumps while loading, or only works with a mouse.
---

# Sauce responsive

A page is done when it holds at every width from 320 to 2560, by touch and by mouse, in each theme it ships, upright and on its side, with larger text, and while it loads. The phone is not a squeezed desktop: it gets its own composition.

## In order

1. **Compose three pages, not one.** Phone, tablet and desktop each get a layout on purpose, in the same component, with a reason for the phone's order: what a phone visitor needs first. `references/sizes.md` has the table and the method.
2. **Build it to the limits below.** `references/rules.md` has each rule with its reason; `references/patterns.md` has the CSS that survives.
3. **Check while you build.** `node scripts/sweep.mjs <url> --quick` steps a page through 24 widths in about a minute, sets the browser's text to 20px and 24px on a phone, and gives each break as a range, an element and a fix ready to paste.
4. **Check before you say done.** `node scripts/sweep.mjs <url> --all` adds the full audit and screenshots at seven widths, short and sideways phones, and resizing in place (light and dark; a one-theme site passes `--themes light`). Fix every FAIL. A WARN is wrong until you can defend it in one sentence. `references/audit.md` says how each check decides.
5. **Look.** Open the screenshots at 1440 and 390, every screen down the page, and walk `references/checklist.md`. The audit measures; it does not judge.

Both need Node 22 and a Chrome, nothing else (`--help` for the rest). Inside any browser tool, inject `scripts/audit.js` and call `await sauceAudit({ log: true })`.

## The limits

| | |
|---|---|
| Sideways scroll | none from 320 up, not for one frame, and never hidden with `overflow-x` on `html` or `body` |
| Text | 16px body on a phone, 13px for anything read, 12px for a small label, 16px in form fields |
| Headlines | two lines on a desktop, three on a phone, no split word, no lonely last word |
| Measure | 45 to 75 characters |
| Labels, names, prices | whole, on one line, at every width and with larger text |
| Contrast | 3 to 1 for large type, 4.5 for text, read against the real pixels when a picture is behind it |
| Targets | 44x44, 8px apart; grow the padding, not the drawing |
| Phone bar | the mark, the menu button, one small action at most; every desktop link still in reach |
| Fixed bars | 15% of a phone's height together |
| First screen | `100svh`: full on a desktop, whole on a phone from 375x667 up |
| Images | width, height and `sizes` on each; layout shift under 0.1 |
| Breakpoints | where the design breaks; 480, 760, 1080 and 1440 suit most pages |

## What no checker sees

- **The phone's own idea.** Nothing overflows and it is still a shrunk desktop: columns stacked in source order, the art a thumbnail, the action three screens down. Recompose it: art above the name, a table as pairs, a side rail as a strip, a hover preview as a tap.
- **What went missing.** Nothing important is hidden on a phone, and nothing is reachable only by hover.
- **The thumb.** The main action sits where a thumb rests, and a dock steps aside for the hero, the footer and any moment near the bottom.
- **The break in the phrase.** Headlines break where a reader would breathe, at each size. Cut words before you shrink type.
- **The crop.** A picture keeps its subject at every width: a phone gets its own crop or its own file, never the middle of the wide one.
- **When a moment starts.** A one-off waits until the whole object is on screen; a loop plays whenever it shows. Objects keep their physics at every size.
- **Tablet, on its side.** A 1024 layout read at arm's length by touch: no hover, no 13px table, no two-column form squeezed beside a picture.
- **The family.** `--all` warns when the first screen is laid out like your last builds (`look-alike`). Change the plan, not the paint, or waive it for a series.

## Files

| File | Read it for |
|---|---|
| `references/sizes.md` | What the menu, scrollbar, sticky parts, title and motion do at each size, and the layout method |
| `references/rules.md` | Every rule with its reason |
| `references/patterns.md` | Tested CSS for what breaks most |
| `references/audit.md` | A rule name in a report: what it measured and how to mark an exception |
| `references/checklist.md` | The last walk before shipping |

Headers, phone menus and footers: `sauce-nav-footer`. The phone's scroll line: `sauce-scrollbar`.
