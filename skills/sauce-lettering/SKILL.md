---
name: sauce-lettering
description: Use when a site or brand has a name but no supplied logo, and the name would otherwise be typed in a display font - a hero, a header, a footer or a share card that needs a wordmark of its own. Draws the client's name from an alphabet dealt for that client, with strokes made by a tool from its trade (cut sheet, folded ribbon, neon, brick, stitch and more), checked letter by letter for reading. Also use for "make a logo from the name", "the wordmark looks like a font" or "draw the name".
---

# Sauce lettering

The name is the biggest brand moment on most pages, and a typed name is the same name on every site that owns the font. This skill draws it. Two things make it the client's own: the **hand** (width, waist, bowls, openings, slant, stress, the shape of the R, the g and the &, all dealt from the client's seed) and the **tool** that makes the strokes, taken from the client's trade. Two bakeries that both pick icing still get two alphabets.

**Never redraw a supplied logo.** A client with a wordmark gives it and it goes on as given. Draw only the name: headlines and running text stay type (`examples/names.html`, a page about lettering, is the one exception). It shows all twenty-one tools on twenty-one invented shops, and six clients in one tool.

## Run it

Node 20, nothing to install.

```bash
node scripts/letters.mjs pick "cake shop in Lyon"              # tools ranked for the trade
node scripts/letters.mjs proof "Marzipan" --tool icing --seed marzipan-lyon \
  --ink "#d8567c" --accent "#8e2747" --ground "#fff1ea" --out brand/name.svg
node scripts/letters.mjs read "<the last row>" --proof brand/name.proof.json
```

It writes `name.svg` for the hero, `name.small.svg` for 40px and under, and the proof. `tools` lists every tool and every cut.

1. **Choose the tool from the trade, not the mood.** Ask what the client does with their hands, or what their name would be made of in their own workshop. `pick` ranks them by the brief. When two fit, take the one no recent build wore.
2. **Seed it with the client** (name and place). Do not fish through seeds for a favourite. Draw another one only when a letter in this name is weak.
3. **Give it the page's colours:** `--ink`, `--accent`, `--ground`, and `--third`, `--fourth` for enamel and tile. With no `--ink` it follows `currentColor`; `--vars` ties it to the page's custom properties.
4. **One cut, with a reason from the brief.** `--cut "A:wave"` for a surf school, `"o:hands"` for a clock mender, `"i:droplet"` for a plumber. If you cannot finish "because the client", leave it out. Never two.
5. **Set the break.** A long name of two words reads better stacked: `"Rivers|House"` sets both lines to one width.

## The reading test

Joined and squared capitals once made "HAUS AUGUST" read as "HAJS AJGUST". So the script compares every letter with every other letter of the same alphabet, at full size and at 26px, redraws what it can and refuses the rest (exit 3). That is a floor. Then read it yourself:

- Open `name.proof.png`. The top is the name at hero size, in one colour on white and on black, and at 26px and 16px.
- The last row is a scrambled line. Type what you see, not what you expect, into `read`. The name ships only when it passes.
- A misread letter: `--form "R=leg"`, `--set "open=1"`, or another tool.

## Put it on the page

`--html` prints the markup: the drawing hidden from screen readers, the name kept as real text inside the heading or home link. Set the height, never the width alone. The small version goes in the header and footer, the large one in the hero, once. The name is the display type, so set everything else in a quiet face; never set a headline in the same tool. If the mark from `sauce-brand` stands beside it, match its height to the capitals and use the same ink.

## What makes lettering look cheap

- A texture on a font. Here the tool decides how a corner, a joint and a curve are built. If you could swap the tool and keep the outline, it is a costume.
- Every letter doing a trick. One cut is an idea, three are a ransom note.
- Letters forced to touch, bars swapped for shapes nobody asked for, an O that is a coffee bean, a globe and a face.
- Shadows, glows, gradients, a tilt. The tool carries its own light.
- Too much detail too small. Brick, stitch and lattice need 120px or more; below 40px use the small file.
- A tool from another trade because it looked good last time.

`references/lettering.md` has what the hand is made of, every tool with its best size and case, the cuts and when each earns its place, and how to fix a name that will not sit.
