# Icons: what makes a favicon good

A favicon is seen at 16 pixels in a browser tab, 32 in a bookmark bar, 180 on an iOS home screen and 192 to 512 on Android and in install prompts. The same mark has to work at all of them.

## What survives 16 pixels

- One mark that fills the square, drawn for this client: the mark `scripts/marks.mjs` drew from the name and the brief, bold and of two or three parts.
- Letters only when the client's own logo is a letter or they ask for a monogram: then one or two, heavy, in a face with a tall x-height. Never a thin or condensed face; the tool switches to the style's text face at 800 weight when the display face is too narrow.
- Two or three flat colours with a strong contrast between ground and mark. No gradients, no shadows, no hairlines, no small detail that needs more than 4 pixels.
- A mark that is recognisable by its silhouette alone.

## The motifs

The motifs hold a letter, so they are for a client whose logo is a letter or who asks for a monogram. Every other site gives its drawn mark as `symbol`.

| Motif | Looks like | Used by |
|---|---|---|
| `ticket` | A notched admit-one ticket with a perforation | flyer-wall |
| `seal` | A stamped round seal with a rim | almanac, field-guide, civic |
| `frame` | A square plate with an inset rule | menu-card, ledger, gallery, datasheet |
| `block` | A solid square with a cut corner | riso-broadsheet, field-ready, darkroom, exploded-view |

Pick another with `"motif"` when the client's world calls for it. If none of them is right for the business, give a `symbol`.

## Monogram

Only when the client's logo is a letter or they ask for one. The tool takes the first letter of the name's first significant word ("The Low Note" becomes L). One heavy letter is the safest mark at 16 pixels. Give `"monogram": "LN"` for two letters when the name is built from two initials; three letters never fit.

## A designed symbol

When a site has a budget for a logo, the icon is that logo's mark, not a drawn motif.

1. Generate the mark with `sauce-imagegen`: `python ../sauce-imagegen/scripts/sauce_gen.py one mark --subject "<what the mark is>" --kind logo --style <style-id> --out art/_source`. A flat symbol on a plain ground, no lettering.
2. Cut it onto transparency: `python ../sauce-imagegen/scripts/sauce_art.py logo art/_source/mark.png --out art` (add `--mode flood` for a solid object whose light parts must stay opaque). The full-size file is `art/mark.png`.
3. Give it as `"symbol": "art/mark.png"` in `brand.json` and run the tool again. An SVG symbol is also copied as `favicon.svg`, which browsers draw crisply at any size.

## Check

Open `icon-32.png`, `apple-touch-icon.png` and `icon-maskable-512.png`. At 16 pixels (zoom a screenshot of the tab down), the mark must still read as the same object. The maskable icon must keep its mark inside the central 80 percent: put a circle over it and nothing may be cut. Under dark mode the tab strip is dark; the ground is a colour, so the icon never vanishes into it.

## Common mistakes

- The logo shrunk to 16 pixels: mush. Make a mark for the size.
- A transparent icon on a dark tab strip: the dark mark disappears. Put it on a ground.
- Only `favicon.ico`: iOS and Android show a blank or a screenshot. Ship the whole set.
- A maskable icon with the mark to the edge: a circular crop cuts it.
