# The Sauce logo

<p>
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="sauce-logo-still-dark.svg">
    <img src="sauce-logo-still.svg" width="320" alt="Sauce">
  </picture>
  &nbsp;&nbsp;
  <img src="sauce-mark.svg" width="96" alt="The Sauce mark">
</p>

The S is the sauce: an amber S with sauce running off its tail into one drip. The rest of the name sits beside it in ink, the a, u, c and e stretched to stand as tall as the S. The mark is the same S and drip, amber on black as it sits in the README header, the letter centred on the tile and the drip hanging below it, framed by the header's ASCII dither; the favicon is the same tile plain, so it reads at 16 pixels. The header and the social card set the wordmark and its line in a field of ASCII dither on black, clear round the words and dense toward the edges.

## Files

| File | Use |
|---|---|
| `sauce-logo.svg`, `sauce-logo-dark.svg` | The wordmark for light and dark grounds. Every five seconds the drip gathers and grows heavy, pinches and lets a drop go, springs back, and the drop falls and lands in a small splash: SVG animation (SMIL), so it plays inside an `<img>` on GitHub with no script, and stays still under reduced motion. The README uses these. |
| `sauce-logo-still.svg`, `sauce-logo-still-dark.svg` | The same wordmark without the drop, for print, slides and anywhere motion would distract |
| `sauce-logo.png`, `sauce-logo-dark.png` | The still wordmark at 1200 wide, transparent, for tools that will not take SVG |
| `sauce-mark.svg` | The mark on a rounded black tile in a frame of ASCII dither: avatars, app icons, the plugin listing |
| `sauce-mark-square.svg` | The mark on a square tile, for platforms that round corners themselves (iOS) |
| `favicon.svg` | The mark plain, without the dither, for browser tabs |
| `icon-32.png`, `icon-180.png`, `icon-512.png` | Favicon (plain), Apple touch icon and large icon (with the dither) |
| `sauce-readme-ascii.svg`, `sauce-readme-ascii-still.svg` | The README header: the wordmark and its line in a field of ASCII dither on black, moving and still |
| `social-preview.svg`, `social-preview.png` | 1280 x 640 link preview: the README header carried to the card, its dither running on to the edges. Upload the PNG under the repository's Settings, Social preview |

## Colour and type

| Role | Value |
|---|---|
| Sauce | `#F2A541` |
| Ink | `#1D1D1F` |
| Paper (ink on dark grounds) | `#F3EFE7` |
| Ground (the header, the card, the mark) | `#000000` |
| The dither, dim to bright | `#BF4827` `#FF793B` `#FFB764` |
| Typeface | Bricolage Grotesque ExtraBold (800, width 100, optical size 96), outlined, tracked -1.2% |

Keep the S in sauce and the rest in ink or paper. Black is the ground the brand owns, with the dither kept clear of the words, as the header and the card do. Never put the wordmark on a gradient or under a glow, never recolour the drip, and leave clear space at least the height of the `a` on every side.

## Rebuild

`src/logo.py` draws the wordmarks and the mark from the typeface and carries the README header to the social card, so the drip and the spacing can be tuned in one place. Render the PNGs from the SVGs at their sizes (icon-32 from `favicon.svg`, icon-180 from `sauce-mark-square.svg`, icon-512 from `sauce-mark.svg`, the card at 1280 x 640):

```bash
pip install fonttools brotli uharfbuzz
python3 docs/brand/src/logo.py skills/sauce-reduce/examples/fonts/bricolage-grotesque.woff2 docs/brand
```
