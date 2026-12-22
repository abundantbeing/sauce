---
name: sauce-sections
description: Use when building or reviewing the sections between a page's hero and its footer - offers, features, work, pricing, questions, calculators, carousels, timetables, accordions - or when a page reads as a stack of card rows, a section is too much to take in, has no clear job, or leaves a blank screen after an animation.
---

# Sauce sections

Between the hero and the footer is where most pages fall apart: every section a heading over three cards, two columns and a panel and a list in one block, an effect playing over the words. A Sauce section is one object with one job, read at a glance, with its detail a tap away. And no two neighbours are built the same way.

## The middle, before any section

1. Write the page's claims in order (`sauce/references/copy.md`) and, beside each, what proves it: a picture, a figure, a person, a list, a comparison, the thing in use.
2. `node ../sauce/scripts/deal.mjs courses --claims picture,figure,compare,try` deals each a composition, no two alike in a row, with the scale leap between them.
3. Give each its ground and its gap: `references/rhythm.md`.

A heading above three equal cards is what a page does when nobody laid it out. Use it once at most, and only for three things a reader really compares.

## The section test

Say the section's job in one line. If the line will not come, cut the section. Then:

1. **One job,** the question the visitor has at that point of the page.
2. **One object** from the subject's world, one place to start.
3. **A glance, then a tap.** Names and one action at rest; the detail opens in place.
4. **It fits its screen,** or scrolls for a reason. A tool docks its answer on a phone.
5. **Nothing floats for no reason.** Pictures sit inside their container, clear of the words.
6. **Effects never cover what is being read.**
7. **No blank screens.** The next heading is there when a scene lets go.
8. **Prices once, in full,** with what they include. An offer may be the page's first line.
9. **No counters, no numbering.**
10. **Every word earns its place.** No instructions for the interface.
11. **The page changes ground,** at least three times, from its own palette.
12. **A tool shows it is a tool** before it is touched, and starts on a real answer.
13. **Dense data reads in ten seconds:** today first, one grid, one status a slot.
14. **The short side sticks** beside a long one, everywhere the shape repeats.

Each in full: `references/section-test.md`.

## The kit

`kit/expand.css` and `kit/expand.js`: rows (`xp-rows`), layers (`xp-stack`) or cards that open in place, one at a time with `data-expand="one"`. Open without the script, by touch, mouse and key, under reduced motion. Markup and options: [kit/README.md](kit/README.md). Demo: `/skills/sauce-sections/examples/stack.html`.

| Read | When |
|---|---|
| `references/section-test.md` | a test above needs its detail |
| `references/patterns.md` | tested code: stacks, hand-overs, autoplay, tabs, rails, calculators, forms, inner scroll |
| `references/rhythm.md` | the frame, anchor lines, gaps between sections, ways to close a void |

## Check

- Read the page top to bottom as a visitor, at 1440 and 390. On every screen, is there one place to start?
- Squint. Do two neighbouring sections have the same shape? Change one.
- Open and close one item in each, by touch, mouse and keyboard.
- Scroll slowly through every scene into the section after it. Bare background where a heading should be fails.
- Scroll at reading speed without touching anything: every tool shows that it moves, and its section still gave an answer.
