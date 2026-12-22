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

`sauce` is the front door and calls the other seventeen. What each one does is in [skills.md](skills.md), and how a build runs is in [how-it-works.md](how-it-works.md).

## How image generation plugs in

- `sauce-imagegen/scripts/sauce_gen.py` reads a manifest of jobs and runs them through whichever provider is set up: the Codex CLI, or a key for OpenAI, Gemini, Replicate or fal. With none it writes the prompts to files. It never asks Codex to save files (its sandbox blocks copying out of `~/.codex/generated_images`); it reads the thread id from `--json` events and copies the image itself, so runs can go in parallel.
- Each style folder carries `art-style.txt` (the prompt block every subject is wrapped in) and `assets.json` (the default set to commission). A manifest names a style and the generator appends that block.
- `sauce_art.py` post-processes by kind: prints get "color to alpha" against their paper plus a dark-stock twin, logos keep native alpha or get color to alpha, everything gets WebP sizes and a dimensions manifest so markup can declare width and height.
- Sketch boards: two or three compositions, each a desktop hero and a mobile hero, one image per section; once one is kept, the remaining sections are generated with the kept comps attached as references (`-i`).
- In Codex itself, the agent can call its own image tool and then run only the post-processing. In Hermes, its image provider can stand in for the generator; the manifest and post-processing stay the same.

## Repository layout

```
README.md                      the short tour, with the pictures; the detail is in docs/
index.html                     the front page and Volume 1
install.ps1, install.sh        link skills into ~/.claude/skills, ~/.codex/skills, ~/.hermes/skills, ~/.agents/skills
.claude-plugin/marketplace.json
hooks/                         the finish gate, for the Claude Code plugin
docs/                          how it works, installing, skills, styles, scrollbars, questions, this file
skills/<skill>/SKILL.md        (+ references/, scripts/, assets/, kit/, examples/)
showcase/                      Volume 1, Volume 2 and the studio studies
scripts/check/                 every repo rule, run before each commit
evals/                         builds with and without Sauce, judged blind
```

## First pass

Styles: riso-broadsheet (publications), field-ready (trades and infrastructure), almanac (spirituality and wellness creators), darkroom (studios and portfolios), datasheet (SaaS, developer tools, AI), menu-card (hospitality), and exploded-view (hardware, developer tools, AI; built on sauce-stage). Second pass: ledger (finance, legal), flyer-wall (music, venues), gallery (architecture, real estate), field-guide (outdoor, travel), civic (nonprofits, education). Third pass, off the paper: floodlit (sport, fitness, events), seamless (packaged goods, beauty, fashion), window-seat (hotels, rentals, trips). Fifteen styles.

One sample plate per style, generated with the pack's own generator, lives in each style folder as `sample.webp`.

## Working rules

- No CI, Actions or dependabot on the repository.
