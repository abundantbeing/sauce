# The build spec

A brief is words, and a sketch is a picture. Code built straight from either fills every gap with a default: a stock duration, a guessed size, a line of filler copy, a phone layout nobody drew. Those defaults are what make a page look assembled. So before the first line of code, Sauce writes its own plan, `.sauce/spec.md`, from what is being built (the brief, the subject, the idea, the asks, and the composition it chose), and builds from it value for value. The plan is Sauce's working document: the person is never asked to read or approve it, and nothing waits on them while it is written.

The spec is the one source of truth for the build. Every later round of edits starts from it and changes it first, so the next session does not rebuild the page from memory. On a site of many pages it holds what every page shares (the frame, the type, the colour, the header, the footer, the motion language) once, then one part per page type (`references/pages.md`).

## What makes a spec good

- **No adjective without its numbers.** "A slow, elegant rise" is a wish. "Rises 28px and clears an 8px blur, 900ms on the entrance ease, 120ms after the header" is a spec. If a word in the spec could be built two ways, it is not finished.
- **Every string of copy is in it.** The headline broken into its lines, the supporting line, each button, each label, the alt text, the footer's legal line. Nothing is left as "short description here".
- **Each value is written once.** Tokens are named in one place and used by name everywhere else, so a change is one edit.
- **It says what does not move.** A list of the things that stay still is as much a part of the motion as the moves.
- **It is short enough to read.** 600 to 1,200 words for a one-screen hero, 1,200 to 2,500 for a page. Longer means it is describing code, not the design.

## The headings

Write these, in this order, for every build.

1. **The idea and the signature.** The idea in one sentence (`references/idea.md`), and the signature interaction in one line: what the visitor does, what answers.
2. **The frame.** The size the first screen is composed on (1440 x 900 is the usual desktop frame, 390 x 844 the phone) and the unit every size on that screen is a multiple of (`hero-craft.md`, "One frame, one unit"). The aspect tiers the layout changes at, and the floor under small text.
3. **The assets.** Each picture, clip, model or sheet: its file, its pixel size, one sentence on what it shows, where its calm space is, and the colour its edges fall to. Mark which are stand-ins for photographs still to come.
4. **Type.** Each role (display, text, data, and any label face) with its family, weight, size at each tier written as a multiple of the unit or a `clamp()`, line height and tracking.
5. **Colour.** Every token with its job in a few words. The one accent, and the two or three kinds of element it is allowed to mark. The ground, and the art whose edges must meet it. Any glass, grain, glow or fade, with the one job it does (`sauce-reduce/references/tells.md`, "Earned atmosphere").
6. **Easing and time.** Two to four named curves, each with its job (arriving, leaving, moving across the screen, a spring the hand pushes), and the duration ladder.
7. **The layer order.** From the back: the ground, the art, any word set behind the subject, the subject, anything out of focus in front of it, then content, the header, the menu and any dialog, each with its stacking number.
8. **Each section, in order.** Its job in one line, its layers, its exact copy, its phone and tablet arrangement, and what in it stays still.
9. **The signature, as a procedure.** What drives it (time, scroll, the pointer, a drag), the one progress value from 0 to 1 that every moving property is read from, each property as a function of that value, where it ends, and what is released or stopped when it does.
10. **The load.** A table, one row per element: element, from, to, delay, duration, easing. The total, the gate it waits for (`hero-craft.md`, "The load") and the failsafe.
11. **The scroll.** For each scroll scene: the track's length, its named windows of progress, what each window drives, and the state the scene hands over in.
12. **Phones and tablets.** Each a composition of its own, written out: what moves, what stacks, what is cropped, what the first screen still shows.
13. **Reduced motion.** The still page described: which frame each scene rests on, what cross-fades, what is hidden that would otherwise move in.
14. **Acceptance.** Eight to fifteen checks you can measure, written as unticked boxes (`- [ ] ...`) and ticked only once you have seen them hold in the browser. With no browser on the machine, mark a check `[?]`: the gate lets it through there, names it, and it goes into the hand-over as never seen. They are this build's own checks, the ones the general audit cannot know: "at 1440 x 900 the subject covers the lower third of the word and never its first letter", "the change between colourways takes 1,400ms and the word does not move", "no text under 12px from 320 x 568 to 2560 x 1440", "with reduced motion the third scene rests on the open lid".

## For an app or a dashboard

The same plan, written for screens people live in rather than a page they scroll once. Keep headings 1, 4, 5, 6, 12 and 14 as above, and in place of the page's sections and scroll write:

- **Each screen.** Who opens it, what they need to know first and what they do next, in one line (`sauce-app`, "Name the work"). The one figure or chart that leads, and what sits beside it, different in kind.
- **The data.** Each record with its fields, units and real ranges; the longest real name, the largest real number, a zero and a negative; what updates live and how often.
- **The shell.** Sidebar or top bar, row heights for navigation and tables, the density (comfortable and compact where people live in a table), panel padding and the page edge, each as a number.
- **The states.** One line per state for each screen (empty, loading, partial, error, offline, no permission, one row, a thousand rows), with its words and its action.
- **The motion.** A table of every UI move: what triggers it, the property, the duration and the curve, with feedback at 120 to 160ms, panels at 200 to 240ms, and what never moves. The first load is the only entrance.
- **Acceptance.** As above, with this build's own checks: "the lead figure is the largest text on the dashboard at 1440 and at 390", "every table holds a 40-character name without breaking its row", "the error state names what was kept".

## Check the spec before you build

Read it once as the builder would, and fix what disagrees: an asset the spec names that does not exist yet (make it, or mark the stand-in), two values for one thing, a face that is not loaded, a "stays still" that the scroll table moves, art whose edge colour is not the ground. A contradiction found now costs a line; found in the browser it costs a round.

## Keep it true

When the person asks for a change, change the spec first, then the code, without making them look at the spec. When the build drifts from the spec on purpose, write the new value into the spec. At the end of the run every acceptance box is ticked, or the delivery note says which one is still open and why. The finish gate reads `.sauce/spec.md`: a run with no spec cannot stop, and each box left unticked, or a list of fewer than eight checks, is a warning to fix or waive like any other.
