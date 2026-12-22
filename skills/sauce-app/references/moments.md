# Moments on a landing page

When the site sells software (house rule 24 in `sauce`), the product is the picture: the hero and every feature show a moment of it working, built with `kit/moments.css` and `kit/moments.js` from the product's own content. Every piece and option is in [../kit/README.md](../kit/README.md); the demo is `/skills/sauce-app/examples/moments.html`.

1. **List the moments.** One per feature, each a real task from start to finish: the call answered, the slot booked, the price found, the text that lands, the rule switched on. Pick the piece that shows it (window and list, call, thread, notes, diary, toggles, search, checks, phone).
2. **The hero is the whole product once:** a window with its list beside the open item, rich enough to run past its frame (six or more rows), on a lit stage (`data-size="hero"`), looping while it is on screen (`data-loop`).
3. **Each feature is a card** (`sm-card`): a heading, one line, and a stage holding its moment. Vary the placement across a row (`fit`, `rise`, `corner`) and the stage's light (`data-tone`), and never let a cut fall on the moment's point.
4. **Make it read as a real screen:** true sizes (13 to 15px), real names, times, prices and numbers from the brief, coloured faces and marks (`data-tone`), status chips, window controls, one accent touch per moment. Nothing generic: no grey bars, no lorem, no blank phone.
5. **Lead into each section** with `sauce-motion`'s reveals (`data-reveal`, `data-stagger`), so headings and cards rise in as the page scrolls.
6. **Check** at 1440 and 390: on a phone a window shows its open item, and nothing overflows. Read a screenshot taken mid-play and one at rest.
