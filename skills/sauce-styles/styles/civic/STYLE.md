# civic

**Public wayfinding.** The best public design is the signage and the transit map: plain words, big type, high contrast, one colour per line, a dot that says "you are here". This style draws an organisation the way a city draws its transit system: each program is a line with its own colour, each service a stop, and the visitor always knows where they are and how to get where they need to go.

![sample](sample.webp)

## Fits

Nonprofits and charities, schools and universities, libraries, local government and public services, health and community services, advocacy groups, foundations, open-source projects with public missions.

Does not fit: luxury, nightlife, anything that sells on mystique.

## What it replaces

The nonprofit template: a stock photo of stacked hands or smiling volunteers, a gradient overlay, "Making a difference together", an impact-stats row with icons, a donate button in every section, small grey text. Here clarity is the design: big plain language, every service findable in two taps, every figure real, and the page works for everyone, on any device, in any language.

## Palette

| Role | Light (signage white) | Dark | Use |
|---|---|---|---|
| `--bg` | #F7F7F5 | #0F1214 | the sign |
| `--bg-2`, `--bg-3` | #ECECE8, #DEDED9 | #171B1E, #22272B | tone steps for panels |
| `--ink` | #121314 | #F2F2EF | text: high contrast always |
| `--accent` | #0B5CAD | #4C9BF0 | civic blue: links and the main action |
| `--line-1..4` | #1E8C45, #D62D20, #F2B705, #7A4CB0 | brighter twins | one colour per program, only on its route line and stops |

Body text stays at least 7:1 against its ground (AAA where possible); line colours never carry text.

## Type

- **Display:** Overpass, bold, from the US highway signage lettering. Headlines plain and direct.
- **Text:** Atkinson Hyperlegible, drawn by the Braille Institute for low-vision readers, at 18 to 21px.
- **Data:** Atkinson Hyperlegible Mono for times, phone numbers and reference numbers.
- Plain language throughout: short sentences, the most important word first.

## Layout

- **Hero:** what the organisation does in one plain sentence, two to four big doors for what people come for ("Get help", "Find a class", "Volunteer", "Donate"), and the opening hours or the next deadline. A language switcher is visible without opening anything.
- **The map:** the programs drawn as a simple route map: each program a coloured line, its services the stops along it, a "you are here" dot. Each stop links to its page.
- **Service pages:** who it is for, what you get, how to start (numbered steps are right here: they are a real sequence), what to bring, where and when, who to call.
- **Impact:** real figures with their source and year, in plain sentences, never icons.
- Big targets everywhere (48px), visible focus, nothing important behind hover.

## Components

- Buttons: civic-blue fill with white text, 6px radius (signage plates have softly rounded corners), at least 48px tall.
- Links: underlined always, civic blue.
- Pictograms: simple and consistent, from the illustration set, always with a text label.
- Forms: one question per screen on phones for long forms, labels above fields, error text in plain words.

## Motion language

Calm, quick and functional. Motion only to show where something went.

| Move | What it does |
|---|---|
| Route | The route lines draw from their first stop to their last as the map enters. |
| You are here | The dot moves to the current section along the line as you scroll. |
| Doors | The big doors respond to press with a 2px drop. |
| Steps | Numbered steps arrive one by one. |

Reduced motion: lines drawn, the dot placed, everything else still. Many visitors of public services use reduced motion: test it first.

## Signature interaction

**The route map.** Every program is a line on a map that a visitor can follow: tapping a line highlights its stops and lists them; tapping a stop opens the service; a "you are here" dot travels along the line as the visitor reads a program page, with "next stop" and "previous stop" links at the foot. On phones the map becomes a vertical line diagram, like a train line on a station platform.

## Art direction

Flat public-information illustration (`art-style.txt`): simple geometric people and places with thick strokes and flat civic colours, inclusive and specific (a library with a ramp, a bus arriving, a class in a community room). Commission: a hero scene of the neighbourhood, one scene per program, a 404 (a bus stop with no bus and a sign pointing home, without text), a footer bookend (the building at closing time with its lights on). Real photographs of the organisation's own people (with consent) are better still. Post-process with `sauce_art.py cutout --mode flood`, which keeps the white walls and faces solid on the dark theme.

## Navigation

- **Header:** a signage bar: the organisation's name and mark on the left; a few plain links (Services, Get involved, About, Contact); the language switcher (each language in its own script); search; and one action ("Get help" or "Donate", whichever the organisation needs most). Tall enough for 48px targets, high contrast.
- **Theme control** (two-theme sites only): a plain sun-and-shade symbol is too generic: use the signage "lights" symbol (a lamp) with a visible text label, "Dark mode", because clarity beats cleverness here.
- **Phone:** name, the action, and "Menu" with a label. The menu is a station-platform line diagram: the main sections as stops on a vertical line, big targets, the phone number and the address at the bottom, the language switcher at the top.

## Footer

The information desk. Address with a map link and directions by transit, opening hours for each service, phone (tap to call) and email, the accessibility statement and how to ask for help in another format, languages offered, the charity or registration number, privacy and terms, how to volunteer and donate, the newsletter and the active socials. On phones: hours and phone first.

## Scrollbar

The page rail is the route line itself (`skin: 'civic'`): "you are here" travels down the line in the main action colour's ring, and each section is a stop that fills as you pass it. Timetables and long tables use the thin ink bar; program strips use a track in their own line colour. Second type: `walker`, with `walker: 'tram'`: the tram travelling straight down its line, a station at each section. See `sauce-scrollbar`.

## Rules of this style

- Allowed here: numbered steps (they are a real sequence), a slight 6px radius on buttons and panels, a visible text label on every icon, larger text than other styles.
- Banned here: stacked-hands and stock-volunteer photos, gradient overlays, icon impact stats, grey body text, text under 18px for running copy, anything only reachable by hover, line colours used for decoration.
