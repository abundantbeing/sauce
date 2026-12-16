# menu-card

**Tonight's menu, letterpress printed this afternoon.** A good restaurant's menu is a printed object: thick cotton card, type pressed into it, dot leaders running to the prices, a small ink drawing, the date at the top because it changes. This style is that card. By day it is the card on a white tablecloth; after dark it is the dining room by candlelight.

![sample](sample.webp)

## Fits

Restaurants, cafes, wine bars, cocktail bars, bakeries, small hotels and inns, caterers, food markets, supper clubs.

Does not fit: chains that need ordering apps first, anything without a menu or a room.

## What it replaces

The restaurant template: a full-screen food video with "Taste the difference", script fonts, wood and chalkboard textures, gold foil, a slider of dishes, a booking widget dropped in unstyled. Here the menu itself is the hero, set beautifully with real dishes and real prices, and the room is shown in a few honest photographs.

## Palette

| Role | Light (cotton card) | Dark (after hours) | Use |
|---|---|---|---|
| `--bg` | #F7F5F0 | #15100F | the card / the room |
| `--bg-2`, `--bg-3` | #EDEAE2, #E0DCD1 | #1E1716, #2A201E | tone steps |
| `--ink` | #1B1A17 | #F2ECE4 | text |
| `--accent` | #7A1F2B | #F3B562 | house ink (oxblood) / candle amber |
| `--press` | inset highlight and shade | | the faint impression of letterpress on the card |

Change the house ink to the restaurant's own (a bottle green, a navy, a burnt orange) but keep it dark enough to print text in.

## Type

- **Display:** Gloock, a high-contrast letterpress serif, for the restaurant's name and section heads.
- **Menu text:** Libre Caslon Text. Dish names in regular, descriptions in italic, prices in old-style figures.
- **Dot leaders** run from each dish to its price (CSS: a flex row with a dotted bottom border on the spacer, or `leader()` when supported).

## Layout

- **Hero:** the card. The restaurant's name centred at the top, today's date under it in the house ink, then tonight's menu itself in one or two columns. The first screen is the menu, because that is what people came for. A booking action sits under the card.
- The room: three or four photographs at one ratio in a strip, not a slider.
- Hours and address as a small printed table; a hand-drawn map vignette or a plain embedded map.
- Booking: a reservation card form (date, time, party size, name) with big targets.
- The story: two short paragraphs from the chef or owner, signed.
- The footer is the back of the card: address, hours, phone and social.

## Components

- Buttons: square, house ink fill, card text; or a text link with a 2px rule under it.
- Specials are written "in pencil" in the margin of the card: a handwritten-feel italic in the house ink with a small hand-drawn underline. Use for one or two items only.
- Sold out: a single straight ink line through the dish.

## Motion language

Tactile and composed: things land and press, they do not fly.

| Move | What it does |
|---|---|
| Card lands | On load the card drops a few pixels onto the table and settles, with its shadow tightening (this style allows one real resting shadow: the card on the table). |
| Impression | Headlines press in: the `--press` inset grows from nothing over 400ms. |
| Leaders run | Hovering a dish draws its dot leader toward the price. |
| Stamp | Confirming a booking stamps the card "Reserved" with a quick scale-down and a small rotation. |

Reduced motion: the card is placed, type is pressed, leaders drawn, the stamp appears.

## Signature interaction

**Turn the card over.** The menu card flips in 3D (a CSS `rotateY` with real perspective and a back face) to show the wine list, the drinks, or the story on the back. On phones it flips on a tap of the corner tab. The flip respects reduced motion by cross-fading.

## Art direction

Pen-and-ink vignettes (`art-style.txt`): dip-pen lines, cross-hatching, one spot of the house ink. Subjects are the dishes and the room's details: a bowl of mussels, the bread, a glass, the door. Commission: one vignette per menu section, a 404 (an empty plate with a napkin), a footer bookend (a chair turned up on a table at closing). The room itself must be real photography.

## Navigation

- **Header:** the top of the card. The restaurant's name centred in the display face with today's date under it in the house ink; "Menu", "Wine", "The room" on the left; "Hours" and the "Book a table" button on the right. Once scrolled, a slim bar: name left, "Book a table" right.
- **Theme control** (two-theme sites only): the lights going down, drawn as a candle that lights.
- **Phone:** the name centred, "Book" on the right, and "More" on the left (not "Menu", which on a restaurant site means the food). The sheet is the card itself sliding up: Tonight's menu, Wine list, Hours, Find us, each with dot leaders, then the phone number and the booking button.

## Footer

The back of the card. The address with a map link, the week's hours as a small printed table (today in the house ink), the phone (tap to call), booking, private dining and gift cards if offered, the active socials, the legal line, and a small ink vignette (a chair turned up on a table at closing). On phones: hours and address first.

## Scrollbar

The page rail is a ribbon bookmark in the house ink hanging from the top of the card (`skin: 'menu-card'`), lengthening as you read; small dots mark the courses. The wine list and hours table use a hairline bar. Second type: `segments`, for the menu itself: one bar per course, dotted like the menu's leaders until you have read it. See `sauce-scrollbar`.

## Rules of this style

- Allowed here: a centred name, dot leaders, italic descriptions, one resting shadow (the card), a pencil special.
- Banned here: food video heroes, script and chalkboard fonts, wood and slate textures, gold foil, sliders, stock food photography, prices without the real menu.
