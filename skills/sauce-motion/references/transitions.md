# Transitions

## Page to page

Multi-page sites: cross-document View Transitions are on in `sauce-motion.css` (`@view-transition { navigation: auto; }`); the old page lifts away and the new one rises in. Give the header a `view-transition-name` so it stays put while the page changes under it:

```css
[data-nav] { view-transition-name: header; }
```

Replace the default with the style's own: the riso page feed (the new page unclips from the top and settles 22px, like a sheet out of a printer):

```css
::view-transition-new(root) { animation: feed .75s var(--ease-out) both; }
@keyframes feed { from { clip-path: inset(0 0 100% 0); transform: translateY(22px); } to { clip-path: inset(0 0 0 0); transform: none; } }
```

Single-page apps and hash routers: wrap the route change in `transition(() => render(route))`.

## Theme change

A theme switch is a moment, not a flicker. Wrap it in a View Transition and give the new state its style's entrance:

- **Halftone reprint (riso):** the new page appears through a growing dot mask.
  ```css
  @property --vdot { syntax: '<length>'; inherits: false; initial-value: 0px; }
  html.vt-theme::view-transition-old(*) { animation: none; opacity: 1; }
  html.vt-theme::view-transition-new(*) { animation: dots 1.1s var(--ease-io) both;
    mask-image: radial-gradient(circle at center, #000 var(--vdot), transparent calc(var(--vdot) + .8px)); mask-size: 12px 12px; }
  @keyframes dots { from { --vdot: 0px; } to { --vdot: 9.2px; } }
  ```
  Add `vt-theme` to `<html>` before `transition()` and remove it when the transition finishes.
- **Terminator sweep (almanac):** the new theme arrives behind a huge circle's edge moving across the page (`clip-path: circle()` from one side).
- **Lights (darkroom):** a quick fade through black when the lights go off, a flash to white when they come on.

Pass the change through `initTheme({ transition: (apply) => ... })` from `sauce-nav-footer`.

## Rules

- Under 1.2s, and the page is usable the moment it starts.
- The header and anything persistent keep their place (`view-transition-name`).
- Reduced motion: no transition at all; the change is instant.
- Never let a transition fire on the first paint.
