---
name: sauce-imagegen
description: Use when a website needs custom art or a direction - hero pictures, spot illustrations, textures, renders, comps sketched and judged before code - or real pictures found and credited. Also when art shows a white box on iPhone or in dark mode, a generator hangs or hits its limit, or there is no generator at all.
---

# Sauce image generation

Image generation is how a page stops looking like every other page. Two jobs:

- **Sketches.** Before code, generate whole-section comps of how the page could look, two or three at a time, judge them against the brief and keep the strongest. Nobody is asked to pick; the comps are shown only when the person asks for options.
- **Assets.** Commission the art the build needs, all from one style's prompt block, then post-process it so it has real transparency on the site's stock (and a dark twin only when the site has a dark theme) and known dimensions.

The generator runs a manifest through whichever image provider is set up (below). Scripts live in `scripts/` next to this file; call them through `python`.

## Quick start

```bash
python3 scripts/sauce_gen.py check                          # which provider is set up and will run
python3 scripts/sauce_gen.py styles                         # style ids it can find (sauce-styles)
python3 scripts/sauce_gen.py run art.json --dry-run         # read the prompts first
python3 scripts/sauce_gen.py run art.json --jobs 3          # generate (about a minute per image)
python3 scripts/sauce_art.py print art/_source/hero.png --out art --paper "#ECE7F1"
python3 scripts/sheet.py art --png art/_sheet.png --light "#ECE7F1" --dark "#140530"
python3 scripts/sauce_art.py check art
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

## Any provider

`sauce_gen.py check` says which of Codex, OpenAI, Gemini, Replicate or fal will run. An image tool of the agent's own: `--provider prompt` writes the prompts, and `sauce_art.py` finishes what the tool made. Nothing at all: the client's pictures and public-domain ones (`references/sourcing.md`), the rest drawn (`references/drawn.md`), and a hero that needs no art (`deal.mjs --no-art`). `references/providers.md`.

## References

| File | Read it when |
|---|---|
| `references/directions.md` | Sketching compositions before code and keeping the strongest |
| `references/assets.md` | Planning and writing the asset set for a site |
| `references/transparency.md` | Shipping art on light and dark stock, logos, icons |
| `references/sourcing.md` | Finding real pictures in open collections, reading licences, crediting, and the honest-use test |
| `references/drawn.md` | No generator and no honest picture: drawing the subject well enough that nobody misses the photograph |
| `references/prompting.md` | Writing subjects, keeping a set consistent, text in comps |
| `references/motion-plates.md` | A short camera move made from the hero still, with a connected video tool |
| `references/providers.md` | Keys, models, the agent's own tool, or none |
| `references/troubleshooting.md` | Codex hangs, no file, usage limit, wrong model, odd output |
