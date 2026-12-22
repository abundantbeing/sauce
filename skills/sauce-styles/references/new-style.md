# Making a new style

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

## What every style keeps

- One idea; every effect answers to it.
- One thing is huge; everything else is set at a modest scale.
- Decoration does a job or goes. A rule, a mono label or a number is right only when it carries structure or real data in that style's world. Never decorative numbering (01 / 02, "No. 01", "Step 2") as section labels.
- Generated art has real transparency on the stock it sits on, in each theme the site ships; never a blend mode to hide a background.
- Every image declares width and height.
