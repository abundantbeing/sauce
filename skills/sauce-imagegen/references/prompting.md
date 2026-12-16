# Prompting the image tool

## How a prompt is built

`sauce_gen.py` assembles every prompt from four parts, in this order:

1. **The instruction**: generate exactly one image; do not write code, run commands or save files; reply "done". This keeps a cheap chat model from wandering.
2. **Composition and kind**: the aspect, plus the kind's rules (a spot is centred with empty stock on all sides; a texture tiles; a direction comp is one flat section with real type).
3. **Subject**: what is in this image. Specific, from the concept's world.
4. **Style block**: the look, word for word the same for every image in the set (`art-style.txt`, or `comp-style.txt` for comps).

Run `--dry-run` and read the prompts before spending generations.

## Keeping a set consistent

- Use one style block for the whole set, unchanged. Do not paraphrase it per image.
- Name the inks with hex values ("deep violet, close to #22074B"). The model will drift a little; the post-processing and the stock forgive small drift.
- Generate the hero first. Attach it (`refs`) to later jobs with a note: "Same series as the attached print: same inks, paper, line weight and halftone."
- **Variants come from one sheet.** When a set is one subject in several versions (four paints of one bike, nine prints in one hand, four cards in one deck), generate them as one image on a planned grid, so they share the light, the lens and the hand: "a 2 by 2 grid of four equal cells on plain #ECE7F1 paper, a clear gutter of paper between them, each cell one whole bike seen from the same three-quarter angle, nothing crossing a gutter". Then `sauce_art.py cells --grid 2x2` cuts it, and each cell goes on to its kind's command. One sheet is also one generation instead of four.
- Keep the same level of detail across the set. A spot at 104 px needs fewer, bolder shapes than a plate.

## Writing a style block

A style block describes a material, not an adjective. Say how the image was physically made:

- the medium (two-colour risograph, copperplate engraving, gouache on board, flat vector, photograph on 35mm film)
- the exact inks or palette with hex values, and the ground
- the mark-making (halftone dots, hatching, flat shapes, grain)
- the edges and frame (fills edge to edge with no border, or floats on empty paper)
- what is forbidden (other colours, gradients, glow, 3D render look, text)

Every style in `sauce-styles` has one; read two of them before writing a new one.

## Text

Art never contains words; set them in HTML. Direction comps need their copy: give the real headline and navigation words in quotes in the subject, keep them short, and expect small body text to be approximate.

## References (`refs`)

`refs` attaches images to the prompt. Uses:

- a screenshot of the current site, for a redesign
- the kept comp, for the remaining sections
- the hero plate, for the rest of an art set
- a render of a 3D object (from `sauce-stage`), for a backdrop plate in the same camera and colours
- a client logo or product photo that must appear as it is

Always add a `ref_note` saying what to take from the reference and what not to copy.

## Iterating

Change one thing per regeneration and say what changed. If two attempts at the same subject miss, rewrite the subject: the idea is wrong, not the luck.
