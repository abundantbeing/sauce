# Pre-ship checklist

Run it in this order; the first items find the problems that hide the others.

1. `node scripts/sweep.mjs <url> --journey` has no FAIL, and every WARN is fixed or defended in one sentence.
2. You opened the screenshots at 1440 and 390 in each theme the site ships, every screen down the page, not only the first.
3. The first screen at 390 shows what this is and the main action, without scrolling, in each theme.
4. The navigation opens, closes (Escape, outside tap, choosing a link) and traps focus on a phone; the current page is marked (`sauce-nav-footer`).
5. The footer reads as a designed close at 390 too: links are 44px tall, columns stack in a useful order.
6. Every form field: 16px or larger, the right keyboard, autocomplete, a visible label, an error next to it.
7. Landscape phone (844x390): nothing is cut off, no full-height section traps the content.
8. 200% zoom at 1280: one column, nothing overlaps, nothing scrolls sideways.
9. Reduced motion: everything visible without the animations; nothing waits on a reveal.
10. Slow network (DevTools, Slow 4G): nothing jumps while images and fonts arrive; the lead image comes first.
11. Keyboard only: every control reachable, focus always visible, skip link works.
12. No console errors at any width.
