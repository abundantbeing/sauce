# field-ready

**The job site, marked out before digging.** Before any crew breaks ground, the utilities under it are marked on the pavement in spray paint, in a colour code every contractor in North America knows: red for electric, orange for communications, yellow for gas, blue for water, green for sewer, purple for reclaimed water, pink for survey, white for the proposed dig. This style builds the page from that code and from the drawings the work is planned on: plan sheets, profiles, stationing and the title block.

![sample](sample.webp)

## Fits

Directional drilling and boring, excavation, civil and site work, utility locating, telecom and fibre builders, electrical and plumbing contractors, paving, surveying, engineering firms, municipal works.

Does not fit: consumer retail, wellness, anything that should feel soft.

## What it replaces

The contractor template: a stock photo of a smiling hard hat, a blue and orange palette with no reason, hazard stripes, three gear-icon service cards, "Your Trusted Partner Since 1998", a testimonial carousel. Here the colours mean something (the client's locate colour is their accent), the services are the lines they work on, and the proof is real jobs with real footage, depth and duration.

## Palette

| Role | Light (plan sheet) | Dark (asphalt) | Use |
|---|---|---|---|
| `--bg` | #F2F0EA | #1E1F1D | bond paper / asphalt |
| `--bg-2`, `--bg-3` | #E6E3DA, #D8D4C8 | #262724, #30312D | tone steps |
| `--ink` | #1C1E1F | #EDEBE4 | text, rules, linework |
| `--accent` | #FF6A13 | #FF7A2A | the client's locate colour (default: communications orange) |
| `--accent-ink` | #A33A06 | #FF8D45 | the accent when it must be text |
| `--mark-*` | the full APWA code | | one colour per utility, only where that utility is meant |

Choose the accent from the code by what the client does: a fibre or telecom installer is orange, an electrical contractor red, a water and sewer contractor blue or green, a surveyor pink. The other mark colours appear only when the page is talking about that utility.

## Type

- **Display:** Big Shoulders Display, weight 800, capitals, slight positive tracking. It comes from municipal signage. Headlines stay moderate (`--t-3` at most, `--t-4` only for the hero line).
- **Text:** Public Sans, the typeface the US government built for its own sites.
- **Data:** Red Hat Mono for stations (STA 12+50), depths, footage, diameters and dates. Every mono string is a real measurement.

## Layout

- The hero is a job: one strong photograph from a real site (or, until they exist, an ink cutaway of the ground from `art-style.txt`), the company name and what they do in capitals, one action ("Request a locate" or "Get a bid").
- **The profile strip.** Section dividers are a long ground profile: the street surface, soil, and the existing utilities in their colours, drawn as a cross-section. The bore line passes under them (see the signature).
- Services are the lines: each service is a row with its mark colour as a solid swatch and a sprayed dash pattern, the plain description, and the typical job (diameter, length, depth).
- Projects are as-builts: a photo, the stats (footage, depth, crossing type, days), and a small profile of that bore.
- The footer is an engineering title block: company, licence numbers, service area, sheet date, "call 811 before you dig", contact. This is the one place a ruled box belongs.

## Components

- Buttons: solid accent fill, ink text, capitals, square. Secondary: 2px ink outline.
- Flags: small triangular survey flags in mark colours as list markers and the active nav state.
- Forms read like a work order: plain labels above fields, 2px ink field rules, big tap targets.
- No icons from icon packs. Use the mark swatch, a flag, or a small ink drawing.

## Motion language

Purposeful and mechanical, like a rig doing its job: steady, no bounce except a flag popping up.

| Move | What it does |
|---|---|
| Spray-paint draw | Marks draw on with `stroke-dasharray`, slightly fast at the start and trailing off, like a can sweep. |
| Stationing | A station counter (STA 0+00 to the page's end) runs with scroll in the corner on desktop. |
| Flags | Survey flags pop up on a spring when their row enters. |
| Cutaway reveal | Ground layers of the profile wipe in from left to right. |

Reduced motion: marks and flags are drawn, the counter updates without animation.

## Signature interaction

**The bore.** As the visitor scrolls, a drill head travels along the profile strip under the road (or river, or rail line, whatever the client's signature job crosses), pulling the conduit in the accent colour behind it, with live readouts of station and depth. It never touches an existing utility line, and the clearance shows as it passes. At the contact section it surfaces into the exit pit. On phones the profile runs vertically down the edge of the page.

## Art direction

Ink cutaways of the ground (`art-style.txt`): technical-pen linework on bond paper, stipple for soil, flat colour only on utilities, in the locate colours. Commission: a hero cutaway of the client's signature crossing, a spot per service (the tool or the line), a 404 (a locate flag in an empty lot), a footer bookend (a rig loaded on its trailer, going home). Real job photography always beats art; ask the client for it.

## Navigation

- **Header:** a job-site bar. Logo left with the licence number in small mono under it on wide screens; links (Services, Projects, About, Contact); the phone number as a tap-to-call link; the primary action "Request a bid" in the locate-colour fill. The current page carries a small survey flag above it in the accent.
- **Scrolled:** the bar condenses to one line and adds the station readout (the page's scroll position as STA 0+00 to the end) in mono.
- **Theme control** (two-theme sites only): day shift and night shift, drawn as a work floodlight that switches on.
- **Phone:** logo, a phone button (icon and "Call"), and "Menu". The menu is a work order: a ruled form on bond paper with each service as a large row with its locate-colour swatch and sprayed dash, the emergency line, the service area, and "Request a bid".

## Footer

An engineering title block, the box in the corner of every drawing sheet, set as a ruled grid: company and logo; service area (a small map or a county list); licence and insurance numbers; contact (phone, emergency line, email, office address, hours); the country's own call-before-you-dig line, where the work digs, in the gas-yellow mark; and the sheet details (the last revision date, and the name of whoever keeps the page in the drawn-by cell). On phones the cells stack two wide, then one, with contact first.

## Scrollbar

The page rail is the bore: a drill head pulls the orange conduit down the road's dashed centreline as you scroll (`skin: 'field-ready'`), pink survey flags mark the sections, and the end is the exit pit. Service tables and the project strip (`data-scroll="strip"`) use the ink bar on bond paper or asphalt. Second type: `segments`, for a page of job phases (survey, bore, pull, restore): one bar per phase, the phase underway in hazard stripes. See `sauce-scrollbar`.

## Rules of this style

- Allowed here: capitals for headlines, mono for measurements, a ruled title block, the full locate palette (each colour only where it means its utility).
- Banned here: hazard stripes and caution tape, hard hat clip art, gear icons, any locate colour used against its meaning (blue for a gas service), stock photos of people pointing at blueprints.
