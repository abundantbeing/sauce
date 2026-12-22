# Type

A style deals its faces, weights and a size scale. This file is how to set them, so the page reads as decided rather than typed.

## 1. Few sizes, far apart

- Five sizes at most on a page. One display size, one text size and one small size carry it; a lead and a heading size exist when the design needs them.
- On a desktop the display size is at least four times the body size. Nothing sits between the lead and the heading unless the design truly needs a sixth step.
- Resist a subheading size for every card and label. If two sizes look almost the same, make them one size.
- The display size belongs to the hero blueprint, written as a `clamp()` and bounded on phones and very wide screens. A headline that leads the page is big: about 7 to 10vw on a desktop and 12 to 20vw on a phone, where it takes most of the width. A timid hero headline at 4vw is the commonest way a page looks unfinished.
- Small sizes keep a floor, at every width: 12px for a small label beside something else, 13px for anything that is read (a caption, a price, a line of help), 16px for form fields. Write them as `max(12px, ...)` or a `clamp()` whose minimum is the floor.

```css
:root {
  --t--1: clamp(.8125rem, .79rem + .1vw, .875rem);   /* captions, legal, mono data */
  --t-0:  clamp(1.0625rem, 1rem + .25vw, 1.1875rem); /* running text */
  --t-1:  clamp(1.25rem, 1.1rem + .7vw, 1.625rem);   /* lead */
  --t-2:  clamp(2rem, 1.3rem + 3.2vw, 4rem);         /* section heads */
}
```

## 2. Display type

- **Leading** 0.9 to 1.05; tighter, down to about 0.82, for one or two words in capitals or a condensed face. A two-line serif headline wants 1 to 1.06. At two lines, check that no descender touches the line below.
- **Tracking** follows the size: about -0.02 to -0.05em at display sizes, close to 0 at text sizes. Set it per step, not once for every heading. Capitals at display size take 0 to +0.03em. A small label in capitals, where the style sets labels that way, needs air: +0.08 to +0.16em at 12 to 14px, and only on a few labels, never every heading (the audit warns on `tracked-caps`).
- **Optical edge.** Pull a large headline left by 0.04 to 0.06em when its first letter is round or diagonal (O, C, A, T, W), so it lines up with the text under it.
- No text shadow, outline stroke or gradient fill on display type.
- Type that must span the screen is fitted by measurement after its font loads, never sized by a guess for one face.
- **Break it by hand.** A hero headline is written as two or three short lines of a few words each, broken where the phrase breaks, with the lines close in length or one deliberately short. Let the browser wrap body text, never a headline. A headline can sit behind or around the subject of the picture when the picture has a clear subject; the words stay readable where they cross it.

## 3. Text

- Measure 45 to 75 characters a line. Body 16px to 18px on a phone and a desktop alike.
- Leading 1.45 to 1.6 for running text, 1.3 to 1.4 for a lead.
- Light text on a dark ground looks heavier: take one step off the weight, or add 0.01em of tracking, and add a little leading.
- Paragraphs are separated by space or by indent, never both.
- Secondary text is the same face in the secondary ink. It is not a lighter weight, and it is never under 13px.
- No centred paragraph longer than three lines. No justified text.

## 4. Faces

- One family is normal, and two is the limit. Each face has one job. Do not add a third for labels, numbers or quotes.
- Italic is for titles of works and for real emphasis inside running text. It is never a decoration on a headline.
- A display face drawn for large sizes does not set body text.

## 5. The details that make type look set

- Curly quotes and apostrophes, and a real ellipsis.
- `font-variant-numeric: tabular-nums` where figures line up. Oldstyle figures can suit serif running text.
- Links: underline offset about 0.15 to 0.2em, thickness about 1px, so the line clears the descenders.
- Headings: `hyphens: none`. Space above a heading is at least twice the space below it.
- The text selection, the caret and the focus ring take the palette. `base.css` sets them, and house rule 21 requires them.
- The selection follows each section. A section with its own ground declares its own `--bg`, `--ink`, `--accent`, `--on-accent` and `--accent-ink` (never paints with other variables), so `::selection`, which reads them on the element it selects, changes with it. Display type set tighter than 1 selects by its ink alone, with no box, so one line's box never covers the line above: `base.css` does it for headings and `.display`, and anything else tight takes `data-tight`. The audit fails `selection-overlap` and `selection-ground`.
- Do not change a link's weight on hover, because the line reflows.

## 6. Mistakes the checks miss

- A headline that passes the two-line rule but breaks badly: an orphan word on line two, or a break through a phrase. Author the break.
- Display type so tight that letters touch, or so loose that the word falls apart.
- A hero followed by section headings almost as large. One size must dominate each screen.
- Everything bold. When every line is emphasised, none of them is.
- Light text on dark set at the weight it had on light.

## Hosting the files

A font from somebody else's server is a request nobody needs and a face that may not come. Keep the files in the site:

1. `npm pack @fontsource-variable/<name>` (or `@fontsource/<name>` for a face with no variable cut) fetches the open licence and the woff2 files, and installs nothing. Unpack it, take the subset and the weight the page uses, put them in `fonts/`.
2. Declare each with `@font-face`, `font-display: swap`, and the real range for `font-weight` and `font-stretch`. Preload the one in the first headline.
3. Set `size-adjust` and `ascent-override` on a local fallback when the swap moves a line.

A client's own licensed faces come as files from the client. No network? Set the page in the fallback, and say which files are missing.
