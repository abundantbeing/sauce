# Icons inside the page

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
