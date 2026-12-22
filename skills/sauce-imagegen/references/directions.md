# Direction comps: Sauce sketching before code

A direction comp is a generated image of one real section of the page: navigation, headline, copy, the action, the art, at a real viewport size. It is Sauce's own sketch. Two or three compositions side by side let Sauce see, before a line of CSS exists, which one serves what is being built, and keep the strongest. Nobody is asked to pick: the person sees a finished page, not a menu. The comps are shown only when the person asks to see options.

## What counts as a direction

A direction is a **whole section treatment**, not a background picture. Each comp shows:

- the navigation or header, when the section has one
- the real headline and supporting copy at their real sizes (use the client's actual words)
- the action and how it is styled
- the art or media, its crop and how type sits against it
- the layout's proportions at that viewport

Three portrait illustrations labelled "concepts" are not three directions. They are ingredients.

## The run

1. **Write the concept first.** One sentence per sketch about the idea, taken from the subject (`sauce` skill, finding the idea). The sketches should differ in composition and in how they carry the idea, not just in colour: each is a real attempt at the best page for this subject, never a straw man to lose.
2. **Write the manifest.** Per direction, two jobs: `<dir>-hero` with `"viewport": "desktop"` and `<dir>-mobile` with `"viewport": "mobile"`. Name files `<direction>-<section>` so the review page can group rows. If a library style fits, put `"style"` on the manifest or a per-job `"style_block"` with that style's `comp-style.txt`.
3. **Attach what exists.** A screenshot of the current site (`refs`) keeps a redesign honest about content and brand assets. The client's logo or product photo goes in `refs` too, with a `ref_note` that says how to use it ("place this exact logo in the navigation").
4. **Generate, then review.**
   ```bash
   python3 scripts/sauce_gen.py run directions.json --jobs 3
   python3 scripts/sauce_art.py photo directions/_source/*.png --out directions --widths 800
   python3 scripts/sheet.py directions --html directions/review.html --group
   ```
   Read the comps on `review.html` and regenerate any that fail the checks below.
5. **Judge them yourself.** Hold each against the brief and its asks, the idea, the inventory showing on the first screen, the house rules and the juror's passes (`sauce-critique`) as if it were a finished page. Keep the one that is strongest for this subject and say why in a line in the plan. Do not stop to ask; carry on building. When the person has asked to see options, show them `review.html` instead and build the one they choose.
6. **Freeze the parent.** Once a composition is kept, its composition, palette, type character and media treatment are fixed. Generate the remaining sections (one job each: about, work, pricing, footer and so on) with the picked hero and mobile comps attached as `refs` and a `ref_note` such as "Same website as the attached images: same palette, type, spacing, rules and art style. This is a different section further down the same page."
7. **Child variants vary one thing.** "Three options for the cards" means three comps that keep the chosen section and change only the cards. Say so in the subject, attach the chosen comp, and list what must not change.

## Without an image generator: code the directions

When `sauce_gen.py check` finds no provider and the agent has no image tool of its own, the sketches are coded. Build them:

1. Write the concepts exactly as above. A coded sketch is no excuse for three palettes on one layout.
2. Build each hero as one static HTML file in its style: the style's `tokens.css` and fonts, the real name, the real words, the dealt hero form. Pictures come from the client, from public-domain collections (`sourcing.md`) or are drawn (`drawn.md`); a grey box is not a direction.
3. Screenshot each at 1440 and at 390: `node ../sauce-responsive/scripts/sweep.mjs <file url> --widths 1440,390 --themes light --out directions/_shots`. Copy the two pictures of each direction into `directions/` as `<direction>-hero.png` and `<direction>-mobile.png`.
4. `python3 scripts/sheet.py directions --html directions/review.html --group`, the same review page as generated comps.

Judge them the same way; the kept hero becomes the first section of the build. When they are shown, say they are coded sketches, not generated comps, and which pictures in them are found or drawn.

## Checks on every comp

- Text is legible and spelled right at display size. Generated type often garbles small text; that is acceptable in body copy, not in the headline or the navigation. Regenerate if the headline is wrong.
- The comp shows one section, flat, with no browser chrome, device frame or perspective.
- Mobile comps have thumb-sized actions and a headline that fits in two or three lines.
- The sketches really differ. Three versions of the same layout in three colours is one sketch.
- Nothing in the comp is something the build cannot honestly make (a product photo that does not exist, a client logo that is not theirs).

## Turning a comp into code

The comp is a reference, not a tracing. Extract decisions, then build them properly:

- palette: sample the ground, ink and accent, then fix them as tokens with checked contrast
- type: name the type character (condensed grotesque, warm serif) and choose real fonts that match; never guess a font from a raster
- spacing rhythm and alignments: measure the comp at its stated viewport width
- art: commission the real assets with `kind: plate/spot` jobs in the same style; never cut art out of a comp
- copy: use the real words; the comp's filler is not copy

Then build at the comp's viewport first, screenshot at the same width, and put the two side by side. Fix the differences that matter, and say which differences are deliberate.

## Comparison pages for live work

When a site already exists and the person asks to compare options for one section, a generated comp may not be enough: build each option as a temporary local route with the real tokens, fonts and copy, and show them side by side at the target width. Remove the temporary routes once one is kept; never commit them unless asked.
