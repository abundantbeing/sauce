# Drawn art: the last fallback, done properly

When no generator is set up and no honest picture exists, draw the subject. A drawing is the last choice, never the cheap one: it has to be good enough that nobody misses the photograph. Tell the person which pictures are drawn stand-ins as you start, and again in the report.

## Draw the subject, not the category

- Draw this client's thing: the ferry with its own funnel colours, the bakery's actual oven door, the trail's real ridge line. A drawing of "a boat" or "bread" is clip art.
- Work from a reference. Find a real picture of the object (the client's photo, a public-domain picture from `sourcing.md`) and take its proportions from it: the ratio of height to width, where the parts sit, the one detail that makes it this object. Never draw from a remembered icon.
- One focal object per picture, with its ground: a shadow, a floor line, the water it sits in. Nothing floats unless the style floats things.

## One graphic language, taken from the style

The drawing speaks the style's material, so a set reads as one hand.

| Style material | Drawing language |
|---|---|
| Print (riso-broadsheet, flyer-wall, menu-card) | Flat areas of one or two inks, overprinted where they meet, the second ink offset 2 to 4px; halftone dots for tone |
| Technical (datasheet, exploded-view, gallery, field-ready) | Clean line at two weights, hidden lines dashed, centrelines, no fill but the material swatch |
| Natural history (field-guide, almanac) | Ink line with stipple or hatching for shade, a plate border, the common and Latin name set below |
| Photographic (darkroom, seamless, window-seat, floodlit) | Silhouette and light: two or three flat tones of the ground colour, the light source placed, a real shadow |
| Civic and ledger | Pictograms on a strict grid, one stroke weight, square ends |

## The craft

- **Two stroke weights.** The outline is 1.5 to 2 times the detail line. More weights look unsure. A line in a box that stretches keeps `vector-effect: non-scaling-stroke`.
- **A hand, when the style is made by hand.** Roughen the line layer only, with a seeded filter (`feTurbulence` into `feDisplacementMap`, scale 1.5 to 3), the same seed and scale across the set. Fills stay clean. A technical style is never roughened.
- **Tone by method, not by gradient.** Hatching at one angle, 3 to 5px apart, clipped to the shape; stipple spread by density; halftone dots on a grid. Never a gradient, a glow or a drop shadow.
- **Three levels of detail.** The silhouette reads at 48px, the inner structure at 200px, the texture at 600px. If the silhouette fails at 48px, redraw the silhouette before adding anything.
- **Colours from the tokens.** Draw with `currentColor` and the style's custom properties, so the dark theme and any recolour change the drawing with the page.

## Never

Faceless people with long arms, isometric tech scenes, blobs, stars and sparkles as filler, a laptop with a chart on it, emoji-like faces, a drawing of a screen in place of the real product, or one stock icon set stretched into a picture.

## Check it

Render the set at 1x and 2x on the site's stock, in each theme it ships, beside the reference picture. The drawing passes when it carries the detail that makes the object this one, and a stranger can name the object at 48px. Ship it as inline SVG or an SVG file with `width` and `height`, a `<title>` and alt text, and list it in the report as a drawn stand-in.
