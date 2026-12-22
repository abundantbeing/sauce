# Sauce Skills: design

The agreed structure for the pack, approved 2026-10-19. Change this file when the structure changes.

## Purpose

A design skills pack for Claude Code, Codex and Hermes. It makes agents design websites the way a design studio does: one concept taken from the subject, a committed style, custom art made with image generation, layouts that hold on every screen, and motion that feels physical. Every rule, style, script and recipe here is written for Sauce.

## Principles

1. **Rules are relative to a style.** A thin rule, a mono label or a violet ink is slop when it is decoration and correct when the style uses it to do a job (a broadsheet's rules are its structure). The only universal ban is ornament that does no job.
2. **Image generation is part of design, not a finishing step.** Sauce sketches compositions as generated comps before code and keeps the strongest itself; art is commissioned from a style's prompt block.
3. **Everything ships checked.** Scripts check what can be measured (overflow, tap targets, image dimensions, transparency, and the tells of unmade design, relative to the style); people judge the rest from screenshots.
4. **Skills are small and composable.** Each one triggers on its own, so Codex or Hermes can load only what they need. A skill opens as one card of 7 KB at most; the detail lives in `references/` and is opened when the card says so (`scripts/check/rules/lean.mjs`).
5. **The first choice is dealt, never the agent's habit.** The dealer reads what is being made and for which trade, then deals what usually repeats: the style, the ground, the hero and its layout, the second screen, the first line, the ending, the header, the pace and the voice. What a person asks for is fixed first and the rest is dealt round it.
6. **A dashboard starts with a question.** What does the person who opens it need to find out first? The answer decides the screen, and the library of openings is a list of questions, not of layouts.

## Skills

| Skill | Job |
|---|---|
| `sauce` | Front door. The run from brief to verified page, the dealer (fifty-four trades, thirteen hero layouts, nineteen dashboard openings), the house rules, finding the idea, the verify pass. |
| `sauce-imagegen` | Codex CLI image generation. Assets (hero plates, spots, icons, textures, share cards, logos) and sketch boards (whole-section comps Sauce judges and keeps the strongest of). Post-processing for real transparency on light or dark stock. |
| `sauce-styles` | The style library. Each style: concept, fit, category clichés, palette (light and dark), type, layout, components, motion language, signature interaction, art prompt block, default art set, starter tokens. |
| `sauce-recipe` | a reference (a client's site, a saved page, a picture) turned into a Sauce style: `recipe.mjs` tastes it at desktop and phone, proposes the roles, checks the style written from it against the library's bar, and draws a tasting board of reference beside style. |
| `sauce-reel` | A showcase film recorded from the real, finished page (slow-motion capture, 60 fps, a virtual camera in Remotion), never a mock-up or a choppy screen recording. |
| `sauce-brand` | Favicon set, app icons, manifest and the social share card, drawn in the site's own style with real type (never an image model's lettering) and checked with the letter-level audit. |
| `sauce-lettering` | The client's name drawn from an alphabet dealt for that client, its strokes made by a tool from the trade, with one reasoned cut, a check of every letter against the rest, a header version and a proof to read back. Only when no logo is supplied. |
| `sauce-responsive` | Rules for every screen size and an in-page audit any browser tool can run. |
| `sauce-motion` | Motion language, recipes, loading screens, transitions, physics, reduced motion, and a drop-in CSS/JS library. |
| `sauce-stage` | a cinematic 3D hero (Three.js) with scroll-directed camera shots, exploded views, drag to look and tap to inspect, rendered as a coloured technical illustration in the style's palette. Replaces a fixed-angle isometric approach. |
| `sauce-scrollbar` | every site ships branded scrollbars on every scroll surface; a page rail per style drawn from its world, branded inner and strip scrollbars, high-contrast fallback. |
| `sauce-nav-footer` | every site gets a designed header, phone menu and footer (and a theme control when it ships two themes); each style specifies its own; an accessible behaviour kit. |
| `sauce-sections` | the sections between hero and footer: one job and one object each, detail a tap away, pictures inside their containers, clean hand-overs from scroll scenes; an expand kit and tested patterns. |
| `sauce-dither-print` | pictures printed in two-colour Bayer dither that come together as you scroll: dots fly home as a card rises, figures print half inked and settle solid; a dependency-free kit with a React wrapper, recipes and a demo. |
| `sauce-speed` | fast loads and smooth frames without changing the look; `frames.mjs` measures load and every-frame costs and names what to fix. |
| `sauce-reduce` | reducing a screen that already exists instead of starting over: the style-aware tells check and inventory test (`tells.js`), `reduce.mjs` to check, save a live page and plate the before and after, four depths and nine passes. |
| `sauce-app` | the inside of the product: nineteen ways a dashboard can open, app shells, figures, tables, forms, states, charts and eight drawings that make a point, with quiet chrome and data that leads; a kit that takes any style's tokens. |
| `sauce-critique` | judging the finished page: a zero-dependency source scan for house rules and tells (`slop.mjs`, with tests), a juror's passes with weights and caps, the fix loop, and polish with steering moves (more heat, less heat, boil down). |

## How image generation plugs in

- `sauce-imagegen/scripts/sauce_gen.py` reads a manifest of jobs and runs `codex exec` once per image with the built-in image tool. It never asks Codex to save files (its sandbox blocks copying out of `~/.codex/generated_images`); it reads the thread id from `--json` events and copies the image itself, so runs can go in parallel.
- Each style folder carries `art-style.txt` (the prompt block every subject is wrapped in) and `assets.json` (the default set to commission). A manifest names a style and the generator appends that block.
- `sauce_art.py` post-processes by kind: prints get "color to alpha" against their paper plus a dark-stock twin, logos keep native alpha or get color to alpha, everything gets WebP sizes and a dimensions manifest so markup can declare width and height.
- Sketch boards: two or three compositions, each a desktop hero and a mobile hero, one image per section; once one is kept, the remaining sections are generated with the kept comps attached as references (`-i`).
- In Codex itself, the agent can call its own image tool and then run only the post-processing. In Hermes, its image provider can stand in for the generator; the manifest and post-processing stay the same.

## Repository layout

```
README.md
install.ps1, install.sh        link skills into ~/.claude/skills, ~/.codex/skills, ~/.hermes/skills, ~/.agents/skills
.claude-plugin/marketplace.json
docs/design.md
skills/<skill>/SKILL.md (+ references/, scripts/, assets/, styles/)
```

## First pass

Styles: riso-broadsheet (publications), field-ready (trades and infrastructure), almanac (spirituality and wellness creators), darkroom (studios and portfolios), datasheet (SaaS, developer tools, AI), menu-card (hospitality), and exploded-view (hardware, developer tools, AI; built on sauce-stage). Second pass: ledger (finance, legal), flyer-wall (music, venues), gallery (architecture, real estate), field-guide (outdoor, travel), civic (nonprofits, education). Third pass, off the paper: floodlit (sport, fitness, events), seamless (packaged goods, beauty, fashion), window-seat (hotels, rentals, trips). Fifteen styles.

One sample plate per style, generated with the pack's own generator, lives in each style folder as `sample.webp`.

## Working rules

- No CI, Actions or dependabot on the repository.
