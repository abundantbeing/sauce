---
name: sauce-app
description: Use when designing, building or reviewing the inside of a product - dashboards, web apps, admin panels, consoles, internal tools, settings, tables, forms, charts and every state of a screen - or when an app looks generic, cluttered, rainbow-coloured, or like a row of number cards over two charts and a sidebar.
---

# Sauce app

A website is read once. An app is used for hours, by the same person, to get work done, so the idea moves: the chrome goes quiet, and the idea lives in the data and in one signature only this product has. Everything else gets out of the way.

## The run

1. **Name the work.** One line for each screen: who opens it, the first thing they want to know, what they do next.
2. **Deal the opening.** `node ../sauce/scripts/deal.mjs --brief "<one line>"` (add `--kind dashboard` or `app` when the line does not say so) gives a ground, a style, a voice and one of nineteen openings, each a question a working day starts with, weighted by the trade. The question decides the screen. Read [references/openings.md](references/openings.md) before you draw a dashboard.
3. **Inventory the data.** The real objects, units, ranges, what changes live, what can be empty, what can fail. Never `123,456`.
4. **Draw the lead from the trade.** The subject's own picture carries the answer: a shelf that empties, a ship that leans, a house with its lights on. Say the lead and the signature in a line, and keep building.
5. **Leave out what a tool has no use for:** a footer, a share card, a page rail, a second screen. Its scrolling panes still get the inner scrollbars, its tab still gets a mark, and every other house rule holds.
6. **Plan it** in `.sauce/spec.md` (`sauce/references/spec.md`, "For an app or a dashboard"), then build the shell, the lead, the rest.
7. **Design every state,** then check.

## Rules

1. **The heading is the answer.** "Three of these will not last until Friday", never "Inventory overview". It is rewritten when the data changes.
2. **One thing leads,** clearly the biggest. What supports it is smaller and different in kind, never a second chart of the same size.
3. **Never the board everybody ships:** a row of number cards, two charts, a table, a sidebar. If the screen would fit any company, it is not designed yet.
4. **The act sits beside the finding.** A late stop has its fix next to it, says what the fix does, and can be taken back. Undo beats "are you sure".
5. **Quiet chrome, loud data.** Colour is spent on the reading that matters now and on the one action. Several hues only when the things really are different kinds.
6. **Say how sure you are.** A guess is drawn as a guess (a cone, a dashed line, "likely"), a missing reading as missing, a change inside the usual wobble as no change.
7. **Figures.** A label, a number, what it is compared with. One format for a unit. Tabular figures on the numbers that change or line up, not on the page.
8. **The chart comes from the question,** labelled on the drawing, readable without hover, with its table for screen readers. `references/patterns.md` has the chooser.
9. **Tables and forms do the reading for you.** Text left, figures right, a sticky head, one row height; labels above fields, errors under them, one primary action at the end.
10. **Every state is designed:** first use, loading, nothing to do, partial, error, stale, no permission, one row, a thousand, the longest name.
11. **Keyboard first.** Focus always visible, arrow keys in lists and charts, `⌘K` past a few screens, the shortcut shown on the control.
12. **Motion is fast and earned:** 120 to 160ms for feedback, 200 to 240ms for panels, no entrance after the first load, loops only on live things.
13. **The phone gets its own screen.** It opens on the answer and the act; the drawing turns, narrows or becomes a list. Never a shrunk desktop.
14. **No coloured stripe down the side of a card or a row** to mark it. Use the ground, a sign, weight, or place.

## The kit

No dependencies, coloured by the page's tokens (`--bg`, `--ink`, `--accent`, `--f-data`), so the same screen takes any Sauce style. Options are in [kit/README.md](kit/README.md).

| File | Holds |
|---|---|
| `kit/app.css` | figures and deltas, panels, tables, status, keycaps, empty states, skeletons |
| `kit/chart.js` | line, area and bars, with a live point and reference lines |
| `kit/forms.js` | eight drawings with an argument: `strips`, `causes`, `cone`, `stream`, `lanes`, `days`, `ranges`, `cohorts` |
| `kit/aside.js` | set a row aside and have every figure and the sentence follow |
| `kit/moments.css`, `kit/moments.js` | the product shown working on its own landing page |

| Read | When |
|---|---|
| [references/openings.md](references/openings.md) | any dashboard: the nineteen openings, what makes one work, how to draw the lead |
| [references/patterns.md](references/patterns.md) | shell sizes, the chart chooser, tables, forms, feedback, motion, the states checklist |
| [references/moments.md](references/moments.md) | the site sells software (house rule 24) |

An existing screen that should stop looking generic starts with `sauce-reduce`. Eight finished dashboards to learn from are in [Volume 2](https://abundantbeing.github.io/sauce/showcase/volume-2/).

## Check

- Cover the drawing: does the heading still answer the first question? Cover the heading: does the drawing?
- `sauce-reduce` `check` and `sauce-critique` `slop.mjs`: zero FAIL.
- Every state rendered once, a long name in every column, both themes if it ships two.
- The main task from start to finish with the keyboard alone, and with a thumb at 390.
- Nothing on screen jumps when a control changes what is shown, and every act answers where it happened.
