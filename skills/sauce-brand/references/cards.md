# Share cards: what makes one worth clicking

The card is the site's face in a chat or a feed. It is 1200 x 630 and is seen as small as 300 pixels wide. It has about a second.

## What a good card does

- Shows the name, big, in the site's own display face, and reads at 300 pixels wide.
- Shows one picture that is obviously this business: the hero, or a plate from its own art set.
- Carries the tagline in one line, small.
- Wears the same mark as the tab icon.
- Uses the site's own colours in the theme it ships.

## Layouts

**photo.** The hero picture runs full bleed and the name sits large over it on a scrim. Use it when the hero is a wide photograph with calm space for type (a venue, a studio, a landscape). Output is a JPEG at quality 90, which keeps it small enough for platforms that cap card size.

**plate.** A squarer picture or art plate sits on the style's own ground beside the name. Use it for an object, a product, a cut-out illustration. Output is a PNG.

**type.** No picture. The name set as large as it will go, with the mark and the tagline. Use it when the brand is purely typographic or no art exists yet. It still needs the style's colours and a ground that is not flat white.

Set `"layout"` to force one; without it the tool chooses from the picture's shape (wide means photo, squarer means plate, none means type).

## The checks the tool makes

The card is audited with the responsive audit's letter-level rules: a letter whose ink is sliced by its box (`ink-clipped`), two lines whose letters touch (`ink-overlap`), and text that overflows or is clipped. Any of them fails the run with the rule and the text, so a long name that does not fit is shortened or wrapped in the config, not shipped.

## Common mistakes

- Generating the card as one image: the model misspells the name. Set the name in HTML over the art.
- A tiny name on a busy photo: it disappears in a feed. The scrim and the size exist for that.
- A relative `og:image`: platforms ignore it. Give `site`.
- Reusing one card for every page: fine for a small site; a site with real templates (a product, a post) gets one card per template from the same tool with a different config.
- Forgetting the alt text: the tool writes it from the name and tagline; keep it.
