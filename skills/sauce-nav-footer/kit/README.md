# The nav and footer kit

The behaviour every Sauce header, menu and footer needs, with no look. The look comes from the style (the style's STYLE.md, "Navigation" and "Footer").

## nav.js

```js
import { initNav, initTheme, fitText, autoContrast } from './kit/nav.js';
initNav({ root: document.querySelector('[data-nav]') });
initTheme({ button: document.querySelector('[data-theme-toggle]') });
fitText(document.querySelector('[data-fit]'));
```

The markup contract. Class names are free; the data attributes are what the kit reads.

```html
<header data-nav>
  <a data-nav-skip href="#main">Skip to content</a>
  <nav aria-label="Main"> <a href="/work">Work</a> ... </nav>
  <button data-nav-open aria-controls="menu" aria-expanded="false">Menu</button>
</header>
<div id="menu" data-nav-sheet hidden> ... links ... <button data-nav-close>Close</button> </div>
```

### `initNav({ root, condenseAt = 24, hide = true, spy = true, closeDelay = 320 })`

- `data-scrolled` on the root once the page has scrolled past `condenseAt` px (style it to condense).
- `data-hidden` on the root while scrolling down past two screens, removed on any scroll up, never while the menu is open or focus is inside the header.
- `--nav-h` on `html`, the bar's height, kept current as it resizes, and `data-nav-hidden` on `html` while the bar is hidden.
- `aria-current="page"` on links to this page; with `spy`, `aria-current="location"` on in-page links (`#section`) whose section is in view. The wordmark and the skip link are left out.
- The menu sheet: every `[data-nav-open]` button with the sheet's id in `aria-controls` opens it (a hamburger, a side tab, a Contents button). It sets `data-state` (opening, open, closing, closed) on the sheet for CSS transitions, traps focus, makes the rest of the page inert, locks scroll, closes on Escape, a tap on the backdrop and a link choice, and gives focus back to the button that opened it. A menu left open on a phone closes when the screen grows into the desktop layout.

### `initTheme({ button, key = 'theme', modes = ['light', 'dark'], transition })`

Toggles `data-theme` on `<html>`, stores the choice, keeps `aria-pressed` and the label right, and follows the system until the visitor chooses. `transition(apply)` may wrap the change in a View Transition (the riso halftone reprint, the almanac terminator sweep). The pre-paint line in `../references/header.md`, "The theme control", goes in `<head>` so the theme never flashes.

### `fitText(el, { min, max })`

Sets the font size so the text fills its container's width on one line: a footer name that returns full width, a masthead. It waits for the font, refits on resize, and keeps the element invisible until the first fit, so there is no small-then-big jump.

## nav.css

Structure and states only, from Sauce role tokens. A style's own nav and footer design is layered on top (STYLE.md, "Navigation", "Footer").

`--nav-now` is where the page starts under the bar right now: `--nav-h` while the bar shows, the safe-area inset while it is hidden. Sticky pieces use `top: var(--nav-now)`, or `data-stick` (with `--stick-gap` for room below the bar), which also slides them with the bar.
