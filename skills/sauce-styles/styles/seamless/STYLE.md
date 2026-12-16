# seamless

**The photographer's seamless paper sweep.** A roll of coloured paper is pulled down from the bar, curved across the studio floor, and the product stands on it alone with its own soft shadow under it. There is no horizon, no room, no props: only the colour, the thing and the light. This style is that set. The whole page is the colour field, the product is the only object on it, and a new product brings a new roll of paper down with it.

![sample](sample.webp)

## Fits

Packaged goods, drinks, snacks, coffee, beauty and skincare, fragrance, fashion and accessories, shoes, small homeware, toys, independent shops, product launches. Anything sold as an object you can hold, photographed on its own.

Does not fit: services with nothing to hold, software, long reading, anything where the product is a place or a person.

## What it replaces

The shop template: a white page with a hero banner of lifestyle photography and a "Shop now" button, a grid of product cards with a grey square background and a heart icon, "Free shipping over $50" in a top strip, a carousel of five stars, pastel gradient blobs behind a floating can. Here each product stands on its own colour of paper with a real shadow, the page is that colour from edge to edge, and the name, the price and one fact are set large around it.

## Palette

| Role | Light (the sweep, default) | Dark (lights down) | Use |
|---|---|---|---|
| `--bg` | #F3A53C | #20160A | the paper: the whole page |
| `--bg-2`, `--bg-3` | #F6B556, #F9C470 | #2B1E0F, #382814 | where the light falls on the sweep: lighter, never darker |
| `--floor` | #E8962E | #170F06 | the floor of the sweep under the product, one band per product |
| `--ink` | #1A1206 | #FFF1DC | text, set from the paper's own dark |
| `--accent` | #1F2EAE | #F3A53C | the one action and the price |
| `--accent-ink` | #1F2EAE | #F7B858 | accent as text |

The paper colour is the product's, not the style's. Each product (or each variant) gets its own roll, made with `scripts/recolor.py <brand> --generate --ground colour --out brand.css` or from the pack colour, and the set the product stands in (the stage and its picker) takes that colour while the product is on it. The rest of the page keeps the house roll, so a pick never repaints the header, the story or the footer. Two neighbouring products never share a roll. Secondary text is the paper's own dark, never grey.

## Type

- **Display:** Darker Grotesque 900, set very large and very tight, lower case, the product's name crossing behind the product at hero size (the product stands in front of the word).
- **Text:** Schibsted Grotesk for running text, 400 and 600.
- **Data:** Sometype Mono for the price, the size, the volume, the shade code: the facts printed on the pack.
- One word or name is huge per screen; everything else is small and plain, set on the paper with no box behind it.

## Layout

- **Hero:** the sweep. One product, cut out with real transparency, standing in the middle of the screen on the floor of the sweep with its soft contact shadow; its name set huge above it, the product touching at most the bottom edge of the letters so the name reads whole at every width; the price, one line about it and the action in the lower corners. The paper is the product's colour from edge to edge.
- **The set:** the range as objects standing on one long floor at their true relative sizes, each with its shadow, the name and price under each in plain type. Moving across the set rolls each product's paper in behind it. Never cards, never a grey square behind a product.
- **The turn:** a product page turns the object (a short image sequence or a 3D model through `sauce-stage`) as you scroll, the facts arriving beside it one at a time.
- **Close-up:** one detail photographed large (the texture, the cap, the stitch), full width, on the same paper.
- Ingredients, materials and sizes as a plain list set like the back of the pack.
- One section may invert to `--ink` with the paper colour as text: the brand's one sentence.

## Components

- Buttons are solid accent blocks with the label in Schibsted Grotesk 600, square corners; the secondary is underlined text.
- Variant pickers are paper swatches: a short strip of each roll's colour, the chosen one taller.
- The bag is a count beside the word "Bag" in the header, no icon.
- No cards, no grey image backgrounds, no hearts, no star carousels, no gradient blobs.

## Motion language

The studio between shots: paper comes down, things are set down, the light is fixed.

| Move | What it does |
|---|---|
| New roll | When the product changes, the next paper colour unrolls from the top of the screen over the old one (clip-path, 0.8s, the ease-out), and the floor band follows a beat later. |
| Set down | A product arrives by being set down: it drops the last 12 px onto the floor and its shadow tightens and darkens under it as it lands. No bounce. |
| Turn | On the product page the object turns as you scroll, tied to the scroll and never on its own. |
| Light | Nothing glows, nothing shimmers. The light on the sweep is fixed, as in a real studio. |

Reduced motion: the paper changes colour at once, products are already standing, the turn shows the front view and a row of the other angles.

## Signature interaction

**Change the roll.** Every product owns a roll of paper. Picking a product or a variant (a flavour, a shade, a colour) pulls its roll down behind that set alone: the section the pick was made in changes to that colour, its text and action solved for contrast on it, while the product is set down in the middle. Sections further down keep their own rolls, and the header keeps the house colours. Only a visitor's own theme control changes the whole site. On a range page, scrolling across the set does the same, product by product. The rolls hang as swatches at the top of the set, so the visitor can also pick by colour.

## Art direction

This style lives on product photographs: each product shot straight on (and at three-quarters) on a seamless sweep, cut out with real transparency so it can stand on any roll, with its own contact shadow kept as a separate soft layer. With the client's real packshots, cut them out and keep the shadow. With image generation, `art-style.txt` makes packshots that match; label them as stand-ins until the real product is shot. Without either, the style draws the product's shape in flat colour with a soft shadow and says so in the report.

## Navigation

- **Header:** thin, 64px, no background, set straight on the paper so it changes colour with it. The shop's name on the left in Darker Grotesque, the range, about and stockists in the middle, "Bag 2" on the right.
- **Theme control** (two-theme sites only): "Lights" on and off, a single word that switches.
- **Phone:** the name, "Bag" and "Menu". The menu is the set of rolls: each product line as a full-width band of its paper colour with its name large, tapping one pulls that roll down.

## Footer

The end of the shoot. The paper rolls up to show the last roll of the range in the brand's own colour; the last product standing on it with one line and the action; the brand's name set across the full width of the paper; the essentials (stockists, delivery and returns, contact, the socials); the legal line. On phones the product and the action come first.

## Scrollbar

The page rail is a roll of paper on its bar: the core is the marker, and the paper it has let down behind it is the part you have read, in the next roll's colour; strips of tape mark the sections; at the end the paper curves into the floor (`skin: 'seamless'`). Second type: `fill`, for a range page: the page fills with the roll you are on, colour by colour.

## Rules of this style

- Allowed here: a saturated colour as the whole page, one product alone on it, a name set huge above the product, a different colour per product.
- Banned here: white or grey product backgrounds, product cards, lifestyle stock photography in the hero, gradient blobs, floating products with no shadow, drop shadows on type, more than one product in the hero, a colour that fails contrast with its text.
