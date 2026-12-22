# Planning and writing the asset set

## The set a site usually needs

| Asset | Kind | Count | Notes |
|---|---|---|---|
| Hero plate | `plate` | 1 | The image a visitor remembers. Landscape. Floats on the stock, or full-bleed by design. |
| Section or department spots | `spot` | one per section that needs a picture | Square. Read at the size they will be shown (often 64 to 120 px). |
| 404 | `plate` | 1 | The concept's joke for "nothing here". |
| Footer bookend | `plate` | 1 | The story's last frame, small, lots of empty stock. |
| Empty and error states | `spot` | 1 to 3 | Search with no results, offline, form error. |
| Share card art | `share` | 1 for the site, optionally one per template | Title is set over it later in HTML, never generated. |
| Logo or mark | `logo` | 3 to 6 concepts, then 1 | Flat, two colours. `sauce_art.py logo` gives real alpha. |
| Textures | `texture` | 0 to 2 | Paper grain, a fabric, a surface. Tile-checked before use. |
| Object renders | `turnaround`, `exploded` | per object | For designing a 3D hero object (`sauce-stage`) or a product shot. |

Commission the hero first, review it, then the rest of the set with the hero attached as a reference so the set stays one family.

## Writing subjects

A subject is a small scene from the concept's world, specific enough that only this site could own it.

- **Name real objects.** "A graphics card at three-quarters with one big cooling fan and heat lines rising" beats "technology".
- **Carry a story or a joke.** An unplugged cable beside an empty socket for the 404. An empty hammock between two server racks for the footer.
- **Say the composition.** Where the subject sits, what is empty, what must not touch the edge.
- **One idea per image.** Two focal points read as clutter at spot size.
- **Never ask for text in art.** Words in the picture are set in HTML. (Direction comps are the exception: they need their copy.)

Bad: "Abstract modern hero image for an AI company, blue and purple."
Good: "A tired night-shift robot arm pouring coffee into a mug held by a sleeping engineer at a desk covered in printouts; one desk lamp; lots of empty stock above."

## The hero photograph and its phone twin

A hero picture is briefed for the layout, not picked from the set. Write the subject as a photograph with a director's notes:

- **Where things go.** The plating you were dealt says where the calm is (`deal.mjs` prints it), and the brief asks for exactly that: "the musician and the light fill the upper two thirds; the bottom quarter falls to near-black all the way across, clean dark space for large type". Never ask for an empty left half out of habit. Every generator already leans that way, and so does everybody else's page.
- **The light and the lens.** One source, its colour and direction, haze or no haze; "35 mm film, shallow depth of field, rich blacks, warm amber and deep red only, subtle grain, editorial quality". Name the palette so it joins the page's own colours.
- **The edges are the page.** Where the picture meets the page, brief the page's own ground by its hex ("the bottom quarter falls to flat #0E0B14, no vignette, no texture at the edges"), and keep the picture to two or three hues beyond it. The edge then melts into the ground instead of sitting in a box. `sauce_art.py photo --ground '#0E0B14'` says how much of the edge already matches.
- **Nothing else.** No text, signs, logos or crowds that need to be right.

Then make the phone's picture in a second run with the landscape file as `--ref` and `--aspect portrait`: "the same photograph recomposed as a tall frame for a phone: the subject whole in the upper half (head, hands, the whole instrument), the lower 45 percent falling into deep dark for large type". Never crop the landscape file for a phone; the subject runs off the edge.

Serve both with `<picture>` and `<source media="(orientation: portrait)">`, each with its real `width` and `height` from `dimensions.json`, the landscape `<img>` as the fallback and the lead image (`fetchpriority="high"`). Check the first screen at 1440, 390 and 320 by eye: the subject whole, the name on the calm part. `sauce/references/hero-craft.md` has the rest of the first-screen craft.

## Sizes Codex returns

The built-in tool returns 1536x1024 (landscape), 1024x1536 (portrait) or 1024x1024 (square). There is no 21:9 or 4:1. For a very wide or very tall slot, ask for the subject to sit inside the middle band of the image ("keep the whole scene inside the middle 50 percent of the image height") and let CSS crop the empty stock, or generate a landscape plate and place it at its natural ratio.

## Placement notes

- Declare `width` and `height` from `dimensions.json` on every `<img>`, and an `aspect-ratio` on any wrapper that crops.
- Spots under about 160 px get their small copy (`--widths 256,512`) and `sizes` that match.
- The lead image of the first screen is `loading="eager" fetchpriority="high"`; everything else is lazy.
- Art in a grid shares one crop ratio and one treatment.
