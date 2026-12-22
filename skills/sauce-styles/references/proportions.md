# Colour: whose, how much, where

## Any style, any colours

A style is its idea, its material, its type, layout, components, motion, header, footer and scrollbar, and every one of those is a reference to draw from, not a set to copy. A site built from a style can take its idea and leave its fonts, set its own scrollbar from its own world, and lay its pages out for what this client has to say. What the brief asks for wins over what the style happens to do. The palette is the plainest case, a starting point and never a rule: riso-broadsheet works in forest green and amber, darkroom in navy, flyer-wall in a client's two brand colours. Put any style in any brand's colours in seconds:

```bash
python3 scripts/recolor.py <style> --paper "#F3EEE4" --ink "#0F3B2E" --accent "#E8A33D" --out brand.css --art-dir art
python3 scripts/recolor.py <style> --brand "#2E5BFF" --out brand.css   # one colour: paper, ink and accent are derived
python3 scripts/recolor.py <style> --generate --mood ocean --ground colour --seed 7f3a --out brand.css
```

It writes a brand override (load it after the style's `tokens.css`) with every role in light and dark, mixed in OKLab and pushed until every text pair passes 4.5:1, and, with `--art-dir`, the style's art and comp prompt blocks rewritten in the brand's inks so generated art matches. In the specimen, the Paper, Ink and Accent pickers re-skin any style live and copy the exact command. Keep the style's proportions (one ground, one ink, one accent used where the style uses it); change the colours freely.

**Off the paper.** Most of the library is drawn on a light paper, and a pack where every site is cream is a rut. When the client has no brand colours, or the brand leaves the ground open, generate one: `--generate` takes a mood (eighteen of them in `scripts/moods.json`, round the whole wheel, some vivid and some muted) and a ground (`paper`, `light`, `dark`, or `colour`, a saturated field the whole page sits on), and the seed picks exact OKLCH values that are then solved for contrast like any other palette. The dealer (`sauce/scripts/deal.mjs`) rolls the ground against the last builds, so the next site is not on the same stock as the last three, and rolls the mood away from the hue family of the last builds, so two purple sites never follow each other. A style's own ground is listed in `styles/index.json` (`ground`). A style whose accent is part of its idea, like the darkroom's safelight red, names it in its `kit.json` (`"accentHues": [22, 34]`), and a generated palette keeps that accent in any mood; a style that must never take some accent names those hues there too (`"banHues": [[100, 155]]`). Rerun `scripts/index.py` after changing either.

## Proportions

Take the colours from the subject before reaching for a palette. Sample the ground from the haze of the hero picture, the ink from its darkest shadow, and the accent from one thing in it that is already loud; a product's own wrapper, label or paint is the palette. A page with variants (flavours, models, seasons) gives each one a ground and an ink sampled together as a pair, and switches both at once.

Decide the shares before colouring anything, then check them in the screenshot:

- **Ground** holds 70 to 90 percent of the screen.
- **Ink** sets the text, and at most one section inverts it.
- **Accent** stays under 5 percent of any screen. It marks the action and at most one other recurring thing. The moment it appears in five places, it stops meaning "here".
- **Surfaces** differ from the ground by one tone step (2 to 6 lightness points), not by a shadow and not by a line.
- **No pure black or white.** The ink leans toward the ground's hue and the ground toward the ink's: a warm paper takes a brown-black, a cold steel a blue-black, and a dark theme's ground is a deep tone of its world, never #000. The source scan warns on a pure `--ink` or `--bg` (`pure-ink`).
- **Running text** is in the full ink. Grey is for secondary notes, and secondary text on a coloured field comes from that field's own ink, never from a generic grey.
- **Dark themes** take their depth from a lighter surface step, never from a glow. Check the secondary text against its ground at 4.5 to 1.
- **Colourful content, quiet frame.** When the pictures, products or charts carry strong colour, the interface steps back to near-neutral ground and ink and keeps the accent for the action alone. Two loud things side by side make neither loud.
- **Greys and shadows lean toward the scene.** A grey, a rule or a shadow takes a little of the ground's hue (a warm paper gets warm greys, a night scene blue-grey shadows); a neutral grey on a coloured page reads as dirt.
- **A dark close stays in the family.** A dark band or footer at the end of a light page is the brand hue at about 8 to 12 percent lightness, not a neutral near-black, so the page ends in its own colour. Grounds that change down the page stay in one hue family and step in lightness.

`type.md` has the type scale, display setting and the details that make type look set.
