---
name: sauce-recipe
description: Use when a build has a reference to carry - a client's current site, a brand's pages, a screenshot, a moodboard picture, "make it feel like this", "match our brand", "use this site as the reference", "pull the style out of this page" - and the look has to become a Sauce style rather than a copy. Tastes the reference in headless Chrome (grounds by area, inks and faces by the text they set, corners, lines, depth, spacing and motion, at desktop and phone), proposes the Sauce roles from what it measured, checks the style written from it, and sets the reference beside the style on a tasting board.
---

# Sauce recipe

A recipe is what a cook writes down after tasting something good: what went in, in what amounts, and how long it cooked. `sauce-recipe` does that for a reference the person hands over, then holds the Sauce style written from it to the same bar as every style in the library.

The reference is evidence, not the answer. A style takes its relationships (how pale the ground is against the ink, how loud the accent is, how large the largest type is, how fast things move) and drops what the reference did by default. Never copy a brand's marks, artwork or code into the style. When the reference belongs to someone other than the client, ask before tasting it.

## Taste

```bash
node scripts/recipe.mjs taste https://example.com --name client
node scripts/recipe.mjs taste ./saved/page.html --name current-site
node scripts/recipe.mjs taste moodboard.png
```

A page loads at 1440 x 900 and 390 x 844. Consent banners are hidden, never accepted. The recipe lands in `.sauce/recipe/<name>/`:

- `digest.md`, to read: grounds by the area they cover on screen, inks and faces by the characters they set, the largest type at each width, corners, lines, shadows, spacing steps, transitions and anything running on load, and whether the page answers reduced motion.
- `digest.json`, the same numbers for the board.
- `first.jpg`, a few screens down the page, and `phone.jpg`.

A picture gives its palette by area and nothing else; a picture cannot say what its type or motion is.

Read the screenshots beside the numbers. Canvas, video and frames are measured as pictures, so a page whose look is a moving picture says so in the digest, and its look is in the screenshots.

## Write the style

The digest ends with proposed roles: the ground, tone steps, inks, accent, rule, faces, corner and timing it measured. They are a first reading. Copy `sauce-styles/styles/_template/` into the project as `styles/<name>/` and follow "Making a new style" in `sauce-styles`, with the digest open:

1. Name the idea as a physical thing from the subject's world. The reference rarely has one; the style must.
2. Keep the relationships the reference earned and move what it did by default. Every move gets a reason in `STYLE.md` (the example says why it left a tasteful-default face and a green rule behind).
3. Faces: a face Sauce never sets as a default (Inter, Poppins, Playfair, Space Grotesk, Syne, Instrument Serif) is replaced by the nearest open face with the same build and job. A tasteful default stays only when it is the brand's real face. A licensed face the style cannot ship is named in `STYLE.md` and swapped for the nearest Google Fonts face.
4. Both palettes, light and dark, even when the reference ships one.

## Check

```bash
node scripts/recipe.mjs check styles/<name>
```

Every file of the template, no `WRITE:` left (the art subjects in `assets.json` may keep theirs until the art is commissioned), every shared role, every palette role in both themes as hex, the contrast pairs `sauce-styles/scripts/contrast.py` checks, no default face in the tokens or the fonts URL, and a finished `kit.json`. Exit code 1 until it is clean.

## Board

```bash
node scripts/recipe.mjs board styles/<name> --taste .sauce/recipe/<name>
```

`board.html` sets the reference beside the style drawn with its own tokens, the desktop screen beside the light palette and the phone beside the dark, then the recipe against the style role by role: Kept, Moved or Changed. Open it beside the reference and judge the relationships, not the pixels. A Moved or Changed row with no reason in `STYLE.md` is a slip; one with a reason is the style doing its job.

## Example

`examples/kiln-log/` is the recipe of the reduced Kiln Log dashboard from `sauce-reduce`, and `examples/firing-chart/` the style written from it: the paper ground, pencil inks and celadon accent kept; the face moved off a tasteful default to the lettering of a kiln's data plate; the rule, corner and motion moved with their reasons. `examples/kiln-log/board.html` is its tasting board.

Then build with the style as with any other: `sauce` runs the page, and `sauce-critique` judges it.
