# gallery

**The drawing set and the material board.** An architect presents a building with two things: a set of drawings (plan, section, elevation, in thin exact lines on vellum) and a board of the real materials (a slab of stone, a strip of oak, a brass sample). This style presents property, interiors and architecture the same way: quiet drawings, generous photographs, real materials, and the visitor walks through the plan.

![sample](sample.webp)

## Fits

Architects, interior designers, landscape architects, developers, high-end real estate, boutique hotels, furniture and lighting makers, galleries, luxury goods that sell on material and craft.

Does not fit: anything loud, cheap or fast, events, food.

## What it replaces

The luxury template: a full-screen drone video or slideshow, gold gradients, a script logo, marble textures, "Experience unparalleled elegance", serif headlines with one italic word, floating cards. Here the luxury is restraint and exactness: a single photograph at the right size, the drawing that explains the space, the material you could touch.

## Palette

| Role | Light (vellum) | Dark (night elevation) | Use |
|---|---|---|---|
| `--bg` | #F4F2EE | #1B1C1E | vellum / the building lit at night |
| `--bg-2`, `--bg-3` | #EAE7E1, #DDD9D1 | #232427, #2E2F33 | tone steps for the material board and panels |
| `--ink` | #262624 | #ECEAE5 | graphite: text and drawing lines |
| `--accent` | #A9864B | #C9A66B | brass: one line, mark or fill per screen |
| `--accent-ink` | #77592A | #D8BA85 | brass as text, rarely |

The project's own materials replace the swatches on the material board; the palette stays graphite, vellum and one metal.

## Type

- **Display:** Jost at weight 200 to 300, large and light, tight tracking. Architecture's geometric sans, in the Futura line.
- **Text:** Jost regular, 16 to 18px, generous leading.
- **Labels:** Jost in small capitals with wide tracking, only for drawing labels (Plan, Section, Level 2): the one place letterspacing is right.
- No serif, no script, no italics for emphasis.

## Layout

- **Hero:** one photograph of the space at full width and most of the screen height, the name small in a corner, and nothing over the photograph. Below it, one sentence.
- **Projects:** a list, not a grid: each project a large photograph at one ratio, its name, place and year, and its plan drawn small beside it.
- **Project page:** photographs at one ratio in a slow sequence, then the drawing set (plan and section as SVG, thin lines, rooms that light on hover), then the material board (real swatches as photographs or flat tones with names), then the credits (architect, builder, photographer).
- Vast margins, one grid, everything aligned; the page breathes.

## Components

- Buttons: text with a thin brass rule under it; the primary action may be a slim graphite outline. Never a filled pill.
- Images: square corners, no borders, no captions over photographs; captions below in small text.
- The plan as navigation: on a project page, the rooms of the plan are links to their photographs.

## Motion language

Slow, architectural, like light moving through a room.

| Move | What it does |
|---|---|
| Light | Photographs arrive with a slow exposure (opacity and a slight brightness settle over 1.1s). |
| Draw | Plans and sections draw their walls first, then openings, then furniture, in thin lines. |
| Sun | On the hero section drawing, a pale sunlight wedge moves across the floor as you scroll. |
| Walk | Moving between projects is a slow cross-fade with the photograph scaling from 1.03 to 1. |

Reduced motion: drawings shown complete, photographs without the exposure, no sun movement.

## Signature interaction

**Walk the plan.** Each project has its floor plan beside its photographs. Hovering or tapping a room on the plan shows that room's photograph and its materials; scrolling the photographs moves a small "you are here" marker through the plan. With `sauce-stage`, the plan can rise into a simple 3D model of the rooms.

## Art direction

Architectural drawings (`art-style.txt`): sectional perspectives in black ink on vellum, cut walls solid, one warm material. Use them for concepts, the hero of a practice without photography yet, the 404 (an empty room with one chair and a window), and the footer (the building at dusk in elevation). The work itself must be real photography; ask for it. Post-process drawings with `sauce_art.py print --paper "#F4F2EE"`.

## Navigation

- **Header:** almost nothing: the practice's name in light Jost on the left; Projects, Practice, Journal, Contact on the right in regular weight; the current page marked by a small section-cut symbol (a circle with a filled half) beside it. Transparent over the hero photograph only if the photograph has a calm area there; otherwise vellum.
- **Theme control** (two-theme sites only): a small elevation of a window that lights at night.
- **Phone:** name and "Menu". The menu is a plan: a simple floor plan whose rooms are the links (Projects, Practice, Journal, Contact), with the address and the phone number under it.

## Footer

The material board. A strip of the practice's materials as swatches (real photographs of stone, timber, metal, textile), then the studio address with a map link, phone and email, press and awards (real only), the active socials, the legal line. The name returns in very light Jost at full width. On phones: contact first, then the swatches as a horizontal strip.

## Scrollbar

The page rail is a section-cut marker travelling down a dimension line with ticks at both ends (`skin: 'gallery'`); level markers (small triangles) mark the sections and fill brass as you pass. Photograph sequences are horizontal strips with a thin graphite track. Second type: `map`, for a project page: the page as a plan, a thin graphite frame with a brass edge. See `sauce-scrollbar`.

## Rules of this style

- Allowed here: very light display type, vast margins, letterspaced small capitals on drawing labels only, a single centred moment on the hero.
- Banned here: gold gradients, marble, script fonts, drone slideshows, text over photographs, rounded corners, filled pill buttons, "luxury" in the copy.
