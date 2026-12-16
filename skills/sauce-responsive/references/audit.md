# How audit.js decides

`scripts/audit.js` measures what can be measured about a layout at the current viewport and theme. Inject it into any page, in any browser tool, then call:

```js
await sauceAudit();               // returns a report object
await sauceAudit({ log: true });  // also prints it
```

FAIL means fix it. WARN means fix it or defend it in one sentence. `sweep.mjs` runs it at every width and theme for you.

## What counts as seen

- Text in a box of 2px or less is screen-reader text, and anything parked above or left of the page is a skip link waiting. Neither is judged.
- Line counts come from the line boxes of the visible text, so padding, hidden spans and decorative children never add a line.

## Overflow

- An ancestor that clips horizontally hides the overflow from the page, so the element inside it is not the culprit.
- Only the outermost culprits are reported; their children are usually along for the ride.
- A fixed element parked wholly off the screen (a closed drawer) is left out.

## Tap targets

- Inline links inside running text are exempt (WCAG 2.5.8): the sentence sets their size.
- An undersized target still passes when a 24px circle centred on it touches no other target (the WCAG 2.5.8 spacing exception).

## Images

- In an art-directed `<picture>`, the matching `<source>` carries the size of the file in use.
- With `srcset`, the browser's natural width is already divided by the chosen density, so the audit loads the file to read its real pixels.
- A loupe or hover zoom (`data-zoom="<factor>"`) needs a source that holds the detail it magnifies.

## Text

- Inputs set below 16px make iOS Safari zoom the page on focus. Only fields you type into count; pickers, switches, buttons and file inputs open native UI and never zoom.
- Headings run two lines or fewer on desktop, three at most on a phone.
- Clipped text is a box that hides its overflowing words.
- Clipped ink is subtler: a tight line-height inside `overflow: hidden` or `clip` (the usual masked headline reveal) slices the bottoms off capitals while the box still looks like it fits. It is measured from the real glyph outlines, on one-line text only. Text fully outside its box is a reveal waiting, not a bug. A deliberate bleed carries `data-bleed`.
- Colliding lines: a line-height set for one line (capitals at .8) is too tight the moment the text wraps, and nothing in the box model shows it. Lines are found per character from the glyph outlines and compared within the same block, for type of 28px and up. `data-bleed` marks a deliberate overlap.
- Text selection follows each section's own colours, and on tight lines the highlight of one line never covers the next.
- Split words: a word in an `h1`, `h2` or `h3` whose letters land on two lines, found from the text's own line rectangles. Hyphens, dashes and slashes are break points, so a hyphenated compound may break there.

## The page

- Fixed chrome: bars that stay on screen take reading space, worst on phones.
- Past the end: something drawn below the last element (a start state that moves down, a scale, an absolute decoration) makes the page taller than its content, so it scrolls on past the footer and snaps back when the piece lands or is cut.
- Over the header: a floating piece (a scrollbar tag, a progress readout, a badge, a toast) drawn on the header's links or buttons. Anything fixed or sticky outside the header counts, in whatever state the page is in when the audit runs; the sweep runs it again with the pointer on the page's right edge.
- Hero framing, on wide screens: the subject is the picture marked `data-hero-subject`, or else the largest picture on the first screen. A picture whose top lies in the bottom 40% of the screen is the next thing peeking in, not a cover, and is left out.
- Brand surfaces: the tab icon, the home-screen icon and the link preview, which `sauce-brand` makes.
- Canvas labels: `sweep.mjs` loads `marks.js` before the page's own scripts, which keeps the last batch of text each canvas drew, with its transform. A label that runs within 2px of a side of the screen fails; a label outside its own canvas, or on a canvas inside a sideways scroller, is left out.
- Sticky gap: the header is `[data-nav]`, or a fixed or sticky `header`. The audit stops transitions, then checks every sticky bar at least 70% of the width with a near-solid ground, with the header shown and then hidden (when the page hides it). A bar that stays further than 8px below where the header ends fails.
- Phone scrollbar: below 761px, or on a coarse pointer, on a page more than one and a half screens tall. The system bar fails, and so does a rail, `.sbar` or `[data-page-scrollbar]` whose bar or drawn parts are more than 16px across (its tag is left out).
- Thumb centre: the centre lines of the track's `::before`, the thumb's `::before`, the phone line and head, and the drawn marker, read from their own boxes. More than 1.5px between them fails.
- Phone bar: at 600px and below, the header's visible links and buttons, leaving out the skip link and the menu button. The first is the mark; one more may join it if it is 48px tall or less and inside the bar.
- `font-fallback`: for each face named first on visible text that the page declares with `@font-face`, at least one of its files has loaded; otherwise the text is in a fallback and every measure made for the real face is off.
- While the sweep loads each run (`sweep.mjs`): an exception thrown by the page (`page-error`), a request that fails or answers 400 or above, a 404 font, picture or script included (`request-failed`; aborted requests, such as a video's range reads, do not count), and anything written with `console.error` (`console-error`, WARN).
- While the sweep scrolls (`sweep.mjs`, not `audit.js`): the page's width at each stop (`scroll-wide`), and each `data-pour` moment every 12px of its run. The lid counts as open once it has moved more than 2px from where it sat before the moment; a piece counts while it is visible and above the mouth.
- The viewport meta, and the layout shift so far.
