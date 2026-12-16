# flyer-wall

**The wall outside the venue.** Every good venue has one: a wall layered with photocopied flyers on fluorescent paper, wheatpasted over last month's, stapled, taped, torn, with tear-off tabs at the bottom. This style is that wall. Tonight's show is the flyer on top; the season is the layers under it; buying a ticket is tearing off a tab.

![sample](sample.webp)

## Fits

Music venues, clubs, bars with live music, promoters, festivals, bands and DJs, theatres and comedy nights, record shops, zines, art collectives.

Does not fit: anything formal, finance, health.

## What it replaces

The nightlife template: a dark page with neon glow and gradient blobs, a full-screen crowd video with hands in the air, a slider of event cards with rounded corners, "Experience the night". Here the page looks like the street outside the door, and every event is a real flyer with its date, time, price and door policy.

## Palette

| Role | Light (the wall by day) | Dark (the wall at night) | Use |
|---|---|---|---|
| `--bg` | #DCD8CF | #111214 | concrete and plaster / the street at night |
| `--bg-2`, `--bg-3` | #CFCAC0, #C1BBAF | #1A1B1E, #25262A | old paper, shadow under flyers |
| `--ink` | #111111 | #F1EFEA | photocopier toner / the streetlight |
| `--stock-1..4` | #FF3EA5, #C8F526, #FF7A1A, #FFE14D | same | fluorescent paper stocks, one per event or series |
| `--accent` | = `var(--stock)` | | the current flyer's paper |

Text on a flyer is always black toner; flyers keep their paper colour in both themes (paper does not change at night). The fluorescent colours are paper, never text on the wall.

## Type

- **Display:** Six Caps, an ultra-condensed poster face in capitals, set very big: headliners, dates, the venue name. It needs its size; never set it small.
- **Text:** Hanken Grotesk for descriptions, door policy, lineups.
- **Data:** Special Elite, a worn typewriter face, for door times, prices, age policy and the ticket line, as if typed onto the master before copying.

## Layout

- **Hero:** tonight's flyer, large and slightly crooked, on the wall: headliner in Six Caps, support acts, the date and doors in Special Elite, the price, tear-off tabs for tickets. Behind it, the edges of older flyers.
- **Listings:** the season as a wall of flyers, one per show, in their paper colours, overlapping a little, sorted by date. Each opens to the event page.
- **Event page:** the flyer itself, then the lineup with audio previews, set times, the door policy, accessibility, and the ticket tabs.
- **The room:** a few real photographs, photocopied (black toner on paper colour) to stay in the material.
- Tape and staples hold things up: a strip of tape across a corner, staples at the top. Used for structure (what holds a flyer), not as random decoration.

## Components

- Ticket buttons are tear-off tabs: a row of narrow tabs with a perforation line; the action tab tears off on press.
- Labels are strips of masking tape with typewriter text.
- No rounded cards; everything is paper.

## Motion language

Punchy and physical, like paper slapped on a wall.

| Move | What it does |
|---|---|
| Slap | A flyer lands with a quick scale-down from 1.04, a slight rotation and a settle (overshoot ease). |
| Peel | Hovering a flyer lifts its corner; the paper under it shows. |
| Tear | A ticket tab tears along the perforation and drops away. |
| Copy | Photographs appear as if coming out of a photocopier: a bright scan line passes and leaves the toner image. |

Reduced motion: flyers are placed, corners stay down, tabs disappear instead of tearing.

## Signature interaction

**Paste up the wall.** As the visitor scrolls the season, each new flyer is pasted over the last with a slap, building up the wall. Dragging a flyer's corner peels it back to reveal the older show underneath (the archive). On phones a swipe on tonight's flyer peels it to the next show.

## Art direction

Photocopied gig-poster collages (`art-style.txt`): black toner on one fluorescent stock, xerox grain, cut-out photographs and torn shapes. Commission one collage per headline show in its own paper colour, a 404 (a blank flyer with a single staple), a footer bookend (a bucket of wheatpaste and a brush). Post-process with `sauce_art.py print --paper "#FF3EA5"` (each stock's own colour), or keep the paper and use the image as the flyer's face. Real band photographs are photocopied in the file, not with a blend mode (iPhone Safari skips blend modes): turn the photo to high-contrast greyscale, then `sauce_art.py print --paper "#FFFFFF"` takes the white out so only the toner is left with real alpha, and the toner sits on the flyer's own paper colour.

## Navigation

- **Header:** a strip of black tape across the top of the wall with the venue's name typed on it in Special Elite; links (Tonight, Calendar, The room, Info) as smaller tape labels; "Tickets" as a fluorescent tab. Fixed and thin.
- **Theme control** (two-theme sites only): the streetlight: a small lamp icon that switches the wall from day to night.
- **Phone:** name, "Tickets", "Menu". The menu is a fresh flyer pasted over the screen with a slap: the links in Six Caps, tonight's show and its ticket tab, the address.

## Footer

The venue info flyer, pasted at the bottom of the wall: address with a map link, box-office hours, door times, age policy, accessibility (step-free entry, hearing loop), the bar and the coat check, contact, socials that are active, and the newsletter for "first dibs". On phones: address and door times first.

## Scrollbar

The page rail is a strip of gaffer tape (`skin: 'flyer-wall'`), torn at both ends; each section is a staple in the plaster that turns the current flyer's colour once passed. The calendar is a horizontal strip of flyers with a taped track under it. Second type: `line`, for the calendar: a strip of tape under the header, torn off at the front. See `sauce-scrollbar`.

## Rules of this style

- Allowed here: very big condensed capitals, crooked placement, tape and staples that hold things, fluorescent fields, typewriter details.
- Banned here: neon glow, gradient blobs, crowd-with-hands stock video, rounded event cards, more than one flyer colour per event, fake ticket counts.
