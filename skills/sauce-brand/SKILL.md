---
name: sauce-brand
description: Use whenever a website is built, redesigned or about to ship - it needs a favicon set, app icons, a web manifest and a social share card (the picture that appears when the link is pasted into a chat or a feed). Also use when the tab icon is a letter on a coloured square, a link preview is blank, cropped or shows the wrong picture, the share card has a sliced or misspelt title, or iOS and Android show a blank home-screen icon.
---

# Sauce brand surfaces

The tab icon and the link preview are the two smallest places a site is judged, and the two most often left as a default. Every Sauce site ships both, made from its own style, and checked.

- **The mark.** A favicon is drawn at 16 pixels, so it is not the logo shrunk down. It is a bold mark made to survive that size, in the site's own colours and type.
- **The share card.** 1200 x 630, the site's picture and name set in its own display face, checked for sliced letters the way the page is.

Both come from `scripts/sauce_brand.mjs`, which draws them with real type in headless Chrome. An image model is never used for the letters: it cannot be trusted to spell, and a share card with a misspelt name is worse than none.

## Run it

Node 22 and Chrome, Edge or Chromium. Nothing to install. Put a `brand.json` next to the site and run it once the style, colours and hero picture are final:

```bash
node scripts/sauce_brand.mjs --config brand.json
```

```json
{
  "name": "The Low Note",
  "tagline": "Jazz five nights a week, forty-two steps below Pell Street.",
  "site": "https://thelownote.example",
  "style": "flyer-wall",
  "theme": "dark",
  "colors": { "bg": "#0A0A0B", "ink": "#EEE8DD", "accent": "#E9A23B", "onAccent": "#0A0A0B" },
  "image": "hero.webp",
  "monogram": "LN",
  "out": "brand"
}
```

`style` is a `sauce-styles` id (or a folder path); the tool reads the style's tokens, fonts and the way its display type is set. Give `colors` when the site is recoloured, or `css` (a `recolor.py` output) to layer on top. `theme` is the theme the site ships; dark-first styles default to dark. `base` is the path the files are served from (default `/`; `/shop/` for a site under a sub-path, or `brand/` for a path relative to the page). `--help` lists every key.

It writes into `out`: `favicon.ico` (16, 32, 48), `icon-32.png`, `apple-touch-icon.png`, `icon-192.png`, `icon-512.png`, `icon-maskable-512.png`, `site.webmanifest`, `og.jpg` or `og.png`, and `brand-head.html`.

## Put it on the page

1. Copy the files to the site's root (or the folder `out` names) and paste `brand-head.html` into every page's `<head>`. It carries the icon links, the manifest, `theme-color`, the description, and the Open Graph and Twitter tags with the card's size and alt text.
2. Give the real `site` URL. Social platforms need an absolute `og:image`; without `site` the tool says so.
3. Look at the card. Open `og.jpg` at full size and again at 300 pixels wide, the size it has in a feed. The name must read at 300.
4. Look at the icon at 16, 32 and 180 pixels (`references/icons.md`, "Check").

## The icon mark

A site with no logo gets a mark of its own that says what the business does, not its first letter. Draw candidates with `scripts/marks.mjs`. It reads the name and the brief for what the business does (calls, bookings, water, heat, bread, paws, leaves, money and more), and draws every mark fresh from that client's name and brief on a 24 grid: the number of bars, the curve of a drop, the cut in a flame, the lean of a leaf. Two plumbers, or two vet clinics, never get the same mark. After the marks of the business come a few shapes drawn from the name alone, and a business no idea covers gets only those:

```bash
node scripts/marks.mjs --name "Holdline" --brief "an AI that answers the phone for vet clinics" --out brand/marks --color "#57c7a4" --ground "#121614"
```

Open `brand/marks/sheet.html`, pick the mark that says the name or the job at 16 pixels and beside the name (`--seed 2` draws a new set for the same client), and use that one file everywhere: inline before the name in the header and the footer (sized to the name's cap height, in the accent), and as `symbol` here, which writes `favicon.svg` and draws every icon from it. One mark, every surface.

The name beside the mark is drawn too when no logo is supplied: `sauce-lettering`.

When none of the candidates fits, draw another set with `--seed`, or name the ideas with `--only` (`--only water,heat`). The motif library in `sauce_brand.mjs` (a ticket, a seal, a frame, a block, with a letter in the style's display face) is for a client whose own logo is a letter, or who asks for a monogram: pick it with `motif` and `monogram`. The ground is the accent by default (`iconGround`: `accent`, `bg` or `ink`).

A client with a real logo mark gives it as `symbol` (a transparent PNG or SVG) and the tool places it on the ground at the right size instead of drawing a motif. A site with no logo and a budget for one generates a bespoke symbol first (`references/icons.md`, "A designed symbol").

## Interface icons

The small icons inside the page (on a feature card, in a product moment, beside a contact line, on a control) are never stock: not the thin generic outline every page has, and never drawn by hand. `scripts/icons.mjs` goes out to a few pinned open sets, each with its own feel, picks the one that suits this site's idea, and writes the icons into one local sprite. Nothing else ships with the site: no credits file, no line in the footer, no call to a CDN.

```bash
node scripts/icons.mjs pick --vibe "a calm architecture studio in Porto" --style gallery   # sets ranked for this site
node scripts/icons.mjs search calendar --set iconoir                                       # find names
node scripts/icons.mjs scan site --set iconoir --look regular                              # every data-icon="name" in the site's HTML
```

```html
<svg class="icon" data-icon="phone" aria-hidden="true"><use href="icons/sprite.svg#i-phone"/></svg>
```

| Set | Looks | Feel |
|---|---|---|
| `phosphor` | thin, light, regular, bold, fill, duotone | rounded and friendly, from hairline to a tinted duotone |
| `tabler` | outline, filled | even 2px lines on a strict grid: technical, instrument-like |
| `iconoir` | regular, solid | fine 1.5px geometric lines with open ends: editorial, calm |
| `pixel` | pixel | square pixels: arcade, games, zines, anything retro |

The site's own words lead the pick and the style only leans: a datasheet site for families can wear a duotone. Draw three or four of the site's real icons in the top two and keep the one that reads as this site. One set and one look per site: the choice is kept in `.sauce/icons.json` beside the build, and a run in another look stops unless `--replace` redraws every icon. Colour an icon with the ink or the accent, and give a duotone its tint from the accent. The header, the phone menu and the theme control keep their own symbols drawn from the idea's world (a loupe, a colour bar, a keycap), so the chrome never looks like a kit.

## The share card

Three layouts, chosen from the picture: `photo` (a wide picture runs full bleed under a scrim, the name large over it), `plate` (a squarer picture sits on the style's ground with the name beside it), `type` (no picture: the name set as big as it will go, with the mark). The name is fitted to the card by measurement, then the card goes through the same letter-level audit as the page: a sliced or colliding letter, or text that overflows, fails the run.

See `references/cards.md` for what makes a card worth clicking and what to do per layout.

## Rules

1. Every site ships the full set and the head tags. A site without them is not done.
2. The name on the card is real text in the site's display face. Never generated.
3. The icon is bold and simple: one mark of two or three parts, two or three colours, no outline hairlines, and no letter unless the client's own logo is one or they ask for a monogram. If it does not read at 16 pixels, change the mark, not the size.
4. One mark everywhere: the tab, the home-screen icon and the corner of the card are the same object.
5. The card picture is the site's own hero or a plate in its style. No stock, no generic gradient with a logo in the middle.
6. The maskable icon keeps its mark inside the centre 80 percent so a circle crop never cuts it.
7. The card's colours come from the site's tokens, in the theme the site ships. Never a default dark or a default white.
8. Run it again whenever the name, tagline, colours or hero change. The files are outputs, not hand-edited assets.
