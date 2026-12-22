---
name: sauce-styles
description: Use when choosing or applying a visual style for a website - a look for a client's industry, palette, type, layout and motion language, matching a brand to a style, giving art or 3D one consistent look, or designing a new style - or when a page looks like every other site in its category.
---

# Sauce styles

A style here is a whole world taken from a physical thing (a risograph broadsheet, a job site marked out for digging, an old almanac), with its type, layout, components, motion, signature and art direction all answering to it. It is a reference and never a costume: take its idea and the moves that serve this brief, and make the colours, the faces, the scrollbar and the layout this site's own. What the brief asks for wins.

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

`styles/index.json` is the machine-readable catalogue (`python3 scripts/index.py` rebuilds it).

## Any style, any colours

```bash
python3 scripts/recolor.py <style> --brand "#2E5BFF" --out brand.css
python3 scripts/recolor.py <style> --paper "#F3EEE4" --ink "#0F3B2E" --accent "#E8A33D" --out brand.css --art-dir art
python3 scripts/recolor.py <style> --generate --mood ocean --ground colour --seed 7f3a --out brand.css
```

One colour is enough; the rest is derived and solved for contrast. With no brand colours, generate from the dealt mood and ground. Loaded after `tokens.css`, it changes every role in light and dark, and with `--art-dir` the art prompts too.

**Shares.** Ground 70 to 90 percent of the screen, ink for the words, accent under 5 percent and only where something can be done. Surfaces differ by a tone step, not a shadow. No pure black or white. Take the colours from the subject before a palette: the haze of its picture, its darkest shadow, the one thing in it that is loud. `references/proportions.md`.

## Applying one

1. Start from `styles/<id>/tokens.css`, then its fonts or the ones this brief calls for (self-hosted, `references/type.md`), then `base.css`, then `bridge.css` for anatomy figures or a 3D stage.
2. Read `STYLE.md` whole once, and the part you are building again before you build it.
3. Recolour. Set the type (`references/type.md`).
4. Draw the header, menu, footer and scrollbar from this site's idea, with the style's sections as a lead.
5. Build the signature early. Commission the art from `assets.json` once every `WRITE:` line is this client's.
6. Compare at 1440 and 390 with `specimen.html?style=<id>`.

None fits? Start from the nearest and change it, or make a new one: `references/new-style.md`. With a reference to match, `sauce-recipe` first. A move borrowed from a second style is fine while one idea leads.

## Shared roles

Every style defines the same names, so components, `base.css`, `bridge.css` and `sauce-stage` work with any of them:

`--bg --bg-2 --bg-3` ground and tone steps · `--ink --ink-2 --ink-3` text, all at least 4.5:1 on `--bg` · `--rule --rule-soft` lines · `--accent --on-accent --accent-ink` the signal, the text on it, and the accent when it must be text · `--focus` · `--f-display --f-text --f-data` · `--display-settings --display-weight --display-case --display-track` · `--t--1` to `--t-4` fluid sizes · `--lh-tight --lh-text` · `--gutter --max --section --radius --rule-w --hair` · `--ease-out --ease-in --ease-io --dur-1` to `--dur-4` · `--mat-1` to `--mat-6` materials for figures and 3D.
