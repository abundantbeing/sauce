# floodlit

**The ground at night, under the floodlights.** Four towers switch on over a dark stand, the pitch comes up green and white out of the black, and the scoreboard at one end holds the only numbers that matter. This style is that ground on match night: a night ground lit from above, white lines drawn on the turf, amber scoreboard figures, and the crowd as a field of points. It needs no photograph to work; the light, the lines and the numbers carry it.

![sample](sample.webp)

## Fits

Clubs and leagues, gyms and coaches, running and cycling events, race series, fitness apps, sports tech and wearables, esports and games, stadiums and venues, ticketing for a fixture. Anything that has a score, a time, a distance or a date to turn up.

Does not fit: quiet services, wellness that sells calm, anything with no fixture, result or number of its own.

## What it replaces

The sport and fitness template: a dark hero video of someone sweating in slow motion, neon lime on black, a diagonal slash through every section, italic all-caps "UNLEASH YOUR POTENTIAL", a grid of icon cards for "Strength, Cardio, Recovery", stock trophies. Here the page is the ground itself: the fixture is on the scoreboard, the programme is drawn as lines on the pitch, and the numbers are real.

## Palette

| Role | Dark (match night, default) | Light (the day game) | Use |
|---|---|---|---|
| `--bg` | #0A0E12 | #EEF0EC | the night over the stand / concrete in daylight |
| `--bg-2`, `--bg-3` | #121820, #1B232D | #E2E5E0, #D3D7D1 | tone steps: the stand, the tunnel |
| `--ink` | #F3F5F0 | #0B0F14 | floodlight white: text and the pitch lines |
| `--accent` | #FFB21E | #F0A202 | scoreboard amber: the figures, the action, live |
| `--accent-ink` | #FFC24D | #8A5600 | amber as text |
| `--pitch` | #1F5A33 | #2E7D46 | the turf, one field per page at most |

The style ignores the system light preference on purpose: the match is at night. `data-theme="light"` is the day game. The turf green is a ground for one section, never a second accent.

## Type

- **Display:** Saira Condensed 800, upper case, set tight and very large once per screen: the fixture, the score, the event's name. It reads like the letters painted on a stand.
- **Text:** Barlow for running text, at 400 and 500.
- **Data:** Azeret Mono for the scoreboard: times, scores, distances, kick-off, the clock, a split. Tabular figures always, so a running clock never jitters.
- Numbers are the type here. A real figure (a time, a score, a capacity, a date) may be set at display size; an invented one never is.

## Layout

- **Hero:** the scoreboard. The next fixture, race or class as the board shows it (who, where, when, the countdown in amber figures), on the night ground, with the pitch lines drawn under it in perspective. One action under the board: get tickets, enter, book.
- **The pitch:** the programme, the season or the course drawn as one pitch or track in white lines (an SVG plan, seen from the top stand), each part of it a place you can tap. A running event is the route; a gym is the floor plan; a league is the table.
- **The table:** results, standings, timetables and prices as a real table with tabular figures, the leader or the chosen row lit in amber. Never as cards.
- **The squad:** people as a roster of rows (number, name, role, one fact), a photograph only when there is a real one.
- Proof as figures: attendance, records, members, the finishing time of last year's winner, each with its source.
- One turf section at most: the page's main programme or the map, drawn on `--pitch`.

## Components

- Buttons are flat amber blocks with dark text, square corners, the label in Saira Condensed upper case; the secondary is a white outline at `--rule-w`.
- Live badge: a small amber dot and the word "Live" when something really is.
- Countdowns and clocks in Azeret Mono, amber on the night ground.
- Tables with ruled rows; the current row on `--bg-3` with an amber bar at its left edge.
- No cards, no diagonal slashes, no neon glow, no italic.

## Motion language

Power and timing: things switch on, they do not fade.

| Move | What it does |
|---|---|
| Lights up | On first view a section is lit from four corners: four soft radial washes of `--ink` at 6 to 10 percent come up one after another, 120 ms apart, like the towers coming on. Once, never again on that section. |
| Lines drawn | Pitch and track lines draw on as you reach them, the white lines running at a marking machine's even pace (stroke-dashoffset, linear). |
| Board roll | Score and clock figures roll to their value digit by digit, the way a scoreboard's segments change, 40 ms per digit. Figures that are live keep ticking. |
| Whistle | The main action has a snap: it presses down 2 px in 80 ms and comes back with the ease-out. |

Reduced motion: lights are on, lines are drawn, figures show their value, the clock still updates its text once a second without rolling.

## Signature interaction

**The scoreboard.** The board in the hero is live: the countdown to the next fixture runs in amber segments, and scrolling the page feeds it, so the board shows the section you are in as the "period" and how far through the page you are as the game clock. Clicking a fixture in the table sends it up to the board. On a results page the board replays the score as you scroll the match report. On touch it sits in a thin bar at the top once the hero has gone.

## Art direction

This style works with no generated art at all: the pitch, track and floor plans are line drawings in SVG, and the crowd is a field of points that thins toward the top. When there is art, it is real photography of the club, the event or the people (`art-style.txt`: night sport photography under floodlights, hard top light, the ground dark around the action), or a stand-in labelled as one. The 404 is the empty ground with the lights still on; the footer can be the ground from the top of the stand.

## Navigation

- **Header:** 72px tall, the night ground behind it. The name in Saira Condensed on the left, the fixtures, the table, the squad and the tickets link on the right, the action as an amber block at the end. Over the hero the bar has no background; once scrolled it is `--bg-2` with a 1px rule.
- **Theme control** (two-theme sites only): a floodlight switch: a lever between "Night" and "Day".
- **Phone:** the name and "Menu" with the action beside it. The menu is the board: the next fixture at the top in amber figures, the links in large condensed type under it, the tickets action last and full width.

## Footer

The final whistle. The full-time board with the next fixture or event, the last ask (tickets, enter, join) as one amber block, the club or event name set across the full width in Saira Condensed, the ground's address and how to get there, the season's key dates, the socials, the legal line. On phones the board and the ask come first.

## Scrollbar

The page rail is a running track: a lane line down the side, a white lane marker that runs as you read, and the 100m marks as sections; at the end, the finish line in amber (`skin: 'floodlit'`). Second type: `segments`, for a long page: the periods of a match as lit segments.

## Rules of this style

- Allowed here: dark by default, very large condensed upper case once per screen, amber figures, one turf-green section, real numbers at display size.
- Banned here: neon lime or acid green, diagonal slashes, italic display type, slow-motion sweat video as the hero, icon cards for disciplines, motivational slogans, fake stats, a glow behind anything.
