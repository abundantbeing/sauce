---
name: sauce-speed
description: Use when a website must load fast and run smoothly on every device without changing how it looks - slow first loads, a long wait before the first screen is usable, janky scrolling, a page that gets hot or drains a phone battery, heavy WebGL, video or canvas, loaders that wait too long, a big main-thread or layer bill, or before shipping any page with motion, 3D or many images. Also use to judge whether a change made a page faster, and to find what a page is doing every frame while nobody touches it.
---

# Sauce speed

A Sauce page carries real art, motion and sometimes 3D, and it still has to open fast on a cheap phone and sit still without eating the battery. Speed work here has one condition: **the page looks and moves exactly as it did.** Every change is measured before and after, and the before and after screenshots match.

## Measure first, then change one thing

1. **Measure a production build,** never a dev server. Dev servers skip caching and minifying and add their own work to every frame.
2. **Run `scripts/frames.mjs`** on desktop and on a phone profile:

   ```bash
   node scripts/frames.mjs http://localhost:3000/ --until "document.documentElement.dataset.ready === 'yes'"
   node scripts/frames.mjs http://localhost:3000/ --phone --until "..." --at 0.5
   ```

   It reports the load (first paint, largest paint, the moment the page is ready, the main thread's time by kind, long tasks, the heaviest downloads, files that will not be cached), then sits still on the page and reports what still runs every frame: style recalcs, paints, `requestAnimationFrame` loops, layers, and every animation that could not run on the compositor, with Chrome's reason. Each finding is a `WARN` line.
3. **Fix the biggest cost first,** then compare: `--ab <url of the other build> --runs 5` loads the two builds in turn and prints medians side by side. One load of each proves nothing; headless numbers swing 10 to 20% from run to run.
4. **Check the look did not change:** screenshots of before and after at the same moments (first screen, mid-page, an open menu) at 1440 and 390, compared pixel by pixel. A speed fix that changes the look is a design change, and it goes to the person first.

## The rules

1. **First screen first.** Only what the first screen needs loads up front: its code, its fonts, its picture. Everything else is split by route and by section and loads as the visitor approaches it.
2. **Heavy things wait until they are near.** WebGL, video, big canvases and embeds mount when they come within about a screen, with a still poster standing in until then, and stop when they are far away again.
3. **Nothing runs where nobody can see it.** Every endless CSS animation, `requestAnimationFrame` loop, video and canvas pauses off screen and in a hidden tab. One `data-away` attribute and one CSS rule cover every CSS loop in a section.
4. **Loops animate `transform` and `opacity` only,** so they run on the compositor. One animation per property per element: two animations of `transform` on the same element both drop to the main thread (use a wrapper, or the separate `translate`, `rotate` and `scale` properties). No SMIL. No looping `box-shadow`, `filter: drop-shadow`, `width`, `top` or `background-position`. A short height change on a tap (an accordion opening) is fine; a loop or a scroll-driven move is not.
5. **Layers only while moving.** `will-change` goes on when an animation starts and off when it ends. Leftover `translateZ(0)`, `translate3d` and `perspective` hacks each hold a layer: remove the ones that do nothing.
6. **Nothing restyles the whole page.** Set the theme and any other root attributes in a tiny inline script before the first paint, and only write them again when the value really changes. A custom property or attribute changed on `<html>` restyles every element under it.
7. **Settled loops stop.** A `requestAnimationFrame` loop that has nothing left to move (a spring at rest, a scene behind a closed menu) stops until something wakes it. While any loop runs, every composited CSS animation also costs the main thread a little each frame.
8. **3D is ready before it is shown.** Compile every shader before the reveal (in parallel where the browser can), count the scene ready only after its first frame is drawn, cap the pixel ratio at 2 (1.5 for a full-screen shader, a canvas sky or a scrubbed frame sequence, and on phones), and draw on demand when nothing moves.
9. **Loaders wait for real readiness,** fonts and the first drawn frame, with a time limit, never a fixed delay.
10. **Images and fonts are budgeted.** Every image sized, below-the-fold images lazy, responsive sizes in a modern format, no preload of an image the current breakpoint hides; preload only the font faces the first screen uses; posters for every video, which loads nothing until it is near. Weigh the first screen on a phone against a budget, and say in the report where a build goes over and why:

   | What | Budget on a phone |
   |---|---|
   | The first screen, all files | about 1MB |
   | The lead picture | 150 to 300KB |
   | Fonts | two or three files, subset to the page's languages, 150KB together |
   | Script for the first screen | 150KB compressed; the rest waits for its section |
   | A clip | 2 to 3MB at 960 wide (`sauce-motion/references/video.md`) |
   | A 3D model | 2 to 3MB compressed, its textures at 1024 or 2048 |
11. **Static files are cached for a year.** Hashed scripts, styles, fonts and images get `Cache-Control: public, max-age=31536000, immutable`; the HTML revalidates.
12. **Third parties load on intent.** Booking widgets, chat and maps load when the visitor reaches for them (hover, focus, tap), not with the page.

`references/playbook.md` has the code for each rule, how to read a trace, and the measuring traps.

## Check

- `frames.mjs` on desktop and `--phone`, sitting still at the top and half way down: no `WARN` left, or a reason for each one that stays.
- Main thread commits while sitting still: near zero on a page with nothing live on screen; a live canvas on screen may draw, nothing else should.
- The before and after screenshots match.
- The phone run is ready within about four seconds on the 4x slowed CPU, for a page with 3D and video. Lighter pages are much faster.
