# field-guide

**The naturalist's pocket guide and the trail map.** On a real trip you carry two things: a field guide with careful watercolour plates of what lives there, and a waterproof map with contour lines, the trail in red and its waypoints. This style is both. The page is a trail: the visitor walks it from the trailhead to the summit, the plates show what they will see, and the facts (distance, climb, season) are the real numbers a walker needs.

![sample](sample.webp)

## Fits

Tour operators, guides and outfitters, national parks and reserves, eco-lodges and campsites, trail and cycling routes, conservation groups, outdoor brands, travel writers, regional tourism.

Does not fit: urban nightlife, finance, tech products.

## What it replaces

The outdoor template: a drone video of a mountain with "Adventure awaits", lens flare, a teal-and-orange grade, badge icons for "Expert guides" and "Small groups", a carousel of smiling hikers. Here the place itself is the content: its plants and animals drawn with care, its trail mapped, its distances and seasons stated plainly.

## Palette

| Role | Light (map paper) | Dark (night at camp) | Use |
|---|---|---|---|
| `--bg` | #EEF0E6 | #13171A | waterproof map paper / the night |
| `--bg-2`, `--bg-3` | #E2E6D8, #D3D9C6 | #1B2024, #252B30 | tone steps |
| `--ink` | #20261F | #E9ECE4 | text and the map's black |
| `--accent` | #B8322A | #F06B4F | trail red: the route, the main action |
| `--contour`, `--water`, `--forest` | #A0632F, #3E7CB1, #5E8A4A | lighter twins | map colours, each only for what it means |

Like a real map: brown is land and contours, blue is water, green is forest, red is the trail. Never use them for decoration.

## Type

- **Display and text:** Alegreya, a calligraphic book serif with field-guide warmth; bold for headlines at moderate size.
- **Labels:** Alegreya Sans SC, small capitals, for map labels and plate titles.
- **Facts:** Alegreya Sans with tabular figures for distances, climbs, times and seasons.

## Layout

- **Hero:** the trailhead: the place's name, one sentence, the essential facts in a row (distance, climb, time, best season) and the action ("Book a trip" or "Plan your visit"); a field-guide plate of the place beside it.
- **The trail:** the page's sections are waypoints along a route drawn down the page on contour lines: each waypoint a section (what you see, where you sleep, how hard it is), with its own plate.
- **The guide:** what lives here, as a grid of plates with common and scientific names, in season order.
- **Plan:** dates and prices as a clear table, what to bring as a checklist, how to get there with a real map.
- Every number is real and sourced.

## Components

- Buttons: square, trail-red fill with paper text; secondary is a 2px ink outline.
- Badges: none. A fact is a fact in the text.
- Checklists use real checkboxes the visitor can tick (saved locally) for packing lists.

## Motion language

Natural and steady, at walking pace.

| Move | What it does |
|---|---|
| Walk | The trail draws itself along the contours as the visitor scrolls, with the walker's marker moving along it. |
| Wash | Plates appear like watercolour drying: a soft fade with the colour settling slightly later than the line. |
| Contours | Contour lines drift very slowly behind the hero, like a map being studied. |
| Weather | The theme switch is dusk: the page dims from the top like the sun going behind a ridge. |

Reduced motion: the trail is drawn, plates shown, contours still.

## Signature interaction

**Walk the trail.** A route on a contour map runs down the side of the page; as the visitor scrolls, a marker walks it from trailhead to summit, the elevation profile at the bottom of the screen fills to the current point with the real height and distance, and each waypoint opens its section. On phones the profile is a slim strip above the bottom edge.

## Art direction

Field-guide plates (`art-style.txt`): ink outlines and soft watercolour in muted natural colours, one touch of trail red. Subjects are the real species and places of the area: a kingfisher over a stream, the alpine flower of the season, the lodge on its ridge. Commission: a hero plate of the landscape, one plate per highlight species or place, a 404 (a trail sign pointing nowhere, drawn without text), a footer bookend (a tent under the stars). Real photographs of the place are welcome alongside, at one ratio, never with lens flare. Post-process plates with `sauce_art.py print --paper "#EEF0E6"`.

## Navigation

- **Header:** a map legend bar: the place's name on the left; links as legend entries with their map symbol (The trail, What you'll see, Stay, Plan); "Book a trip" in trail red. A thin contour line runs under the bar.
- **Theme control** (two-theme sites only): a headlamp that switches on for the night theme.
- **Phone:** name, "Book", "Menu". The menu is a folded map opening: the links on a contour background, each with its symbol, then the weather, the season and the phone number.

## Footer

The back cover of the guide: permits and park rules, safety and emergency contacts, the season calendar, how to get there, the operator's licences and memberships (real ones), contact and booking, a short "leave no trace" note, the active socials, the legal line. A small plate of a tent under the stars closes it. On phones: safety and contact first.

## Scrollbar

The page rail is a painted trail blaze on a dashed trail (`skin: 'field-guide'`); waypoints are small summit triangles that fill trail red as you reach them. The species guide is a horizontal strip of plates with a dashed track. Second type: `walker`, with `walker: 'steps'`: footprints going straight down the trail, waypoints as summits. See `sauce-scrollbar`.

## Rules of this style

- Allowed here: watercolour (in plates only), small capitals for labels, map colours by meaning, real checklists.
- Banned here: drone videos, lens flare, teal-and-orange grades, badge icons, "adventure awaits", invented reviews, map colours used for decoration.
