---
name: sauce-imagegen
description: Use when a website needs custom art or a visual direction - hero plates, spot illustrations, icons, textures, share cards, logos, object or product renders, turnaround sheets for a 3D object, motion plates (a short camera move made from the hero still), or design comps Sauce sketches and judges before any code is written. Also use when generated art shows a white or black box on iPhone or in dark mode, when art pops in without reserved space, when image generation hangs, saves nothing or hits its usage limit, or when no image generator is set up and the site still needs pictures.
---

# Sauce image generation

Image generation is how a page stops looking like every other page. Two jobs:

- **Sketches.** Before code, generate whole-section comps of how the page could look, two or three at a time, judge them against the brief and keep the strongest. Nobody is asked to pick; the comps are shown only when the person asks for options.
- **Assets.** Commission the art the build needs, all from one style's prompt block, then post-process it so it has real transparency on the site's stock (and a dark twin only when the site has a dark theme) and known dimensions.

The generator runs a manifest through whichever image provider is set up (below). Scripts live in `scripts/` next to this file; call them through `python`.

## Quick start

```bash
python scripts/sauce_gen.py check                          # which provider is set up and will run
python scripts/sauce_gen.py styles                         # style ids it can find (sauce-styles)
python scripts/sauce_gen.py run art.json --dry-run         # read the prompts first
python scripts/sauce_gen.py run art.json --jobs 3          # generate (about a minute per image)
python scripts/sauce_art.py print art/_source/hero.png --out art --paper "#ECE7F1"
python scripts/sheet.py art --png art/_sheet.png --light "#ECE7F1" --dark "#140530"
python scripts/sauce_art.py check art
```

Manifest (paths relative to the manifest):

```json
{
  "style": "riso-broadsheet",
  "out": "art/_source",
  "jobs": [
    {"name": "hero-nightshift", "kind": "plate", "aspect": "landscape", "subject": "..."},
    {"name": "dept-tools", "kind": "spot", "subject": "..."},
    {"name": "home", "kind": "direction", "viewport": "desktop", "variants": 3, "subject": "...",
     "refs": ["shots/current-home.png"]}
  ]
}
```

Kinds: `plate`, `spot`, `icon`, `texture`, `share`, `logo`, `photo`, `direction`, `turnaround`, `exploded`. Each adds its own composition rules; the style adds the look (`art-style.txt` for art, `comp-style.txt` for direction comps). `refs` attaches images (a screenshot of the current site, the kept comp, a render) so a set stays consistent.

## Post-processing by kind

| Kind | Command | Result |
|---|---|---|
| plate, spot (art on a paper colour) | `sauce_art.py print` | paper taken out with colour to alpha, plus a `-dark` twin for dark stock |
| logo, icon, cutout object | `sauce_art.py cutout` (`logo` trims) | native alpha kept, or background taken out |
| photo, direction comp, turnaround, exploded | `sauce_art.py photo` | WebP at each width, opaque |
| share | `sauce_art.py share` | 1200x630 JPEG, cover-cropped |
| a sheet of variants planned as a grid | `sauce_art.py cells --grid 2x2` first | one PNG per cell, cut at the quiet line near each planned gutter, ready for the command of its kind |

Every command updates `dimensions.json` and prints an `<img>` with `width`, `height` and `srcset`. Use those numbers in the markup: every image declares its size.

## Rules

1. **Real transparency, never a blend mode.** Do not drop a white-backed print onto the page with `mix-blend-mode: multiply` or `screen`. iPhone Safari skips blend modes and shows the paper as a box. Take the paper out of the file (`print`), and give dark mode its own twin. `references/transparency.md`.
2. **One image per section.** A direction is a set of section comps, one image each, never several sections squeezed into one board.
3. **Never crop or patch an old image to make it fit.** Regenerate it with a better subject or composition. Cutting a sheet along the cells its prompt planned is not cropping: each cell was composed whole.
4. **Look before you use.** Make the review sheet and read it. Check style consistency, legibility at display size, stray text, and the dark twin if there is one. Regenerate any image that misses.
5. **Keep sources out of the shipped folder.** Raw PNGs and logs stay in `_source/`; only processed files ship.
6. **Subjects come from the concept's world** and carry a small story or joke, never "abstract shapes" or "modern tech background". `references/assets.md`.
7. **Real pictures first, where they are honest.** The client's own pictures, then real pictures of its world from open collections, with their licences and credits kept. Generate what is missing. `references/sourcing.md`.

## Sketches before code

Generate two or three compositions, each a desktop hero and a mobile hero, read them on the review page (`sheet.py DIR --html review.html --group`) and keep the one that serves the subject best, saying why in a line of the plan. Then freeze it: generate the remaining sections with the kept comps attached as `refs`. The person never has to choose; when they ask to see options, show the review page and build their choice. The full workflow is in `references/directions.md`.

## Motion plates

When a video generator is connected (a tool of the agent's own or a connected server) and the page has a scene a camera move would tell better than a still, make a motion plate from the kept hero still. It is never stock footage and never a clip for a page that has no still of its own.

- **The still is the first frame.** Attach the processed hero still as the start frame, and the next state as the end frame when the clip should arrive somewhere (the other face of the product, the room the next section is about); the same still at both ends makes a loop.
- **Write one camera move.** "Slow push in toward the bike, eased at both ends, 6 seconds, the light and the paints unchanged, nothing new enters the frame, no text, no people." Name the lens and the light from the still's own brief, so the clip keeps its look.
- **Make the phone its own.** Use the portrait still as the start frame for a second clip, or let the phone keep the still.
- **Look before you use.** Check the first frame against the still, then every second for melting shapes, new objects, letters and a change of light; regenerate any clip that drifts.

The clip then goes to `sauce-motion/references/video.md`: encoding, a poster from its first frame, showing it without a flash, a loop with no seam, and scrubbing it by scroll.

## Any provider

`sauce_gen.py` uses whatever is set up, in this order, and `check` says which: the Codex CLI's built-in tool, then an `OPENAI_API_KEY`, `GEMINI_API_KEY` (or `GOOGLE_API_KEY`), `REPLICATE_API_TOKEN` or `FAL_KEY`. `--provider` (or `SAUCE_IMAGE_PROVIDER`) picks one; `SAUCE_OPENAI_MODEL`, `SAUCE_GEMINI_MODEL`, `SAUCE_REPLICATE_MODEL` and `SAUCE_FAL_MODEL` change the model. Codex, OpenAI and Gemini take reference images; Replicate and fal leave them out and say so. The post-processing is the same for all of them.

- **An image tool of the agent's own** (a built-in tool or a connected server): `--provider prompt` writes each job's prompt to `_prompts/<name>.txt`. Give it to the tool, save the result as the printed name, then run `sauce_art.py`.
- **Codex as the agent:** call the built-in image tool directly with the same prompts, then copy the file out of `~/.codex/generated_images/` and run `sauce_art.py`.
- **Nothing at all:** the run exits 4 and says what to do. Tell the person, then use their pictures and public-domain pictures of the subject's world (`references/sourcing.md`), draw what is left (`references/drawn.md`), and code the directions instead of generating them (`references/directions.md`). The dealer deals a hero that needs no art (`deal.mjs --no-art`).

## References

| File | Read it when |
|---|---|
| `references/directions.md` | Sketching compositions before code and keeping the strongest |
| `references/assets.md` | Planning and writing the asset set for a site |
| `references/transparency.md` | Shipping art on light and dark stock, logos, icons |
| `references/sourcing.md` | Finding real pictures in open collections, reading licences, crediting, and the honest-use test |
| `references/drawn.md` | No generator and no honest picture: drawing the subject well enough that nobody misses the photograph |
| `references/prompting.md` | Writing subjects, keeping a set consistent, text in comps |
| `references/troubleshooting.md` | Codex hangs, no file, usage limit, wrong model, odd output |
