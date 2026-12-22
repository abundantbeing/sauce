# Contributing to Sauce

Sauce gets better every time it builds a real site. Thank you for helping.

## Report a build

The most useful issue is a report from a real build: what you asked for, which skill and step the agent was on, and what went wrong (it got stuck, guessed, broke a rule, or the result looked templated). Screenshots at 1440 and 390 help a lot.

## Before you open a pull request

Serve the repository root and check your change in the previews:

```bash
python3 -m http.server 8770
# then open http://127.0.0.1:8770/
```

Run the checks that apply:

```bash
node scripts/check/check.mjs                                     # every repo rule, comments and credits included
python3 skills/sauce-styles/scripts/contrast.py skills/sauce-styles/styles/<id>/tokens.css   # zero failing pairs
node skills/sauce-responsive/scripts/sweep.mjs <url> --widths 1440,390   # zero FAIL
node skills/sauce-reduce/scripts/reduce.mjs check <url>                   # zero FAIL tells
node skills/sauce-critique/scripts/slop.mjs <site folder>        # zero FAIL on a site you build
node --test skills/sauce-critique/scripts/slop.test.mjs           # the scanner's own tests
claude plugin validate . --strict                               # the manifest and skills
```

Write code with no comments: names say what it does, usage goes in a script's `--help` and a kit's README, and the check fails on a comment. Keep one change per pull request, with a message that says what changed and why. A change to a rule that shapes how pages look also runs the briefs in `docs/evals.md`, and the numbers go in the pull request.

## Adding a style

1. Copy `skills/sauce-styles/styles/_template/` to `styles/<id>/` and follow "Making a new style" in `skills/sauce-styles/SKILL.md`.
2. Take the idea from a physical world that fits an industry, and name the category template it replaces.
3. Give it a light and a dark palette, both passing `contrast.py`.
4. Write its header, phone menu, footer, rail skin (in `skills/sauce-scrollbar/kit/skins.css`) and second scrollbar type.
5. Generate its sample with the pack's own pipeline (`sauce_gen.py`, then `sauce_art.py`), run `scripts/index.py` to add it to the library, and add its row to `docs/styles.md`.
6. Check it in the specimen and the board at 1440 and 390.

## Adding a scrollbar skin or type

Skins live in `skills/sauce-scrollbar/kit/skins.css` (the rail) and `kit/types.css` (the other types); new types go in `kit/types.js`. Native scrolling stays in charge, the bar never runs under the header, grab areas are 44px, reduced motion gets no easing, and high-contrast mode gets the system bar back. Add it to the gallery at `skills/sauce-scrollbar/examples/gallery.html` and a new type to the table in `docs/scrollbars.md`.

## Changing the docs

The README is the short tour: the pictures, one line for each thing, and links. Detail goes on its page in `docs/`, in one place only. `readme-short` in the check holds it to that.

## The rules

- **Original work only.** No code, copy or art taken from other skill packs, templates, UI kits or websites. Inspiration is fine; copying is not. The check refuses a link to another person's repository and a line that credits one. To keep names out of your own work too, list them one a line in a private file and set `SAUCE_OUTSIDE_NAMES` to its path; the file stays yours.
- **The house rules hold** (`skills/sauce/SKILL.md`): one idea, only one thing huge, decoration does a job, no decorative numbering, no category template, real assets, declared image sizes, accessible motion.
- **No em dashes in page copy**, and plain words over jargon in the skills.

By contributing you agree that your work is released under the [MIT license](LICENSE).
