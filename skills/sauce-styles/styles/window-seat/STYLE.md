# window-seat

**The view from the window seat.** On a long train or a small plane the window is the whole trip: the place goes by edge to edge, the shade comes up on a new valley, the next stop is announced, and the ticket in your pocket says where you are going and when. This style is that seat. The ground is the photograph, full bleed, and the words sit on the view the way a station name sits on a platform: few, large, and placed where the view is calm.

![sample](sample.webp)

## Fits

Hotels, guesthouses and holiday rentals, tour and trip operators, rail and ferry lines, city and regional tourism, retreats, travel writers, restaurants with a view. Anything whose best argument is what you will see when you get there.

Does not fit: anything without real photographs of the place, products, software, services with nothing to look at.

## What it replaces

The travel template: a hero video of a drone over a beach with "Discover paradise" in white, a search bar with dates floating over it, a row of rounded cards for destinations with a heart and a star rating, a gradient overlay that greys every photo, "Book your dream getaway". Here each place is one view at full size, the text placed where the photo is quiet and coloured by what is under it, the trip laid out as stops on a line, and booking is a ticket.

## Palette

| Role | Light (morning, default) | Dark (the night train) | Use |
|---|---|---|---|
| `--bg` | #E9EEF2 | #0D1218 | between views: the carriage, the page under the photographs |
| `--bg-2`, `--bg-3` | #DCE3E9, #CCD5DD | #151C24, #1E2731 | tone steps: the ticket, the timetable |
| `--ink` | #10161C | #EEF2F5 | text off the photograph |
| `--accent` | #C2412D | #FF7A5C | the seat moquette red: the booking action and the next stop |
| `--accent-ink` | #A8331F | #FF8D73 | accent as text |

The ground is photo: most of the page is the photograph, and the palette above is only for the carriage between views. Text on a photograph takes its colour from what is under it, never from the theme: each view sets `data-ground="dark"` or `data-ground="light"` for the part where the words sit, and the header follows with `autoContrast` (`sauce-nav-footer`). A soft darkening at one edge of the photograph is allowed only under the words and only as much as contrast needs; never a grey layer over the whole view.

## Type

- **Display:** Literata at a large optical size, weight 500, for place names only: the town, the valley, the house. One per view, set large, placed in the calm part of the photograph.
- **Text:** Commissioner for running text and everything practical.
- **Data:** Fragment Mono for departure times, distances, check-in, prices per night and coordinates: the facts on a ticket or a timetable.
- Text on photographs is always at least 3:1 against the pixels under it at every width (the `sauce-responsive` audit measures it), and running text never sits on a photograph.

## Layout

- **Hero:** one view, full screen, the best one, with the place's name large in its calm part and one line under it (how far, how long, from when). The booking action is a ticket in a lower corner.
- **The line:** the trip, the stay or the region as stops on one line across the page: each stop a name and a time, the current one marked in accent. On a hotel site the stops are the days of a stay; on a rental, the rooms; on a tour, the towns.
- **Views:** each stop opens on its own full-bleed photograph, the name placed on it, two or three sentences beside it on the carriage ground. Views alternate full bleed and window-framed (inset with the carriage around it) so the page has a rhythm, never two framed views in a row.
- **The timetable:** prices, seasons, departures or rooms as a timetable with tabular figures, the cheapest or the chosen row in accent.
- **The ticket:** booking is a ticket: from, to, dates, guests, the price, one action. It is the only box on the page.
- Proof as the guests' own words with the month they stayed, and the guest's own photograph when they sent one.

## Components

- The booking action is an accent block with a ticket's perforated edge drawn along its left side, square corners.
- The stop marker: a small filled circle on the line, the current stop larger with its name set in display.
- Date and guest pickers are a printed ticket's fields, ruled, not floating rounded inputs.
- No cards, no star ratings, no heart icons, no floating search bars over the hero, no grey overlay on photographs.

## Motion language

The view going by: photographs move, words stay still.

| Move | What it does |
|---|---|
| Shade up | Each framed view starts with its shade down (a panel of `--bg-2` with a small pull tab) and the shade lifts as the view enters, 1s, the ease-out. |
| Going by | Full-bleed views pan slowly sideways as you scroll, at most 6 percent of their width, the far part of the picture moving less than the near part when the photograph has a layer for it. |
| Next stop | Moving between stops, the marker slides along the line and the next stop's name is announced in place: it sets in letter by letter, 30 ms each. |
| Arrival | Nothing bounces. A view arrives at full sharpness; there is no blur-in. |

Reduced motion: shades are up, views do not pan, the marker moves to its stop at once.

## Signature interaction

**The window.** The whole page is a journey along the line at the top: scrolling is travelling, and each view is what you see from the window at that stop. Dragging the marker along the line jumps to a stop; the shade on the next view lifts as you arrive. On a hotel the line is the day, morning to night, and the views change with the light: the same window at breakfast, in the afternoon and after dark, each a real photograph.

## Art direction

This style needs real photographs of the place, chosen with a ruthless eye: a view with a calm area for the name, taken at a real hour with real weather, never a drone shot for its own sake. With the client's own photographs, pick by that test and crop to the calm area. With image generation, `art-style.txt` makes views that match; mark them as stand-ins until the real place is photographed. With neither, use public-domain photographs of the actual place (`sauce-imagegen` `references/sourcing.md` says where to find them, how to read the licence and how to credit them) and tell the person which views are stock.

## Navigation

- **Header:** 72px tall and see-through over the views: the place's name on the left in Literata, the stops of the line in the middle, the ticket action on the right. Its words take their colour from the view under them (`autoContrast`); once past the hero, it sits on the carriage ground.
- **Theme control** (two-theme sites only): "Day" and "Night train", the second named for the dark theme.
- **Phone:** the name and "Menu" with the ticket beside it. The menu is the line, set vertically: every stop as a large name with its time, the ticket at the bottom.

## Footer

The end of the line. The last view, at dusk, full width, with the place's name set very large in its sky; under it the ticket once more; how to get there by train, road and air with real times; the address, the contacts and the socials; the legal line. On phones the ticket comes straight after the view.

## Scrollbar

The page rail is the line: a thin route with a stop at each section, the train marker moving along it, past stops filled, the terminus at the end (`skin: 'window-seat'`). Second type: `walker` on the line path, for a long trip: the train runs the route with the stops named.

## Rules of this style

- Allowed here: the photograph as the ground, words on photographs where they pass contrast, a slow sideways pan, display type for place names only.
- Banned here: grey overlays over whole photographs, drone hero videos, floating search bars, destination cards, star ratings, hearts, "paradise", "dream" and "getaway", generated views presented as the real place.
