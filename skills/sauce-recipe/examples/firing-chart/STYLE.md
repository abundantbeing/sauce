# firing-chart

**The firing chart clipped beside the kiln.** A studio that fires pottery keeps a log on the wall: a sheet of pale grid paper with the planned curve drawn in pencil, the real temperature inked over it as the kiln climbs, and the cones that slumped marked at the top. The ground is that paper, the ink is the brown-black of a soft pencil, the accent is the celadon green of the glaze test tiles pinned along the edge, and the only hot colour is the heat itself.

Written from the recipe in `../kiln-log/digest.md`. The ground, inks and accent are kept from the reference; the face, the rule, the corner and the motion moved (the reasons are under Rules of this style).

## Fits

Pottery and ceramics studios, glass workshops, foundries, bakeries with a wood oven, roasteries, breweries and any maker whose work passes through heat on a schedule.

Does not fit: anything without a process to show, fashion, finance.

## What it replaces

The studio template: a full-bleed photograph of hands at a wheel, a cream page with a script logo, three cards of class prices and a booking button. Here the first screen is the kiln's own chart, live or from the last firing, and the classes are firings on that chart.

## Palette

| Role | Light | Dark | Use |
|---|---|---|---|
| `--bg` | #F7F7F4 | #1F1B18 | grid paper / the kiln room at night |
| `--bg-2`, `--bg-3` | #EEEFEB, #E3E5DF | #29241F, #352F29 | the log's ruled bands, the chart frame |
| `--ink` | #2A211B | #EFE6DA | pencil |
| `--accent` | #3D7768 | #86BFAD | the celadon test tile: links, the main button, the planned curve |
| `--mat-1` | #FF8A2A | #FF8A2A | heat: the measured curve and a firing that is on now, nothing else |

## Type

- **Display:** Barlow Semi Condensed at 600, the lettering on a kiln's data plate and its controller, tight leading. Headings are labels on a log, so the largest type stays near 4rem.
- **Text:** Barlow, 16 to 18px, leading 1.5.
- **Data:** Barlow with tabular figures. Temperatures, cone numbers and times are data; nothing else is.

## Layout

The hero is the chart: the planned curve, the measured curve over it, cone marks along the top and the next firing's start time. Sections follow a firing: load, climb, peak, cool, unload. One thing is huge, the current temperature. Lists are log lines with a time on the left. The footer is the unloading shelf: the pieces from the last firing, each with its cone.

## Components

Buttons are filled celadon with a 12px corner, labels in sentence case. Links are celadon and underlined. Inputs sit on `--bg-2` with a pencil rule under them. A firing row shows a cone mark, a start time, a peak and a status word.

## Motion language

Thermal: things warm up slowly and cool slower. Nothing bounces.

| Move | What it does |
|---|---|
| Climb | The measured curve draws along the planned one at the page's pace, once |
| Glow | A firing that is on now breathes its heat colour over 3.2 seconds |
| Slump | A cone mark bends when its temperature is passed |
| Settle | Log lines fade up in order, 40ms apart |

Reduced motion: the curve is drawn whole, the glow holds still at its brightest, cones show their final state.

## Signature interaction

Drag along the chart and a pencil cursor reads the temperature and the time at that point, with the cone that would bend there. On a phone the same reading follows a thumb along the curve, and the reading sits above the thumb.

## Art direction

Pencil and ink on grid paper (`art-style.txt`): kiln shelves, cone packs, glaze tiles and pots drawn as if for the log. Commission the set in `assets.json`. Post-process onto #F7F7F4.

## Navigation

The header is the log's top line: the studio name, Firings, Classes, Shop, and Book a firing as the one action. The current page is underlined in celadon. When a kiln is on, a small heat dot and its temperature sit beside the name. The theme control is a lamp switch: day log and night shift. The phone menu is a log sheet that slides up from the bottom with the same items as lines.

## Footer

The unloading shelf: the last firing's pieces on a drawn shelf, the studio's hours as a firing schedule, the address and the email. On a phone: shelf, schedule, address.

## Scrollbar

The rail is a thermometer: a pencil tube with celadon section ticks and a heat bead that rises with the scroll. Code blocks and tables get a thin pencil line. Second type: `line` for long log pages.

## Rules of this style

- Allowed here: numbers set large when they are a real temperature or time; a grid ground behind the chart only.
- Banned here: photographs of hands at a wheel as a hero, script logos, cream grounds, orange anywhere that is not heat.
- Moved from the reference: the face is Barlow, where the reference set Bricolage Grotesque, a tasteful default with no tie to kilns; rules are pencil grey, where the reference drew its lines in the accent, so green is left for the planned curve; the corner is 12px everywhere, where the reference mixed 0, 9, 12 and round; the motion runs 140ms for feedback and 3.2s for the glow, where the reference used the browser's default ease.
