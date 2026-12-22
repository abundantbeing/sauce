# Section patterns

Working code for each pattern in the skill. Every snippet is plain HTML, CSS and JavaScript with no dependencies except where a scroll library is named. Rename the classes to the project's own.

## Instead of

| Instead of | Build |
|---|---|
| A list beside a big panel that shows the hovered item | One stack of rows or layers that open in place (`kit/expand.js`), one open at a time |
| A grid of identical icon cards | One object from the style's world (a stack, a receipt, a shelf, a timetable) holding the items |
| A carousel with arrows and an "of 08" counter | Autoplay that moves on once a run has been read, pauses off screen and for reduced motion, with the names to jump to |
| A long form of a calculator | One screen: tiles to tap on one side, the answer printed on the other; on phones the answer docked at the bottom and the detail in a sheet |
| Prices in a menu of services | The menu with names and what is inside, a link into each, prices on the pricing page |
| An icon or picture hanging off a card's corner | The picture inside the card, clipped by it, in a column of its own that the text never runs under |
| A scroll scene that ends on empty colour | The scene's last move tied to the next section's arrival, so its heading rides in right behind it |
| A row of four stat tiles with big numbers | Figures that prove something: each number set inside what it measures (a bar with its usual range and its target, a line against the plan), the value written in the bar, one dataset at a time with tabs when there are several, built in layers as it arrives (the range, then the fill, then the value). Real figures only; invented percentages read as filler |
| Tabs that cut hard from one panel to the next | Tabs whose change replays: the old content fades out (about 140ms), the new one is swapped in while hidden and builds again by role, the marker under the tab grows from where it starts, the panel is a polite live region, and the arrow keys move between tabs. The panel keeps its height so nothing below it jumps |
| An inner panel that scrolls with no sign that it does | Edge fades where there is more, a count of what is below ("6 more lines"), and the style's thin bar (`sauce-scrollbar`) |
| A long form that scrolls on past its own heading | The form beside a sticky column that holds what is being booked, the price and what happens next; on phones that summary docks above the submit |
| A week of every class in every slot | One day or one level at a time with a switch, slots on one grid with equal rows, one short status per slot, the rest of a long day behind "3 more" |
| A slider or a row of tabs that reads as decoration | A handle with a grip, tabs drawn as choices, the verb on the control, one nudge on first arrival, and a real answer showing before anyone touches it |

## A stack that opens in place

Use for a list of offers, services, lanes or chapters: anything where the names are the glance and each item has a short page of detail. It replaces the list beside a big panel that shows the hovered item. That pattern splits the eye between two places, is dead on touch screens, and has a panel that is empty half the time.

The kit (`kit/expand.css`, `kit/expand.js`) does the mechanics. Choices to make per site:

- **Tones.** Lightest on top to deepest at the foot, so the pile reads as one object and the order means something. Mix them from the style's own colours (`color-mix(in oklab, var(--accent) 8%, var(--bg-2))` up to about 45%), never six unrelated colours.
- **Overlap.** `--lap` is how much of each layer the next one covers. 1.25rem on phones and 1.75rem on desktop read as a pile; more than 2.5rem starts hiding the names.
- **One open at a time** (`data-expand="one"`) for a stack, so the pile never turns into a long scroll. Questions in rows can stay open together (`data-expand="many"`).
- **What is inside.** One line on what it is, two to four things you get (a name and a few words each), and one link to the item's page. No price (see below), no paragraph that repeats the line.

## Pictures and icons inside their containers

An icon, photo or illustration that belongs to an item sits inside that item's box. The tests:

- **Clipped by its own container.** `overflow: hidden` on the card, the picture placed inside it, never positioned out over the edge to look lively.
- **A column of its own.** The text never runs under the picture. Give the picture its own grid column, or reserve its width on the text (`max-width: calc(100% - picture width - gap)`), so a longer name or a narrower screen wraps the words instead of sliding them under it.
- **Not in the gap.** Nothing sits on the seam between two cards, hangs off a corner, or is scattered at random angles to fill space. Crossing an edge is a deliberate move (a product shot breaking out of its frame), not a habit.
- **Earns its place.** If a picture only decorates and the section reads the same without it, it goes. An icon per item is only worth it when the icons tell the items apart faster than the names do.

Check by script at phone and desktop width:

```js
// every picture inside its card and clear of the card's text; returns the ones that fail
function misfits(cards = '.card', pics = 'img, svg, picture, video', words = 'h2, h3, h4, p') {
  const out = [];
  for (const card of document.querySelectorAll(cards)) {
    const c = card.getBoundingClientRect();
    for (const pic of card.querySelectorAll(pics)) {
      if (pic.parentElement.closest(pics)) continue;            // an svg inside a picture, say
      const f = pic.getBoundingClientRect();
      if (!f.width || !f.height) continue;
      const inside = f.left >= c.left - 1 && f.right <= c.right + 1 && f.top >= c.top - 1 && f.bottom <= c.bottom + 1;
      // the lines of words themselves: a heading's box spans the card even when its words are short
      const covers = [...card.querySelectorAll(words)].some((w) => {
        const r = document.createRange();
        r.selectNodeContents(w);
        return [...r.getClientRects()].some((n) => !(f.left >= n.right || f.right <= n.left || f.top >= n.bottom || f.bottom <= n.top));
      });
      if (!inside || covers) out.push({ card, pic, inside, covers });
    }
  }
  return out;
}
```

## Names on one line at every width

A big display name that wraps to two lines on a laptop ("Brand / identity") breaks the rhythm of a stack or a list. Size it from its container, not the window, so the longest name always fits:

```css
.list { container-type: inline-size; }
.list .name { font-size: clamp(1.35rem, 7.6cqi, 3.4rem); white-space: nowrap; }
```

Find the number by setting the longest name and lowering `cqi` until it fits beside its toggle at 1024, 1280 and 390 wide. `white-space: nowrap` is the backstop, not the fix: the size must already fit.

## A scroll scene that hands over

A pinned scene (a stage, a dithered veil, a wipe, a converging set of cards) must end with the next section's heading on screen. The two common failures: the scene ends on a full screen of its own background, and the next section starts a screen further down because the pin's spacer still has to scroll past.

1. **Drive the hand-over from scroll progress, not a smoothed timeline.** A scrubbed timeline lags behind the scroll (that is what `scrub: 0.8` does), so the veil is still clearing when the next section has already arrived, or clears early and leaves bare colour. Map the veil to the pin's own progress, which tracks the scroll exactly:

   ```js
   // GSAP ScrollTrigger: the last part of the pin is the hand-over
   const SWEEP = [0.63, 0.99];               // where the veil starts and finishes, as pin progress
   ScrollTrigger.create({
     trigger: scene, start: 'top top', end: '+=300%', pin: true,
     onUpdate: (self) => veil.set(Math.min(1, Math.max(0, (self.progress - SWEEP[0]) / (SWEEP[1] - SWEEP[0])))),
   });
   ```

2. **Pull the next section up over the scene's last screen.** When the scene's last screen is the next section's colour, start the section on top of it with a negative margin equal to that screen, so its heading rides in as the veil clears:

   ```css
   .after-scene { position: relative; z-index: 1; margin-top: -100svh; padding-top: 30svh; }
   ```

3. **Test it as a visitor.** Scroll in small steps through the end of the scene at 1440x900 and 390x844 and take a screenshot at each step. At every step, either the scene or the next heading is on screen. One frame of bare background where the heading should be fails.

## Decorative edges

A zigzag, scallop, ticket perforation or torn paper edge between two grounds is the box's own edge, cut with a mask. It is never a second strip glued under the box (the two meet on a fractional pixel and a hairline or a row of white triangles shows through), and never a gradient tiled at a fixed size (it ends on half a tooth at most widths).

```css
.bar {
  --tooth: 18px; --depth: 9px;
  padding-bottom: var(--depth);
  background: var(--accent);
  --solid: linear-gradient(#000 0 0) top / 100% calc(100% - var(--depth) + 1px) no-repeat;
  --teeth: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 2 1' preserveAspectRatio='none'%3E%3Cpath d='M0 0h2L1 1z'/%3E%3C/svg%3E") bottom / var(--tooth) var(--depth) round no-repeat;
  -webkit-mask: var(--solid), var(--teeth);
  mask: var(--solid), var(--teeth);
}
```

- **One box, two mask layers.** The solid layer covers the box down to the teeth and overlaps them by 1px, so no line can open between them; the teeth layer draws the edge.
- **`round`, never a fixed tile.** The teeth stretch a little so a whole number fits the width, at every width. Change the shape by changing the path: a scallop is `M0 0h2A1 1 0 0 1 0 0z`, a torn edge is a hand-drawn path wide enough to repeat without the eye catching it.
- **The ground below shows through.** The next section's ground starts right under the box; no colour is painted into the teeth.
- **An outline is a stroke, never a copy.** When the edge needs an ink line along its teeth, draw the edge once as an SVG path in the box and give it a real stroke (`stroke-linejoin: miter`, `vector-effect: non-scaling-stroke`). A second masked copy shifted a few pixels down does not follow the valleys: a small triangle of the page shows through in each one.
- **Sticky and fixed bars too.** A header with a cut edge keeps the mask on the header itself, so the edge moves with it and the page shows through the teeth.
- Check it at a width that is not a round number (1001px, 389px) and zoom into the screenshot at both ends: whole teeth, no hairline. The critique scan warns on tiled edges (`tiled-edge`).

## Effects that stay out of the text

Dithers, prints, wipes, glitches and veils are transitions: they play on the way in and on the way out, never over what is being read.

- **Inside their window.** A card swap in a carousel runs its dither inside the card's frame (`overflow: hidden` on the frame, the effect canvas absolutely inside it), not across the whole section and not through the text under the card.
- **In the incoming colours.** The effect is drawn in the palette of what arrives, so it reads as the new thing developing, not as noise.
- **Off the middle.** A scroll-driven effect on a list of cards develops a card as it enters and dissolves it as it leaves. The card in the middle of the screen, the one being read, is clean. Map the effect to the card's distance from the centre of the viewport, with a clear band in the middle at least 40% of the screen tall.
- **Once.** A hover dither on a card that is also dithered on scroll and also behind a dithered section seam is three effects saying the same thing. Pick one per surface.

## Autoplay that respects the reader

Use autoplay only when the items are short and the section works without it. The rules, all in the snippet below:

- It moves on once the item has been read: a linger from its word count (about 250 ms per word, at least 4 s), not a fixed 3 s.
- It pauses when the section is off screen, when the tab is hidden, while the pointer is over it or focus is inside it, and it never starts under reduced motion.
- The names of the items are the controls to jump with. No arrows-only carousel, and no "04 of 08" counter (house rule 3): a progress tick on the current name says where you are.

```js
// autoplay(root, items, show): items are elements, show(i) displays item i
function autoplay(root, items, show) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return { stop() {} };
  let i = 0, timer = 0, seen = false, held = false;
  const linger = (el) => Math.max(4000, el.textContent.trim().split(/\s+/).length * 250);
  const run = () => {
    clearTimeout(timer);
    if (!seen || held || document.hidden) return;
    root.style.setProperty('--linger', linger(items[i]) + 'ms');   // for the progress tick
    timer = setTimeout(() => { i = (i + 1) % items.length; show(i); run(); }, linger(items[i]));
  };
  const io = new IntersectionObserver(([e]) => { seen = e.isIntersecting; run(); }, { threshold: 0.35 });
  io.observe(root);
  const hold = (on) => () => { held = on; run(); };
  root.addEventListener('pointerenter', hold(true));
  root.addEventListener('pointerleave', hold(false));
  root.addEventListener('focusin', hold(true));
  root.addEventListener('focusout', hold(false));
  document.addEventListener('visibilitychange', run);
  return { go(k) { i = k; show(i); run(); }, stop() { clearTimeout(timer); io.disconnect(); } };
}
```

## A tool on one screen

A calculator, a configurator or a quote builder is a tool, and a tool is used, not scrolled.

- **Desktop:** everything on one screen at 1440x900 and 1280x720. Choices on one side as tiles to tap, the answer printed on the other, both inside `height: calc(100svh - header)`. If the choices do not fit, the choice panel scrolls inside itself with cues (below); the answer never scrolls away.
- **Phone:** the choices fill the page, the answer is docked along the bottom as one line (the total and a button), and the full breakdown opens in a sheet over the page.

```css
.tool { display: grid; grid-template-columns: 1.15fr 1fr; gap: 2rem; height: calc(100svh - var(--header-h, 72px)); }
.tool__choices { overflow: auto; overscroll-behavior: contain; }
@media (max-width: 899px) {
  .tool { display: block; height: auto; padding-bottom: 6rem; }
  .tool__answer { display: none; }
  .tool__dock { position: fixed; inset: auto 0 0; padding: .75rem 1rem calc(.75rem + env(safe-area-inset-bottom));
    display: flex; align-items: center; justify-content: space-between; background: var(--bg); border-top: 1px solid var(--rule); }
}
@media (min-width: 900px) { .tool__dock { display: none; } }
```

```html
<div class="tool__dock"><b class="total">$0</b><button type="button" onclick="sheet.showModal()">See the breakdown</button></div>
<dialog id="sheet" class="sheet"> ... the same answer, full height ... </dialog>
```

Amounts the visitor can change are printed like the rest of the answer and become editable on tap, instead of a column of bare number inputs:

```js
// <button class="amount" data-value="24">$24</button>: tap to type a new amount
document.addEventListener('click', (e) => {
  const b = e.target.closest('button.amount');
  if (!b) return;
  const input = Object.assign(document.createElement('input'), {
    type: 'text', inputMode: 'decimal', value: b.dataset.value, className: 'amount amount--edit',
  });
  input.setAttribute('aria-label', b.getAttribute('aria-label') || 'Amount');
  let closed = false;
  const done = (keep, refocus) => {
    if (closed) return;
    closed = true;
    const v = parseFloat(input.value.replace(/[^\d.]/g, ''));
    const changed = keep && Number.isFinite(v) && v >= 0;
    if (changed) { b.dataset.value = String(v); b.textContent = '$' + v.toLocaleString(); }
    input.replaceWith(b);
    if (refocus) b.focus();                 // after a key; after a click elsewhere, focus stays there
    // its own event name, sent once the button is back in the page (the input fires a native change)
    if (changed) b.dispatchEvent(new CustomEvent('amount', { bubbles: true, detail: v }));
  };
  // preventDefault: focus is back on the button before the key finishes, and Enter would press it again
  input.addEventListener('keydown', (k) => { if (k.key === 'Enter' || k.key === 'Escape') { k.preventDefault(); done(k.key === 'Enter', true); } });
  input.addEventListener('blur', () => done(true, false));
  b.replaceWith(input); input.focus(); input.select();
});
```

Give `.amount--edit` the same font, size and width as the printed amount (`font: inherit; width: 6ch`, at least 16px so iOS does not zoom), so the line does not jump.

## Inner scroll areas that say they scroll

An inner panel with a hidden or thin bar looks finished when it is cut off. Show that there is more:

```css
.scroller { overflow: auto; scrollbar-width: thin; }
.scroller[data-more~="down"] { mask-image: linear-gradient(#000 calc(100% - 3rem), transparent); }
.scroller[data-more~="up"] { mask-image: linear-gradient(transparent, #000 3rem); }
.scroller[data-more~="up"][data-more~="down"] { mask-image: linear-gradient(transparent, #000 3rem, #000 calc(100% - 3rem), transparent); }
```

```js
// marks which edges have more, and keeps a "6 more lines" note up to date
function cues(el, note, rows = '.row') {
  const update = () => {
    const more = [];
    if (el.scrollTop > 2) more.push('up');
    if (el.scrollTop + el.clientHeight < el.scrollHeight - 2) more.push('down');
    el.dataset.more = more.join(' ');
    if (note) {
      const bottom = el.getBoundingClientRect().bottom;
      const below = [...el.querySelectorAll(rows)].filter((r) => r.getBoundingClientRect().top >= bottom - 4).length;
      note.textContent = below ? `${below} more ${below === 1 ? 'line' : 'lines'}` : '';
      note.hidden = !below;
    }
  };
  el.addEventListener('scroll', update, { passive: true });
  new ResizeObserver(update).observe(el);
  update();
}
```

The note sits under the panel, in the style's data font. The panel also gets the style's thin bar (`sauce-scrollbar`).

## A row that becomes a rail on phones

Three to six items that sit side by side on a desktop (rooms, prints, plans, bikes) need not stack into a long column on a phone. They become a rail that snaps, with the next item showing at the edge so the reader sees there is more:

```css
@media (max-width: 760px) {
  .rail { display: flex; gap: 12px; overflow-x: auto; overscroll-behavior-x: contain; scroll-snap-type: x mandatory; scroll-padding-inline: 16px; padding-inline: 16px; scrollbar-width: none; }
  .rail > * { flex: 0 0 82%; scroll-snap-align: start; }
}
```

- **The next item peeks.** 80 to 86 percent of the width per item, never 100: a rail with nothing at its edge looks like one card.
- **It says where you are.** The items' names (or small marks) under the rail are the controls to jump with and show the current one; no arrows alone and no "2 of 5" counter.
- **It is reachable.** The rail takes focus with a label, the arrow keys move it, each item can be tabbed to, and reduced motion jumps instead of gliding.
- **It never takes the page.** Sideways only; a vertical swipe on the rail scrolls the page as usual, and the rail stays inside its section's width (`overflow-x` on the rail, never on the body).
- **Only for peers.** A rail is for items of the same kind the reader compares by eye. Steps, a timeline or prices stay in reading order down the page.

## Prices in one place

A price is an offer: it needs what it includes, what it does not, and a way to buy it. A lone price somewhere else ("From $6,500" in a services list, a figure in an FAQ answer) gives the number without the offer, and readers treat it as a filter. Keep every price on one pricing section or page, each with what it includes, and point to it from anywhere else ("Every price is on the pricing page"). The exception is an offer that opens the page: a price with what it buys, in one line, as the first thing said. If the owner says they do not want prices on the site, there is no pricing section either.

## One object from the style's world

When a section is a grid of identical cards, ask what the items would be on the style's own paper, and build that:

| Style world | The object |
|---|---|
| Print, riso, broadsheet | A column of classified ads; a contents page with folios |
| Receipts, ledgers, shops | One long receipt, a line per item, the total at the foot |
| Field guides, almanacs | A specimen plate with labelled figures |
| Transit, civic | A timetable or a line map with a stop per item |
| Dark, cosmic, product | A stack of layers, an exploded view, a pile of cards |
| Menus, food | A menu card with sections and a house special |

The object holds the items; the items do not each become a little poster. If the section still needs a grid after this, it is probably a gallery of work, where a grid is the object.
