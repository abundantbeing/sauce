# almanac

**Today's page of an old almanac.** Almanacs were printed in black, with feast days and important dates picked out in red, which is where "red-letter day" comes from. This style is an almanac printed for the visitor's day: the real date, the real phase of the moon tonight, the sky's calendar, and the creator's work arranged by that calendar. One black ink, one vermilion rubric, copperplate engravings, bone paper by day and night-sky stock after dark.

![sample](sample.webp)

## Fits

Spirituality and consciousness teachers, meditation, breathwork, astrology done with care, herbalists, retreats, manifestation and personal growth creators, poets, slow-living brands, anything seasonal or ritual.

Does not fit: tech products, anything urgent or loud.

## What it replaces

The wellness template: lotus icons, chakra rainbows, pastel sunset gradients, sparkles, gold line art on beige, stock yoga silhouettes, tarot card mockups, "Begin your journey" buttons. Here the mystery comes from real things: the actual sky tonight, an old printing tradition, engravings with patience in them.

## Palette

| Role | Light (bone paper) | Dark (night sky) | Use |
|---|---|---|---|
| `--bg` | #F1EADB | #12141C | the paper / the night |
| `--bg-2`, `--bg-3` | #E7DECB, #DACDB3 | #1A1D28, #252938 | tone steps for tables and side notes |
| `--ink` | #1D1A16 | #EDE6D6 | iron-gall black / bone |
| `--accent` | #B8301A | #E2553A | vermilion: the rubric |
| `--accent-ink` | #A72914 | #EE7A62 | red as text: dates, initials |

The red is used the way rubricators used it: today's date, a drop capital, the next gathering's date, the active item, a single rule. Never a whole paragraph, never a background.

## Type

- **Display:** IM Fell English (and its italic), cut in the 1670s for Oxford. Slightly irregular, alive. Headlines at moderate size; the title page may be large.
- **Small capitals:** IM Fell English SC for table heads and the running head.
- **Text:** EB Garamond, 18 to 21px, leading 1.6, old-style figures, real italics for emphasis.
- **Figures in tables:** EB Garamond old-style numerals, tabular where columns align.

## Layout

- **Title page (hero):** centred, the only centred moment. The creator's name, the date of today in words with the day in red, tonight's moon as an engraving with its true phase, one sentence, one action.
- Then the almanac columns: two columns of text with a centre rule on wide screens, running heads with the month, side notes in the outer margin (on phones they become footnotes).
- **The calendar:** offerings (sessions, retreats, live readings, releases) as a month table with real dates; new and full moons marked; the next one in red.
- **Readings and essays:** a contents list in small capitals with page-style leaders to dates.
- Testimonials become "letters received": short quotations set in italic with the sender's first name and town.
- The footer is the colophon and the printer's imprint: where it was "printed" and the typefaces.

## Components

- Buttons: plain text in small capitals with a red rule under it, or a 1px ink frame; never pills, never filled gold.
- Drop capitals in red at the start of long readings.
- Ornaments: a single printer's fleuron, drawn as inline SVG (never a typed symbol), may end a chapter. One kind, used rarely.

## Motion language

Slow, tidal, at breathing pace. Long durations (`--dur-4` is 4s), gentle ease curves, nothing bounces.

| Move | What it does |
|---|---|
| Moon to tonight | On load the engraved moon's shadow (an SVG terminator path) sweeps to tonight's real phase over 4 seconds. |
| Inking | Engravings appear as if inked with a roller: a soft mask sweeps across them left to right. |
| Night watch | The page's only self-running motion: the hero moon turns through the month on its own, one phase every four seconds with its date beside it, and stops the moment a visitor drags across it; let go and wait, and it carries on from there (`attract()` in `sauce-motion`). |
| Sunset | Switching to the night theme sweeps a terminator across the page like the shadow crossing the moon. |

Reduced motion: the moon is drawn at tonight's phase and turns only by hand, engravings are shown, the theme switches instantly.

## Signature interaction

**Tonight's moon.** The phase is computed in the browser from the date (a synodic month of 29.530588 days from a known new moon), so it is always true. Drag across the moon (or the month strip under it) to scrub through the month: the terminator moves, the date changes, and the creator's offerings tied to those days light up in red.

## Art direction

Copperplate engravings (`art-style.txt`): iron-gall black hatching on bone paper, one vermilion touch per plate. Subjects from the creator's world and the old sky: a hare watching the moon, a hand holding a seed, a tree's rings like a calendar, a candle and an hourglass, herbs drying. Commission: a title-page moon, one plate per offering type, a 404 (an empty almanac page with a single star), a footer bookend (the moon setting behind a hill). Post-process with `sauce_art.py print --paper "#F1EADB"`; the night twin becomes bone engraving on the night stock.

## Navigation

- **Header:** a running head, like the top of a printed page. The creator's name in small capitals on the left; today's date in words in the centre with the day in vermilion; links in small capitals on the right (Readings, Gatherings, Practice, About) and "Book a session" with a red rule under it. Thin (64px, the least a header may be), on the paper, with a hairline under it.
- **Theme control** (two-theme sites only): the moon, drawn at tonight's real phase. Tapping it turns the page to night stock with a terminator sweep.
- **Phone:** the name, the moon, and "Contents". The menu is a contents page: a centred title, each section with leaders running to the next date it matters, the next gathering in red, the booking link.

## Footer

The printer's imprint and colophon. "Printed for" today's date with the moon phase; a short sign-off from the creator in italic, signed; the colophon (typefaces, the paper); "Receive the almanac monthly" if there is a newsletter; the links and the active socials; the legal line; a single fleuron ends the page. On phones everything is centred in one column, the way a book's last page is.

## Scrollbar

The page rail is the moon, waxing from new to full as the reader goes down the page (`skin: 'almanac'`), with vermilion red-letter dots at each chapter. Month tables and the contents sheet use a hairline ink bar. Second type: `segments`, for a long reading page: one hairline bar per chapter, inked as you read it, the chapter you are in printed in red letter. See `sauce-scrollbar`.

## Rules of this style

- Allowed here: centred title page, small capitals, drop capitals, footnotes and side notes, one fleuron.
- Banned here: lotus, chakra colours, zodiac glyph decoration, sparkles, gold gradients, sunset gradients, glowing orbs, stock yoga, red used for body text.
