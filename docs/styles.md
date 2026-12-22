# Styles

Fifteen complete styles, each a whole world rather than a colour scheme: its idea, palette, type, layout, components, motion language, signature interaction, header, phone menu, footer, scrollbar, art direction, and a kit of parts, heroes and a cliché to avoid. See them [side by side](https://abundantbeing.github.io/sauce/skills/sauce-styles/board.html), or [one at a time in your own colours](https://abundantbeing.github.io/sauce/skills/sauce-styles/specimen.html).

| Style | The world | For |
|---|---|---|
| `riso-broadsheet` | A one-ink risograph broadsheet | publications, newsletters, research notes |
| `field-ready` | The job site marked out in locate colours | trades, utilities, civil, contractors |
| `almanac` | Today's page of an old almanac | spirituality, wellness, slow living |
| `darkroom` | Prints developing under the safelight | photographers, studios, portfolios |
| `datasheet` | The product's component datasheet | SaaS, developer tools, AI products |
| `menu-card` | Tonight's letterpress menu on cotton card | restaurants, cafes, bars, small hotels |
| `exploded-view` | A 3D machine you take apart by scrolling | hardware, devtools, engineering |
| `ledger` | The bound ledger and the adding-machine tape | finance, legal, professional services |
| `flyer-wall` | Photocopied flyers on the wall outside the venue | music, venues, nightlife |
| `gallery` | The drawing set and the material board | architecture, interiors, real estate |
| `field-guide` | The naturalist's pocket guide and the trail map | outdoor, travel, nature |
| `civic` | Public wayfinding: programmes as transit lines | nonprofits, education, public services |
| `floodlit` | The ground at night under the floodlights | sport, fitness, races, games |
| `seamless` | One product alone on a saturated paper sweep | packaged goods, beauty, fashion, shops |
| `window-seat` | The photograph is the ground, the trip a line of stops | hotels, rentals, trips, tour operators |

## Any style, any colours

A palette is a starting point, never a lock. `recolor.py` puts a style in a brand's colours from three picks or one brand colour, or generates a palette from a mood and a ground when there is no brand, pushes every text pair until it passes contrast, and rewrites the art prompts so generated art comes out in the new inks:

```bash
python3 skills/sauce-styles/scripts/recolor.py ledger --brand "#1B2A4A"
python3 skills/sauce-styles/scripts/recolor.py darkroom --generate --mood ocean --ground colour
```

## One theme by default

Most sites ship one, pinned so it holds whatever the visitor's system setting; a site ships both, with a theme control drawn from its world, only when it has a reason.

## Your own style

Copy `skills/sauce-styles/styles/_template/` and follow the steps in [`sauce-styles`](../skills/sauce-styles/SKILL.md). Have a reference (a client's site, a screenshot, a moodboard picture)? [`sauce-recipe`](../skills/sauce-recipe/SKILL.md) tastes it in headless Chrome, proposes the roles from what it measured, checks the style you write from it, and sets the two side by side on a tasting board. The whole library at a glance, light and dark: [`docs/style-board.webp`](style-board.webp).
