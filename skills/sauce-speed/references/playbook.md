# Speed playbook

The code behind each rule in the skill, how to read what `frames.mjs` reports, and the traps that make a measurement lie.

## Reading the report

| Line | What it means | Healthy |
|---|---|---|
| first paint with content | the first time anything real is on screen | under 1.8 s on the phone run |
| largest paint | the biggest picture or block of text is drawn | under 2.5 s on the phone run |
| ready (`--until`) | your own signal that the page can be used: the opening finished, the hero is live | as close to largest paint as the design allows |
| main thread busy, by kind | script, style, layout, paint, parse, gc, images: where the time before ready went | script is usually the biggest; style or layout near it means a restyle storm |
| long tasks, blocking time | tasks over 50 ms, and how far over: input waits this long | blocking under 200 ms on the phone run |
| longest tasks | each long task named by the work that took most of it | the names are where to start |
| main thread commits (sitting still) | frames where the page changed while nobody touched it | near 0, unless something live is on screen |
| animation frame callbacks | `requestAnimationFrame` loops running | 0, or one loop for a live canvas in view |
| style recalcs, elements each | something keeps invalidating styles; elements each says how much of the page | a few elements, if any |
| composited layers | each is memory on the GPU | under about 60; a big jump is a `will-change` or 3D-transform leak |

The `WARN` lines name the cause directly: an animation Chrome could not run on the compositor and why, an endless animation running off screen, two animations of one property on one element, SMIL, permanent `will-change`, a loop that never settles, a large restyle every frame, static files without a long cache.

### Why an animation is not composited

Chrome records its reasons as bits (`compositeFailed` in the trace); `frames.mjs` decodes them. The ones you will meet:

| Bit | Value | Reason | Fix |
|---|---|---|---|
| 13 | 8192 | the property cannot run on the compositor | animate `transform`, `opacity` or `filter` instead (a scaled copy instead of `width`, a cross-fade instead of `background-color`, an opacity layer instead of `box-shadow`) |
| 5 | 32 | the element is not in a compositable state | usually comes with 13; fixing 13 fixes it |
| 6 | 64 | another animation of the same property on this element | move one to a wrapper, or split into `translate`, `rotate`, `scale` |
| 11 | 2048 | the transform depends on the box size (percent translate on an element whose size animates) | use pixel values, or stop animating the size |
| 12 | 4096 | a filter that moves pixels (blur, drop-shadow) | animate opacity of a pre-blurred copy |
| 17 | 131072 | the animation changes nothing the compositor could draw | often a paused or zero-length leftover: remove it |

Bits 8 to 19 are listed in `frames.mjs` (`FAILURES`); they come from Chromium's `CompositorAnimations::FailureReason`. A finished animation listed as `(finished)` ran once, such as a transition on a tap; it matters only if it ran during a scroll or a loop.

## First screen first

```js
// a section's code loads when the section is a screen away, not with the page
const io = new IntersectionObserver(async ([e]) => {
  if (!e.isIntersecting) return;
  io.disconnect();
  const { mount } = await import('./sections/gallery.js');
  mount(e.target);
}, { rootMargin: '100% 0px' });
io.observe(document.querySelector('#gallery'));
```

In a framework, the same thing is its lazy import (`next/dynamic`, `React.lazy`, `defineAsyncComponent`) behind the same observer. Split by route first (each page loads only its own code), then by section below the fold.

## Heavy things wait until they are near

```js
// mount a WebGL scene within a screen of view, stop it beyond three, keep a still poster meanwhile
function near(el, start, stop, { enter = '100%', leave = '300%' } = {}) {
  let live = null;
  const watch = (margin, fn) => new IntersectionObserver(([e]) => fn(e.isIntersecting), { rootMargin: `${margin} 0px` });
  const a = watch(enter, (on) => { if (on && !live) live = start(el); });
  const b = watch(leave, (on) => { if (!on && live) { stop(live); live = null; } });
  a.observe(el); b.observe(el);
  return () => { a.disconnect(); b.disconnect(); if (live) stop(live); };
}
```

The poster is a still of the scene's first frame, the same size, so nothing shifts when the scene takes over. Video gets `preload="none"` and a `poster`, and `play()` only when near.

## Nothing runs where nobody can see it

One attribute and one rule pause every CSS loop in a section:

```css
/* !important: each loop's own animation shorthand would otherwise set it running again */
[data-away] *, [data-away] *::before, [data-away] *::after { animation-play-state: paused !important; }
```

```js
const away = new IntersectionObserver((es) => es.forEach((e) => e.target.toggleAttribute('data-away', !e.isIntersecting)), { rootMargin: '25% 0px' });
document.querySelectorAll('section').forEach((s) => away.observe(s));
```

Script loops check the same thing: a `requestAnimationFrame` loop asks an `IntersectionObserver` (or `data-away`) before drawing, and stops scheduling itself while hidden. A hidden tab already stops `requestAnimationFrame` and CSS animations; timers and video keep going, so pause those on `visibilitychange`.

## Loops on the compositor

- `transform` and `opacity` run on the compositor thread and keep running smoothly while the main thread is busy. Almost everything else repaints on the main thread every frame.
- Repaint traps that look harmless: `box-shadow` pulses, `filter: drop-shadow` on SVG, `stroke-dashoffset` loops, `background-position` shimmers, SMIL (`<animate>`), animating SVG attributes (`r`, `d`, `cx`) from script. For a glow, fade the opacity of a copy that already has the shadow. For a shimmer, move a gradient layer with `transform`.
- CSS `transform` on an element inside an inline SVG can run on the compositor in current Chrome (`transform-box: fill-box` for the origin); check it with `frames.mjs` in each browser you care about.
- One animation per property per element. A float and a hop both on `transform` fight; put the float on a wrapper, or animate `translate` for one and `transform` for the other.

## Layers only while moving

```js
// will-change for the length of the move, not for the life of the page
el.addEventListener('pointerenter', () => { el.style.willChange = 'transform'; });
el.addEventListener('transitionend', () => { el.style.willChange = ''; });
```

The composited layers line lists the reasons (`WillChangeTransform`, `Trivial3DTransform`, `Overlap`). `Trivial3DTransform` is a `translateZ(0)` or `translate3d(0, 0, 0)` left from an old hack; `Overlap` layers exist only because something above them is a layer, and usually go when that one does.

## Nothing restyles the whole page

```html
<head>
  <!-- before any stylesheet paints: the saved theme, so the first paint is already right -->
  <script>try { var t = localStorage.getItem('theme'); if (t) document.documentElement.dataset.theme = t; } catch (e) {}</script>
```

```js
// write a root attribute or custom property only when it actually changes
function setRoot(name, value) {
  const html = document.documentElement;
  if (html.getAttribute(name) !== value) html.setAttribute(name, value);
}
```

Setting a theme after hydration restyles every element and often repaints the whole page twice. Writing the same value again on every scroll or every route change still invalidates styles in some cases. A style recalc of thousands of elements every frame (the `elements each` number) almost always comes from a custom property or class written high in the tree from a scroll or pointer handler: write it on the one element that needs it.

## 3D is ready before it is shown

For three.js; the same idea holds for any WebGL engine:

```js
// compile every material before the reveal; with KHR_parallel_shader_compile the GPU process
// compiles while the page stays responsive. gone() ends the wait if the scene is taken down
// meanwhile (three's own compileAsync can throw on disposed materials).
function warmUp(renderer, scene, camera, gone = () => false) {
  return new Promise((done) => {
    let materials;
    try { materials = renderer.compile(scene, camera); } catch { return done(); }
    if (!renderer.extensions.has('KHR_parallel_shader_compile')) return done();
    const check = () => {
      if (gone()) return done();
      for (const m of materials) {
        const program = renderer.properties.get(m).currentProgram;
        if (!program || program.isReady()) materials.delete(m);
      }
      materials.size ? setTimeout(check, 10) : done();
    };
    check();
  });
}

// ready means drawn: resolve after the first frame that actually rendered
let drawnOnce;
const drawn = new Promise((r) => (drawnOnce = r));
function frame() {
  renderer.render(scene, camera);
  drawnOnce();
}
```

`renderer.compile` returns the set of materials it compiled in current three.js (tested on r170). Cap the pixel ratio with `renderer.setPixelRatio(Math.min(devicePixelRatio, 2))`. When nothing in the scene moves, stop the loop and render once on change.

## Loaders wait for real readiness

```js
// the opening leaves when the first screen is truly ready, or after 4 s, whichever comes first
const ready = Promise.all([document.fonts.ready, heroScene.drawn]);
await Promise.race([ready, new Promise((r) => setTimeout(r, 4000))]);
document.documentElement.dataset.ready = 'yes';      // also the --until signal for frames.mjs
```

## Images and fonts

- Every `<img>` has `width` and `height`; below the fold `loading="lazy"` and `decoding="async"`; `srcset` and `sizes` so a phone does not fetch the desktop picture; AVIF or WebP.
- A picture shown only at one breakpoint is never preloaded for all of them: `<link rel="preload" as="image" media="(min-width: 900px)">`, or no preload.
- Preload the one or two font files the first screen sets, `font-display: swap`, subset to the languages the site uses.
- A row of short items on the first screen (facts, tags, a stat strip) has to fit in the fallback font as well. A row that fits only in the real font wraps to two lines first and jumps back to one when the font lands, which is layout shift. Give it fixed columns on a phone, with room left over in the wider fallback.

## Caching

| What | Cache-Control |
|---|---|
| Files with a hash in the name (scripts, styles, fonts, built images) | `public, max-age=31536000, immutable` |
| Images and media without a hash | `public, max-age=86400, stale-while-revalidate=604800` at least |
| HTML | `public, max-age=0, must-revalidate` (or a short CDN cache) |

`frames.mjs` lists the site's static files that a second visit would fetch again.

## Measuring traps

- **Dev servers lie.** Unminified frameworks, hot reload clients and no caching: a page that takes 20 s to be ready on a dev server can take 5 s in production. Build, serve the build, measure that.
- **A stale dev cache lies too.** Errors that appear only in measurement runs (hydration failures, missing chunks) can come from a dev server's stale cache: restart it before believing them.
- **Headless draws WebGL in software.** GPU-heavy pages read much slower than on a real phone. Compare runs with each other, never with a phone, and confirm 3D changes on a real device.
- **One run is noise.** Interleave A and B (`--ab`), at least five runs each, and compare medians. Serve both builds at once on two ports so the order of runs cannot favour one.
- **4x CPU is a mid-range phone,** not a cheap one. Check a cheap phone at 6x when the audience is broad.
- **Pixel-diff every refactor.** A faster page that looks different is not the job. Freeze time (the page's clock or a `--until` moment), shoot before and after at the same points, and compare.
