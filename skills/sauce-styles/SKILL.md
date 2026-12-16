---
name: sauce-styles
description: Use when choosing or applying a visual style for a website - picking a look for a client's industry or category, setting palette, type, layout and motion language, matching a brand to a style, giving generated art or 3D a consistent look, or designing a new style. Also use when a page looks like a generic template, AI-made, or "like every other site in the category".
---

# Sauce styles

A style here is a whole world, not a palette (any style takes any colours): an idea taken from a physical thing (a risograph broadsheet, a job site marked out for digging, an old almanac), with its palette, type, layout, components, motion language, signature interaction and art direction all answering to that idea. Every style has a light and a dark palette ready (a site ships one of them, or both when it has a reason), passes contrast, and carries prompt blocks so image generation and 3D come out in the same look.

## A style is a reference

A style is its idea, its material, its type, layout, components, motion, header, footer and scrollbar, and every one of those is a reference to draw from, not a set to copy. A site built from a style can take its idea and leave its fonts, set its own scrollbar from its own world, and lay its pages out for what this client has to say. What the brief asks for wins over what the style happens to do. The palette is the plainest case, a starting point and never a rule: riso-broadsheet works in forest green and amber, darkroom in navy, flyer-wall in a client's two brand colours. Put any style in any brand's colours in seconds:

```bash
python scripts/recolor.py <style> --paper "#F3EEE4" --ink "#0F3B2E" --accent "#E8A33D" --out brand.css --art-dir art
python scripts/recolor.py <style> --brand "#2E5BFF" --out brand.css   # one colour: paper, ink and accent are derived
python scripts/recolor.py <style> --generate --mood ocean --ground colour --seed 7f3a --out brand.css
```

It writes a brand override (load it after the style's `tokens.css`) with every role in light and dark, mixed in OKLab and pushed until every text pair passes 4.5:1, and, with `--art-dir`, the style's art and comp prompt blocks rewritten in the brand's inks so generated art matches. In the specimen, the Paper, Ink and Accent pickers re-skin any style live and copy the exact command. Keep the style's proportions (one ground, one ink, one accent used where the style uses it); change the colours freely.

**Off the paper.** Most of the library is drawn on a light paper, and a pack where every site is cream is a rut. When the client has no brand colours, or the brand leaves the ground open, generate one: `--generate` takes a mood (eighteen of them in `scripts/moods.json`, round the whole wheel, some vivid and some muted) and a ground (`paper`, `light`, `dark`, or `colour`, a saturated field the whole page sits on), and the seed picks exact OKLCH values that are then solved for contrast like any other palette. The dealer (`sauce/scripts/deal.mjs`) rolls the ground against the last builds, so the next site is not on the same stock as the last three, and rolls the mood away from the hue family of the last builds, so two purple sites never follow each other. A style's own ground is listed in `styles/index.json` (`ground`). A style whose accent is part of its idea, like the darkroom's safelight red, names it in its `kit.json` (`"accentHues": [22, 34]`), and a generated palette keeps that accent in any mood; a style that must never take some accent names those hues there too (`"banHues": [[100, 155]]`). Rerun `scripts/index.py` after changing either.

## The library

| Style | Idea | For |
|---|---|---|
| `riso-broadsheet` | A one-ink risograph broadsheet | blogs, newsletters, publications, research notes |
| `field-ready` | The job site marked out in utility locate colours before digging | trades, utilities, civil, infrastructure, contractors |
| `almanac` | Today's page of an old almanac, black and vermilion, tonight's real moon | spirituality, wellness, astrology, slow-living creators |
| `darkroom` | Prints developing under the safelight, picks circled in grease pencil | photographers, studios, agencies, portfolios |
| `datasheet` | The product's component datasheet; oscilloscope in dark | SaaS, developer tools, APIs, AI products |
| `menu-card` | Tonight's letterpress menu on cotton card | restaurants, cafes, bars, bakeries, small hotels |
| `exploded-view` | The product is a 3D machine you take apart by scrolling | hardware, devtools, infrastructure, AI, engineering |
| `ledger` | The bound ledger: green-ruled columns, red ink, totals double-underlined, an adding-machine tape | accounting, finance, legal, professional services |
| `flyer-wall` | The wall outside the venue: photocopied flyers on fluorescent paper, tear-off ticket tabs | music, venues, events, nightlife |
| `gallery` | The drawing set and the material board: plans, sections, real materials, walk the plan | architecture, interiors, real estate, luxury |
| `field-guide` | The naturalist's pocket guide and the trail map: plates, contours, walk the trail | outdoor, travel, nature, tourism |
| `civic` | Public wayfinding: programs as transit lines, services as stops, you are here | nonprofits, education, public services |
| `floodlit` | The ground at night under the floodlights: pitch lines, the amber scoreboard, the crowd as points | sport, fitness, events, races, games |
| `seamless` | The photographer's paper sweep: one product alone on a saturated colour, a new roll per product | packaged goods, drinks, beauty, fashion, shops |
| `window-seat` | The view from the window seat: the photograph is the ground, the trip is a line of stops, booking is a ticket | hotels, rentals, trips, rail and tour operators |

Each folder in `styles/` holds:

| File | What it is |
|---|---|
| `STYLE.md` | The style: concept, fit, the category template it replaces, palette, type, layout, components, motion language, signature interaction, art direction, its own header, phone menu, theme control, footer and scrollbar rail, its own rules |
| `tokens.css` | Every role as a CSS custom property, light and dark (with the `prefers-color-scheme` guard; a one-theme site pins its theme with `recolor.py --theme`), fonts URL, fluid type scale, spacing, motion tokens, 3D materials |
| `art-style.txt` | The prompt block for generated art (`sauce-imagegen`) |
| `comp-style.txt` | The prompt block for sketch comps of whole sections |
| `assets.json` | The default art set to commission, as a `sauce_gen.py` manifest with `WRITE:` subjects to replace |
| `kit.json` | The style as a kit: the hero forms that suit it, pools of parts the dealer picks one from per slot, its cliché (the look it is mistaken for) and its recognition signals |
| `sample.webp` (+ `-dark`) | A real generated sample, post-processed with real transparency |

`styles/index.json` is the machine-readable catalogue (`python scripts/index.py` rebuilds it).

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

`references/type.md` has the type scale, display setting and the details that make type look set.

## Choosing a style

1. Read the brief and find the subject's own material: its name, its place, its objects, its printed things. The `sauce` skill's "finding the idea" covers this.
2. Shortlist two or three styles whose world is close to the subject's. A style's industry list is a starting point, not a rule: a bakery with a strong print tradition may suit `riso-broadsheet` better than `menu-card`.
3. Judge them as pictures, not descriptions: sketch a hero comp per shortlisted style with `sauce-imagegen` (`kind: direction`, each with that style's `comp-style.txt`) and keep the one that serves the subject best. The person is not asked to choose a style; they see the finished page.
4. If none fits, make a new style (below), or start from the nearest and change what the brief needs. Borrowing a move from a second style is fine when one idea still leads; two ideas of equal weight give two half-ideas.

## Applying a style

1. Start from `styles/<id>/tokens.css` in the project and change any role the brief needs. Load its fonts, or the faces the brief calls for (the URL is `fonts` in its `kit.json`; self-host and subset for production), then `base.css` (a sound page from the role tokens: media that keeps its ratio, 44px buttons, `.sr-only`, light and dark art twins), then `bridge.css` if the page has anatomy figures or a `sauce-stage` hero (it lets those kits wear the style on a transparent canvas). Set the type from `references/type.md`.
2. Read `STYLE.md` whole before building, and again before each section.
3. Put it in the brand's colours with `scripts/recolor.py` (or keep the defaults). The palette is never fixed by the style; keep its proportions unless the idea needs others.
4. Build the header, phone menu, footer and scrollbars with the `sauce-nav-footer` and `sauce-scrollbar` kits, taking the style's "Navigation", "Footer" and "Scrollbar" sections as a lead and drawing the parts from this site's own idea. Every site gets all of them; never a stock bar, a link-column footer or a grey system scrollbar.
5. Build the signature interaction early; it is what the page is remembered for.
6. Commission the art from `assets.json` after rewriting every `WRITE:` subject from the client's world.
7. Check it in a browser at 1440 and 390 in each theme the site ships (`sauce-responsive`). Open `specimen.html?style=<id>` over a local server to compare against the reference.

## Shared roles

Every style defines the same names, so components, `base.css`, `bridge.css` and `sauce-stage` work with any of them:

`--bg --bg-2 --bg-3` ground and tone steps · `--ink --ink-2 --ink-3` text, all at least 4.5:1 on `--bg` · `--rule --rule-soft` lines · `--accent --on-accent --accent-ink` the signal, the text on it, and the accent when it must be text · `--focus` · `--f-display --f-text --f-data` · `--display-settings --display-weight --display-case --display-track` · `--t--1` to `--t-4` fluid sizes · `--lh-tight --lh-text` · `--gutter --max --section --radius --rule-w --hair` · `--ease-out --ease-in --ease-io --dur-1` to `--dur-4` · `--mat-1` to `--mat-6` materials for figures and 3D.

## Making a new style

Copy `styles/_template/`, then:

With a reference to carry (a client's site, a screenshot, a moodboard picture), taste it first with `sauce-recipe`: its digest proposes the palette, faces, corner and timing, and its `check` and tasting board hold the finished style to these steps.

1. Write the idea as a physical thing in one sentence. If it is an adjective ("clean", "bold", "premium"), it is not an idea yet.
2. Name the category template it replaces, concretely.
3. Take the palette from the world (the inks of the process, the paint of the place, the material of the product). One ground, one ink, one accent, two tone steps; a light and a dark palette, so a site can ship either; `scripts/contrast.py` must report 0 failures.
4. Choose real fonts that belong to that world (check they exist on Google Fonts or are self-hostable), and put their Google Fonts URL in `kit.json` (`"fonts"`). Never Inter, Poppins, Playfair, Space Grotesk, Syne or Instrument Serif as a default.
5. Write the motion language, one signature interaction, the header, phone menu, theme control (for sites that ship both themes) and footer, all from the same world.
6. Write `art-style.txt` as a physical medium with hex inks and a forbidden list, generate one sample (`sauce_gen.py one sample --style <id> ...`), post-process it, and look at it on both stocks.
7. Finish `kit.json`: the heroes that suit it, three versions of each part, the cliché in one concrete sentence and the signals a visitor must see; `"ground": "photo"` when the ground is a photograph, and any `accentHues` or `banHues`.
8. Add a row to the library table above and run `scripts/index.py`.

## Rules every style keeps

- One idea; every effect answers to it.
- One thing is huge; everything else is set at a modest scale.
- Decoration does a job or goes. A rule, a mono label or a number is right only when it carries structure or real data in that style's world. Never decorative numbering (01 / 02, "No. 01", "Step 2") as section labels.
- Generated art has real transparency on the stock it sits on, in each theme the site ships; never a blend mode to hide a background.
- Every image declares width and height.
