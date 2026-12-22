---
name: sauce-nav-footer
description: Use whenever a page is built, redesigned or reviewed - every site needs a designed header, navigation, phone menu and footer, and a theme control when it ships two themes. Also when a bar or a footer looks generic, fades into the page under it, the phone menu is a white drawer, or the footer is a dump of links.
---

# Sauce navigation and footers

The header and the footer are on every page, so they are part of the idea. Never a stock bar (logo left, links right, a pill). Never a stock footer (link columns and a copyright line).

## The header

- **Holds:** the real mark, three to six links named for what a visitor wants, one action, one **live signal** from the business (open now, tonight's act, the next departure: real, computed before first paint), the current place marked, a skip link. Search when there is much to search.
- **Takes one of four patterns,** dealt or chosen by the site: a **top bar** (few places, an action always in sight), a **centred mark** (`1fr auto 1fr`, the mark at the true centre), a **menu button and side panel** (the hero needs the whole screen, or more than six places), a **side tab** (long reads).
- **Links do something** under the pointer and on focus, in the site's own motion, never only a colour change.
- **Reads over anything:** its own ground, or `autoContrast()`, with `data-ground="dark"` or `"light"` on sections, pictures and films.
- **64 to 80px** on a desktop, 64 at most on a phone. It condenses, hides on the way down, returns on the way up. No glass, no floating pill.
- **On every phone:** the mark, a labelled menu button, one small action at most. A desktop object that hangs from the bar becomes a dock in thumb reach.
- **What sticks under it follows it:** `top: var(--nav-now)` or `data-stick`, never a number.

Past eight links the menu is grouped (`[data-nav-groups]`), and `sauce/references/pages.md` plans the site.

## The phone menu

A sheet from the subject's world, not a white drawer: big links, the action, the contact line. It fits 375x667 without scrolling. The kit handles focus, Escape, the scroll lock and landing under the bar.

## The footer is an ending

The dealer deals the kind (the **aftertaste**): something to keep, a parcel to address, a place to stand, a call back, a straight answer, a route, a last look, the name set large. Ten sites that all end on a giant name are one site.

1. **The payoff:** one moment that ends the hero's idea (`data-moment`).
2. **The last ask,** in the page's own words.
3. **The essentials** for this business, grouped by what people want: `references/footer.md` lists them by trade.
4. **The legal line,** small and last.

Not an ending: a marquee of the name, small links on a dark band, a newsletter box alone, a footer that could close any other site.

## The theme control

Only with two themes. A thing from this world that changes the light (a lamp, a shutter, a moon at tonight's real phase), as a `<button>` with `aria-pressed` and a label that says what it does. Never a sun and a moon. The stored choice is applied in `<head>` before paint.

## The kit

```html
<link rel="stylesheet" href="kit/nav.css">
<script type="module">
  import { initNav, initTheme, fitText, autoContrast } from './kit/nav.js';
  initNav();
  autoContrast(document.querySelector('[data-nav]'));
  initTheme();
  fitText(document.querySelector('[data-fit]'));
</script>
```

`[data-nav]` is the header, `[data-nav-open]` its buttons, `[data-nav-sheet]` the sheet (`data-sheet="full"`, `"side"` or `"centre"` with a `[data-nav-panel]`). Structure and states only; the look is yours. The contract is in [kit/README.md](kit/README.md), a finished one in `sauce-stage/examples/keyswitch/`.

| Read | When |
|---|---|
| `references/header.md` | the anatomy, the four patterns, phones, contrast, what sticks, theme controls by style |
| `references/footer.md` | the ending in full, its size, the essentials by business |

## Check

- Cover the mark: does the header still belong to this business?
- Phone menu at 390 and 375x667: open, Tab round, Escape, open again, choose a link; it closes and the heading lands under the bar.
- Follow every link in the header, the menu and the footer to the thing it names.
- Scroll the whole page: the bar reads over every section, photograph and film (`nav-contrast`).
- Name the footer's payoff in one line. If you cannot, it is a sign-off.
