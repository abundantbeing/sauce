# riso-broadsheet

**A one-ink risograph broadsheet.** Deep violet ink on lilac stock, plus one fluorescent orange mark used only for fills and signals. No radius, no shadows, no gradients. Rules (lines) do the structure, the way they do in a newspaper. One thing on the page is huge, the masthead, and everything else is set at modest newspaper sizes.

![sample](sample.webp)

## Fits

Blogs, newsletters, indie publications, zines, writers with archives, research notes, small labs, community projects, event programmes, podcasts with show notes. Anything whose content is a run of dated entries.

Does not fit: luxury, food, anything whose product must be seen in full colour.

## What it replaces

The blog default: a centred hero with a gradient slab, a serif headline with one italic word, dot-prefixed eyebrow labels, card grids of posts with rounded thumbnails, a stats row, a pill button. Here entries are rows in an index table, images are duotoned into the ink, and the masthead is the only big type.

## Palette

| Role | Light (lilac stock) | Dark (night stock) | Use |
|---|---|---|---|
| `--bg` | #ECE7F1 | #140530 | the stock |
| `--bg-2`, `--bg-3` | #E2DAEA, #D3C8DF | #1D0A40, #2B1553 | tone steps for panels, code, hover |
| `--ink` | #22074B | #E8DFF6 | all text and every rule |
| `--ink-2`, `--ink-3` | #3B2563, #5E4D78 | #CEC0E6, #A193BE | secondary, metadata |
| `--accent` | #FF5A1F | #FF6B33 | fluorescent orange: solid fills and signals only |
| `--on-accent` | #22074B | #140530 | text on an orange fill |
| `--duo-lo`, `--duo-hi` | #22074B, #ECE7F1 | #0E0324, #CDB6F5 | duotone ramp for photographs |

The orange is never text on the stock in light mode (2.6:1). It is a block, a tie-off square, a highlight bar, the active state, the misregistration ghost.

## Type

- **Display:** Archivo at `wdth 62`, weight 900, capitals. The masthead is fitted to the full width of the page by measuring the letters, so it must be measured after the font loads (see the build notes).
- **Text:** Newsreader, 17 to 20px, leading 1.55, measure 60 to 72 characters.
- **Data:** IBM Plex Mono at 13px for dates, entry numbers, counts, read times, tags. Mono here is data, never decoration: if a mono string is not a real value, delete it.
- Section heads are moderate (`--t-2`). Post titles in lists are text size. Only the masthead is huge.

## Layout

- A newspaper grid: 12 columns, gutter `clamp(16px,3vw,36px)`, max 1480px.
- Heavy 2px ink rule above each section; 1px rules between rows. No boxes, no cards.
- The front page: masthead across the full width, a lead entry with a large duotone image, a second tier of four, then department blocks (each with a riso spot print, a count and a sparkline of entries per month), then the index.
- Entries pages are index tables (number, filed date, title, tags, read time). The entry number is real data (its position in the archive), not ornament.
- An article: narrow text column, a contents rail on wide screens, figures full measure, code blocks inverted (ink ground, stock text).
- The footer is a colophon: the ink, the stock, the typefaces and the printer's details.

## Components

- Buttons: square, ink fill with stock text; hover swaps to the orange fill with ink text. A secondary button is a 2px ink outline.
- Links in text: ink, 1px underline offset 3px; hover thickens to 3px orange.
- Inputs: 2px ink bottom rule, no box.
- Tags: plain mono text separated by slashes, never pills.
- Icons are drawn from the print world (a loupe for search, a colour bar for theme, a rack for the menu), never generic sun and moon.

## Motion language

Physical, mechanical, unhurried. Everything is a press or a cable.

| Move | What it does |
|---|---|
| Halftone print-in | Images appear as growing halftone dots until solid (`mask-image` radial dots, `--dot` animated 0 to 7px, 1.5s). |
| Page feed | A new page feeds in like paper from a printer: View Transition, new page unclips from the top and settles 22px. |
| Theme reprint | Switching light and dark reprints the page in halftone (View Transition with a dot mask). |
| Rules pull taut | Dividers sag as slack cables, then pull straight as they rise into view. |
| Misregistration | On hover, the orange layer under a heading shifts 2px out of register and back. |
| Masthead drop | Letters drop in one by one, only after the display font has loaded. |

Reduced motion: no print-in (images show solid), no feed, no reprint (theme switches instantly), cables drawn taut, letters placed.

## Signature interaction (worked example)

For a site whose name meant slacking off, the masthead hangs from a wire and slacks off when nobody is moving (each letter has its own lazy angle and droop, spring physics on a fixed 60 Hz step). A verlet power cable hangs from the wire; drag the plug into the PWR socket and the sign prints itself on, holds a humming orange underprint, current pulses along every cable, and every divider on the page pulls taut. The scrollbar is a plug lowered on a cable with clips at each section, a page map on hover and a socket at the end of the page.

That interaction belongs to that site because it came from its name. A new site in this style needs its own physical idea from its own name: keep the material (ink, stock, rules, prints) and invent the interaction.

## Art direction

Two-colour risograph prints in the style's two inks on the lilac stock (`art-style.txt`). Subjects come from the subject's world and carry a small joke: a person asleep in a hammock strung between server racks; a winged sandal laced with network cable; an unplugged cable beside an empty socket for the 404. Commission: one wide hero plate, one square spot per department, a 404 plate, a footer bookend. Post-process with `sauce_art.py print --paper "#ECE7F1"`, which also makes the night-stock twins.

Photographs from the client are duotoned in CSS: a stack of the photo in `luminosity` over `--duo-hi` with a `--duo-lo` multiply layer, or an SVG `feColorMatrix`. Never ship raw full-colour photos in this style.

## Navigation

- **Header:** a newspaper folio bar. The wordmark in the condensed display face, capitals, left; section links (Front, Entries, Tags, Archive) in the text face; a 1px ink rule under the bar that becomes the 2px heavy rule once scrolled. On wide screens the folio line (volume, number, last filed date) sits under the masthead: real data only.
- **Icons in the chrome are drawn from print:** search is a printer's loupe with halftone dots in its lens; the theme control is a printer's colour bar with a registration crosshair; the menu is a three-unit server rack whose middle LED blinks (in the worked example; a new site picks its own object).
- **Phone:** wordmark left; the icons sit flush to the screen edge in equal square cells divided by ink rules. The menu is an index printed on the stock that feeds down from the bar like paper (clip from the top): sections with entry counts, the search field first, the colour bar at the bottom.
- **Theme change:** the page reprints in halftone (View Transition with a dot mask).

## Footer

The colophon. The masthead name returns at full width (`fitText`), then a colophon paragraph that names the real inks, stock and typefaces, the departments, the "elsewhere" links and RSS. A small riso bookend print (the story's last frame) sits above it; in the worked example the slack cable seats into a socket at the very end of the page. On phones the name stays one line, the groups stack: departments, then elsewhere, then the colophon.

## Scrollbar

The page rail is a plug lowered on an orange cable (`initRail({ skin: 'riso-broadsheet', follow: 'spring' })`): the plug swings a little as it travels, a square clip marks each section, the tag names the section and the percentage read, and at the end of the page the plug seats in a socket that fills orange. It can also carry a hover page map and minutes left on articles. Code blocks scroll on the inverted ink ground with a thin bar in the code colours; the index tables and the search palette use the thin ink bar. Second type: `line`, for a short page or an essay: the reading line under the masthead in orange, printed a hair out of register with the ink. See `sauce-scrollbar`.

## Rules of this style

- Allowed here: thin and heavy rules, mono metadata, violet, numbered entries (real numbers only).
- Banned here: radius, shadows, gradients, cards, pills, a second accent colour, orange text on the light stock, decorative section numbering (01 / 02), any second huge headline.

## Build notes

- Measure the masthead only after `document.fonts.load('900 100px Archivo')` resolves (race it against a 2.5s timeout); keep the letters `visibility:hidden` until then so nothing pops in small and jumps.
- Physics on a fixed 16.667ms step with an accumulator; pause it with an IntersectionObserver when the sign is off screen.
- Every image carries `width` and `height`; prints use the alpha files from `sauce_art.py`, never `mix-blend-mode`.
