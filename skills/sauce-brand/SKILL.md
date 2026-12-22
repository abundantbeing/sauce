---
name: sauce-brand
description: Use whenever a website is built, redesigned or about to ship - it needs a favicon set, app icons, a manifest and a share card. Also when the tab icon is a letter on a square, a pasted link shows no picture or a cropped one, a client has no mark, or the icons inside a page look stock.
---

# Sauce brand surfaces

The tab icon and the link preview are the two smallest places a site is judged, and the two most often left as a default. Every Sauce site ships both, made from its own style, and checked.

- **The mark.** A favicon is drawn at 16 pixels, so it is not the logo shrunk down. It is a bold mark made to survive that size, in the site's own colours and type.
- **The share card.** 1200 x 630, the site's picture and name set in its own display face, checked for sliced letters the way the page is.

Both come from `scripts/sauce_brand.mjs`, which draws them with real type in headless Chrome. An image model is never used for the letters: it cannot be trusted to spell, and a share card with a misspelt name is worse than none.

No browser on this machine? Ship the mark as `favicon.svg`, link it in the head, and list the PNG icons, the manifest and the share card as not made. Never pass a stand-in off as one of them.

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

## The mark

A client's real logo goes in as `symbol`. With none, `scripts/marks.mjs` draws marks from what the business does and from its name, fresh for each client, never a first letter:

```bash
node scripts/marks.mjs --name "Holdline" --brief "an AI that answers the phone for vet clinics" --out brand/marks --color "#57c7a4" --ground "#121614"
```

Open `brand/marks/sheet.html`, take the one that says the name or the job at 16 pixels (`--seed 2` draws another set), and use that one file everywhere: the header, the footer, and `symbol` here. The name beside it is drawn too: `sauce-lettering`. `references/icons.md`.

## Icons inside the page

Never stock, and never improvised one at a time. `scripts/icons.mjs` ranks four open sets for this site's vibe, and writes the ones the page uses into one local sprite. One set, one look a site. `references/interface-icons.md`.

```bash
node scripts/icons.mjs pick --vibe "a calm architecture studio in Porto" --style gallery
node scripts/icons.mjs scan site --set iconoir --look regular
```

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
