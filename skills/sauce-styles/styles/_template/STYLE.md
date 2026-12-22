# style-id

**One sentence: the idea, as a physical thing.** Then two or three sentences on the material it is made from (the medium, the inks, the ground), and why this material belongs to this kind of client. A style is a world, not a palette: name the object, the process or the place the page pretends to be.

![sample](sample.webp)

## Fits

The kinds of clients and sites this suits, as a plain list.

Does not fit: the kinds it would be wrong for.

## What it replaces

The category's template, named concretely (the stock hero, the stock palette, the stock sections and copy), and what this style puts in their place.

## Palette

| Role | Light | Dark | Use |
|---|---|---|---|
| `--bg` | | | |
| `--bg-2`, `--bg-3` | | | tone steps |
| `--ink` | | | text |
| `--accent` | | | what the accent is in the style's world, and where it may appear |

Run `python3 scripts/contrast.py styles/<id>/tokens.css` until it reports 0 failing pairs.

## Type

- **Display:** family, weight, case, why it belongs to this world.
- **Text:** family, size range, leading.
- **Data:** family, and what counts as data here (if nothing does, say so and use the text face).

## Layout

The hero, the section sequence in this style's terms, what is huge (one thing), how lists and proof are shown, and the footer as a designed close.

## Components

Buttons, links, inputs, and any component that belongs only to this style.

## Motion language

The character of motion (physical, chemical, mechanical, tidal...), then a table of four to six moves with what each does, then the reduced-motion version.

| Move | What it does |
|---|---|

Reduced motion: ...

## Signature interaction

The one interaction a visitor will remember and tell someone about. Physical, responsive to the visitor, and taken from the style's world. Include the phone version.

## Art direction

The medium (`art-style.txt`), typical subjects, the set to commission (`assets.json`), and the post-processing command with the paper colour.

## Navigation

The header (wordmark, links, the one action, how the current page is marked, any live signal), how it behaves on scroll, the theme control drawn from the style's world (for sites that ship both themes), and the phone menu as a designed sheet from the same world. See `sauce-nav-footer`.

## Footer

The closing idea from the style's world, what it holds for this kind of business (see the table in `sauce-nav-footer`), and its phone order.

## Scrollbar

The page rail drawn from the style's world (its marker, track, section marks and end piece), written as a skin in `sauce-scrollbar/kit/skins.css`, and how code blocks, tables, panels and horizontal strips are branded. Second type: one of `line`, `segments`, `fill`, `map`, `dial`, `walker` that belongs in this world, what it looks like here, and when to use it instead of the rail. See `sauce-scrollbar`.

## Rules of this style

- Allowed here: devices that are usually banned but do a job in this world.
- Banned here: the category's clichés, and anything that breaks the material.
