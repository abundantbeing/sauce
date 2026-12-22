---
name: sauce-critique
description: Use when a website or landing page is built, redesigned or about to ship and needs judging rather than checking. Triggers on "is this good", "make it less AI", "critique this page", "does it look templated", "polish it", or a review of screenshots or source. Scans source for house-rule breaks and generated-page tells, scores the render like a juror with caps, and runs the fix loop (top three problems, re-render, look again). Run it after sauce-responsive and sauce-speed have passed, since this skill judges what they cannot measure.
---

# Sauce critique

The other skills build a page and measure it. The sweep says a box overflows. It cannot say that every section looks like the one before it, that the idea would fit a competitor, or that the first screen is a headline fighting a picture. This skill judges the page. It judges the screenshots, not the code: the code was written with intentions, and the pictures only show what is there.

## The run

1. **Scan the source.** `node scripts/slop.mjs <site folder>`. FAIL lines break a house rule and get fixed. WARN lines are tells: fix them, or defend each one in a sentence. It reads the code, the numbers and the words (a turn of phrase used twice is a `copy-` WARN, with what to write instead). `--list` prints every rule. It reads files only, so it is a floor, not a verdict. If the build was dealt, run `node ../sauce/scripts/deal.mjs check` too: a WARN there means this site sits too close to a recent one, and it caps creativity (`references/critique.md`). When `.sauce/build.json` lists the brief's asks, the scan also holds the page to them: each ask needs an element marked `data-ask="<id>"` (the id is the ask's words in lower case joined by hyphens, or its own `id`), and an ask to hear, see, try, book or compare fails when that element holds only words. `node scripts/brief.mjs <pages>` runs that part alone.
2. **Render it.** `skills/sauce-responsive/scripts/sweep.mjs` at 1440 and 390, in each theme the site ships. Zero FAIL first. Then open the screenshots and read every screen down the page, not only the first.
3. **Read it like a juror.** Make the sixteen passes in `references/critique.md` one at a time, on the pictures. Then ask the nine questions of the quality bar (`sauce/references/quality.md`) of the same screenshots; the first no is the first fix. Write the critique in that file's shape.
4. **Score, then apply the caps.** Four criteria, weighted. The caps override the arithmetic: a house-rule break holds the total down and a missing idea holds creativity down, whatever the sum says. They ask for substance made for the subject, never for a number of pictures.
5. **Fix the top three, in order.** The idea first, then hierarchy, composition, type, art, colour, detail, motion. Write each fix as values, from and to, before touching the code: "the subject from 48 to 64 percent of the screen's height, its centre from 0.5 to 0.62 of the width", "the name's tracking from -0.01em to -0.045em", "the exit from 600ms to 300ms on the leaving ease"; never "bigger", "tighter" or "snappier". Change the build spec to the new values too, so the next round starts from them. Re-render, look again. Three rounds at most. A round that finds nothing a stranger would notice is the stop.
6. **Polish last.** `references/polish.md` covers states, alignment, browser surfaces, copy and the code clean-up. Polish refines a finished design. It never replaces the idea.

When a round says the page is flat, loud or busy, use one of the steering moves in `references/polish.md` (more heat, less heat, boil down) on the named part only. Everything else stays as it is.

## Rules for judging

- If a problem is visible in a screenshot, it is real. Name it the way a designer would to a colleague: "the supporting line starts 40px left of the headline", not "could be more polished".
- Walk the page three ways: a stranger on a phone in a hurry, a buyer comparing it with a competitor, and someone who only uses the keyboard. Each one finds a different first problem.
- A critique with no screenshots is a code review. Say which screens you saw.
- Severity: **P0** blocks the task or breaks a house rule in plain view. **P1** causes real difficulty. **P2** annoys, with a workaround. **P3** is polish. Keep the P3 list short, or it buries the rest.

## Files

| File | Read it when |
| --- | --- |
| `scripts/slop.mjs` | Step 1, and after every fix. `--json` for a report, `--only` to run one rule. |
| `scripts/brief.mjs` | The brief-fit part of step 1 on its own: every ask placed, and in its medium. |
| `scripts/*.test.mjs` | Changing a rule. From the repository root: `node --test "skills/sauce-critique/scripts/*.test.mjs"` |
| `references/critique.md` | Steps 3 to 5: the sixteen passes, the score, the caps, the fix order and the report shape. |
| `references/polish.md` | Step 6, and when a round asks for more heat, less heat or a boil down. |
