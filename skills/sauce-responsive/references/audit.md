# What a report means

`scripts/sweep.mjs` opens the page in a headless Chrome and writes `report.md`, `report.json` and the screenshots to `.sauce/sweep`. FAIL means fix it. WARN means fix it or defend it in one sentence.

| Command | What it does |
|---|---|
| `sweep.mjs <url>` | seven widths (1920, 1440, 1024, 768, 390, 360, 320) in light and dark, the whole audit, screenshots |
| `--quick` | the layout checks only, at 24 widths and with larger text; no screenshots |
| `--all` | both, with `--journey`, `--landscape`, `--short` and `--silhouette` |
| `--journey` | loads narrow and widens, and the reverse: catches a layout measured once at load |
| `--short`, `--landscape` | 375x667 and 1440x720; 844x390 |
| `--silhouette` | keeps the shape of the first screen and compares it with the last builds |
| `--reduce`, `--full`, `--wait-for` | reduced motion; full-page pictures; hold until a hero has played |

Above 1024 the page gets a mouse, below it a finger. The audit itself, `scripts/audit.js`, runs in any page: `await sauceAudit()` returns the report, `{ log: true }` prints it, `{ only: ['overflow', 'tap-target'] }` runs those rules alone, `{ navContrast: false }` skips the scroll.

## What counts as seen

- Text in a box of 2px or less is for screen readers, and anything parked above or left of the page is a skip link waiting. Neither is judged.
- Line counts come from the line boxes of the visible text, so padding, hidden spans and decorative children never add a line.

## The quick pass

One load each as a desktop, a tablet and a phone, then the viewport steps through eight widths per device. Where two neighbours disagree it halves the gap until the edge is known to about 4px, so "from 744 to 818" is the range that breaks, not the widths that were tried. One line per element and range, FAIL first, each with a fix: a starting point that names the right property, not a law.

The larger text is the browser's own setting, so it reaches everything sized in `rem`. Only what breaks at 20px or 24px and holds at the usual size is told. Where the setting cannot be reached the root size is scaled instead.

## Layout

- `overflow`: the page is wider than the screen. Only the outermost culprits are named. An element inside an ancestor that clips is not one, nor is a closed drawer parked off the screen.
- `tap-target`: under 24px fails, under 44px fails on a phone and warns above it. A link inside a sentence is exempt, and so is a small target when a 24px circle centred on it touches no other.
- `text-spill`: words past the border of the box drawn round them.
- `clipped`: a box that hides its overflowing words.
- `ink-clipped`: letters sliced by a box that still looks as if it fits, from the real glyph outlines, on one-line text. Text wholly outside its box is a reveal waiting. `data-bleed` marks a bleed on purpose.
- `ink-overlap`: the letters of one line run into the next, compared character by character within a block, from 28px up. `data-bleed` again.
- `half-hidden`: one end of a line sits under the piece beside it, which happens when a panel is pulled over its column with a negative margin and the column stays as wide as it was. Fixed and sticky pieces are left out, since a page scrolls under them, and `data-bleed` marks one on purpose.
- `word-split`: a word in an `h1`, `h2` or `h3` on two lines. Hyphens, dashes and slashes are places to break.
- `lonely-word`: one word on a heading's last line, less than half as wide as the widest line. A line broken by hand is left alone.
- `loose-stop`: a line that starts with a comma, a full stop or a closing bracket, because the mark came loose from the button or link before it. Common where a sentence has live figures in it.
- `label-wrap`: a button's label on three lines, on two when it is 24 letters or fewer, or with one word dropped. A card that is a button is not judged as a label.
- `breaks-apart`: a price or a time over two lines anywhere, or a word cut in two inside a button, a link, a table cell or a name. Addresses and codes are left out.
- `heading-lines`: more than two lines, three on a phone.
- `past-end`, `end-snap`: something drawn below the last element makes the page taller than its content; the page shrank while the sweep waited at the end.
- `scroll-wide`: the page grew sideways at some point while the sweep scrolled it.
- `cls`: layout shift so far; over 0.1 fails, over 0.05 warns.

## Words and pictures

- `text-size`: under 12px anywhere, under 13px on 30 letters or more, or a paragraph under 16px on a phone. Superscripts, drawings and decoration are left out.
- `text-setting`: the page's text hardly grew when the browser asked for 24px.
- `measure`: a paragraph far past 75 characters a line.
- `input-zoom`: a field you type into under 16px. Pickers, switches and file inputs open the system's own.
- `font-fallback`: a face the page declares and uses was never loaded, so every measure made for it is off.
- `picture-contrast`: for words over an image, a film, a canvas or a gradient. The sweep holds the page still and takes three screenshots: as it is, without the words, and with the words in one flat marker colour. The third shows which pixels are letter, the second what is behind them, the first the ink the eye gets, with its opacity and blends. Over a tenth of the letters under 3 to 1 fails; text under 24px (19px when bold) warns under 4.5. The line gives the share, where it is, the worst reading, and how much veil or which ink clears it. Words on a plate of their own are left out, and so are letters covered by something else, disabled controls and decoration marked `aria-hidden`.
- `image-size`, `image-ratio`, `image-alt`: no reserved space, a width and height that are not the file's (in a `<picture>`, the matching `<source>` counts), no `alt`.
- `image-res`: a file too small for the size it is shown at, read from the file itself.
- `zoom-res`: a loupe or hover zoom (`data-zoom="<factor>"`) whose source holds less than it magnifies. `data-zoom-src` names a larger one, `data-zoom-live` says it is drawn at size.
- `selection-ground`, `selection-overlap`: selected text that vanishes into its section, or a highlight that covers the line above.
- `mark-off-screen`: a label within 2px of a side of the screen, from what each canvas last drew (`marks.js`, loaded before the page's own scripts). One inside a sideways scroller is left out.

## First screen

- `hero-height`: the hero stops short of a desktop screen or runs past a phone's. `data-hero-short` marks a short intro on purpose.
- `hero-framing`, on wide screens: the subject is the picture marked `data-hero-subject`, or the largest one. A picture that starts in the bottom 40% of the screen is the next thing peeking in and is left out.
- `mark-covered`: the subject stands in front of the name.
- `look-alike`: the first screen at 1440 and 390 becomes a grid of words, subject, action, menu and empty ground (`silhouette.mjs show` prints it), compared with the newest build of each other project. It warns when the last build, or two of the last six, share its plan, and the finish gate holds the build until it is changed or waived.

## Header and scrollbar

- `nav-lost`: a link seen in the header on a desktop that neither shows on a narrower screen nor sits in what a visible button opens. The audit reads `aria-controls`, `data-nav-open` and `summary`, and presses a menu button to see when those say nothing.
- `phone-bar`, at 600px and below: more than the mark, the menu and one action 48px tall or less.
- `nav-contrast`: header links under 3 to 1 at some point down the page.
- `over-nav`: a fixed or sticky piece on a header link; run again with the pointer on the right edge.
- `sticky-gap`: a bar at least 70% wide that stays more than 8px below where the header ends, with the header shown or hidden.
- `fixed-chrome`: fixed bars over a fifth of a phone's screen.
- `phone-scrollbar`: at 760px and below or on touch, on a page over one and a half screens tall: the system bar, or a rail over 16px across without its tag.
- `thumb-centre`: the track, the thumb and the drawn marker more than 1.5px off one centre line.
- `under-rail`: words within 4px of the page's scroll rail.
- `bare-readout`: a floating number with nothing it names.
- `bounce`: the page has no `overscroll-behavior-y: none`.

## The rest

- `viewport`: no viewport meta, or one that blocks zoom.
- `brand`: a missing tab icon, home-screen icon, share card, description or theme colour, which `sauce-brand` makes.
- `pour`: checked every 12px of scroll. The lid is open once it has moved 2px from where it sat; a piece counts while it can be seen above the mouth.
- `page-error`, `request-failed`, `console-error`: a script that threw, a file that failed or answered 400 and up (an aborted range read does not count), an error written to the console.
- `wait-for`: the `--wait-for` expression was still false after 30 seconds.
