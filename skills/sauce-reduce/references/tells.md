# Tells

Each tell is something `tells.js` measures. The id is what the report prints; FAIL means fix it, WARN means fix it or defend it in one sentence. "A style may keep it" names when the tell is a decision rather than a default: then the page says so with `<meta name="sauce-allow">` or `data-sauce-allow`, or the Sauce style's tokens already say it.

Why they read as unmade: each of these is what a model or a template produces when nothing about the product pushed back. One of them is a habit; ten of them is a page nobody looked at.

## Colour and surface

| Id | Level | Looks like | Fix | A style may keep it |
|---|---|---|---|---|
| `gradient-text` | FAIL | A headline, number or wordmark cut out of a gradient | Solid ink | Never |
| `hue-gradient` | FAIL | Violet into blue, pink into orange, on a button, card, nav item or logo tile | One ground and its tone steps; the accent flat | A gradient that is the subject (a colour picker, a heat scale) |
| `colour-wash` | FAIL | A blurred blob or radial wash of colour behind content | Remove; spend the colour on the moment | Never as decoration. Light cast by something drawn in the picture (a lamp, a safelight, a screen) is not a wash: give the glow `data-light-from` with a selector for its source, which must be drawn and touch the glow |
| `glow` | FAIL | A coloured shadow, drop-shadow on emoji, glowing pills or bars | Remove; depth from tone steps and rules | A real light source in the world (a lit sign in flyer-wall art), never on chrome |
| `shadow` | WARN, FAIL on a Sauce page | A drop shadow or offset block behind a box | Layering, tone and rules (house rule 15) | Never on a Sauce page |
| `glass` | WARN | Frosted backdrop blur on the nav or cards | A solid surface from the ramp | A sheet over a photo where the photo must show through, with its job in the spec (Earned atmosphere) |
| `ink-sprawl` | WARN | Eight or more text colours, often five near-identical lavenders | Three inks and the accent | Data colours inside a chart do not count |

## Type

| Id | Level | Looks like | Fix | A style may keep it |
|---|---|---|---|---|
| `sticker-type` | FAIL | Display type (40px and up) with a hard offset shadow, the extruded sticker headline | Set it flat in one ink; size and weight carry it | Never |
| `sticker` | WARN | A round badge tilted 2 to 45 degrees ("new flavour", "100% natural") | Say it in the copy, or make it part of the picture | A real stamp or seal that the style draws as an object, once |
| `heavy-heading` | WARN | Headings at 700 to 900 with nothing asking for it | Size and colour for hierarchy, 400 to 600 | The style sets `--display-weight` 700 or more |
| `tracked-caps` | WARN | `NAVIGATION`, `PAID THIS MONTH`: small spaced capitals as labels everywhere | Sentence case | The style sets labels that way (a stencil, a datasheet, a ticket) |
| `eyebrow` | WARN | A small label above a heading that repeats it | Cut it (house rule 3) | A label carrying real data (a date, a status) |
| `tight-small` | WARN | Negative tracking on text under 16px (often inherited from a big figure) | Zero or slightly open on small text | Never |
| `size-sprawl` | WARN | More than seven text sizes at 24px and under | A short scale | Never |
| `font-sprawl` | WARN | More than three typefaces | One family, one partner | Never |
| `default-face` | WARN | Inter, Poppins, Roboto, Montserrat, Space Grotesk, Playfair, Syne and friends nobody chose | Type from the world, or the brand's real face | It is the brand's real face |
| `italic-word` | WARN | A headline with one italic word for emphasis | Say it plainly | An italic the style uses throughout |
| `proportional-figures` | WARN | Numbers in a column that do not line up | `font-variant-numeric: tabular-nums`, or the data mono | Never in a table |
| `number-format` | WARN | `$48,210` beside `$1,204.50` on one screen | One format | Never |

## Marks

| Id | Level | Looks like | Fix | A style may keep it |
|---|---|---|---|---|
| `emoji-ui` | FAIL | 🏠 🔥 🚀 ✨ in nav, buttons, headings, labels, counts and status | One line icon set at one size and stroke, or nothing | A product about emoji |
| `emoji-text` | WARN | Emoji in running copy | Words | A voice that really talks that way (a chat transcript) |
| `badge` | WARN | `New ✨`, `Beta 🚀`, `PRO` pills | Remove, or quiet text when it matters | One real status the user acts on |
| `pills` | WARN | Seven of ten controls are full pills | Radius by size; inner radius is outer minus the padding | The style's `--radius` is large on purpose |

## Copy

| Id | Level | Looks like | Fix | A style may keep it |
|---|---|---|---|---|
| `em-dash` | FAIL | An em dash in page copy | A full stop, a comma or a colon (house rule 3) | Never |
| `filler` | FAIL | Supercharge, seamless, unlock, elevate, next-gen, AI-powered, all-in-one, blazing fast | What the product does, in its own nouns | Never |
| `shout` | WARN, FAIL on `!!` | Exclamation marks in interface text | A plain statement | A voice the brand really has, once |
| `greeting` | WARN | `Welcome back, Maya! 👋` as the page title | The place or the period: `Overview`, `October 2026` | Never as the title |
| `numbering` | FAIL | `01 /`, `No. 02`, `Step 3` on sections and cards | Position and content say the order (house rule 3) | A real sequence the user follows (a checkout) |
| `claim` | WARN | `Trusted by 10,000+ teams`, `10x faster` | Confirm and source it, quiet and specific; or cut it | A sourced figure |
| `placeholder` | FAIL | Lorem ipsum, `$123,456`, John Doe, Acme, `[X]` | Plausible content, listed in the report | Never |

## Structure

| Id | Level | Looks like | Fix | A style may keep it |
|---|---|---|---|---|
| `cta-pileup` | WARN | Three or more buttons on the first screen | One primary, at most one quiet second | Never |
| `trusted-strip` | WARN | "Trusted by" logos on the first screen | Lower down, real and sourced, or gone (house rule 4) | Never in the hero |
| `icon-grid` | WARN | Three or more same-width cards, each an icon, a title and a line | One object from the world holding the items (`sauce-sections`) | Never as the default |
| `rainbow` | WARN | One series painted in many hues | One colour; the accent on the one that matters | A chart whose series really are different things |
| `uneven` | WARN | Sibling cards or rows with different padding | One padding for the same thing | Never |
| `off-grid` | WARN | `mt-[13px]`, `py-[11px]`, values typed by hand | Steps on the scale (`passes.md`) | An odd value that centres something exactly |

## Motion

| Id | Level | Looks like | Fix | A style may keep it |
|---|---|---|---|---|
| `loop` | WARN | `animate-pulse`, `ping`, `bounce`, float, shimmer, breathing glows on things that are not live | Still; mark real live things `data-live` | A live reading, a recording dot, a loader while loading |
| `hero-only-motion` | FAIL | The hero moves (a canvas, a stage, a loop) and the rest of a long page only fades in | A moment in every two screens: scrubbed, pinned briefly, counted, or handed to the visitor (`sauce-motion/references/journey.md`); mark it `data-moment` | Never; a still page is still from the top |
| `dead-stretch` | WARN | More than three screens between two things that answer the scroll | Put a moment in the stretch | A long table, form or article meant to be read in peace |
| `footer-trails-off` | WARN | The footer has no large name, no picture of the page's own and no moment; a marquee alone does not count | Close the hero's idea there: a payoff, the last ask, the name returning large | A short utility page (a form's thank-you, a legal page) |
| `transition-all` | WARN | `transition: all`, counted once per distinct rule, however many elements it reaches | Name the properties: colour, background, border, opacity, transform | Never |
| `hover-lift` | WARN | Cards and buttons that grow or jump on hover | A quick tone change; a small press | A spot on a 3D figure that invites a tap |

## The tasteful default

The second wave. A page that has learned to avoid every tell above lands on a new uniform: a warm cream ground, a fashionable grotesque or a soft serif, small mono labels in brackets, a film of grain, a bento grid and copy about craft. Each piece reads as taste; together they are a template, and every model draws the same one.

| Id | Level | Looks like | Fix | A style may keep it |
|---|---|---|---|---|
| `warm-paper` | WARN | A cream or oatmeal ground, often with one orange accent | A ground from the world, or a dealt one (`deal.mjs`: dark, colour or a photograph) | A Sauce style whose ground is paper by its idea, dealt that way |
| `tasteful-face` | WARN | Bricolage Grotesque, Manrope, Geist, Satoshi, General Sans, Fraunces, Newsreader and friends | Type from the subject's world | It is the brand's real face |
| `grain` | WARN | A noise or grain film over the whole page | Texture in the picture's own material, or none | A style whose material is grain, in its art; or a fine film on one shader or 3D canvas whose job the spec names (Earned atmosphere). Never over the whole page or over text |
| `mono-sprinkle` | WARN | Eight or more small monospace labels with no figures in them | Sentence case in the text face; mono only for figures and code | The style's data face set on real data |
| `bento` | WARN | Rounded tiles of mixed sizes in a grid, each a feature | One object from the world holding the items (`sauce-sections`) | A real dashboard whose panels differ by what they hold |
| `bracket-label` | WARN | `[ Work ]`, `(Services)`, `(04)` as section tags | Cut it, or let the heading say it | A real reference that is written that way |
| `tasteful-copy` | WARN | Thoughtfully crafted, no fluff, built for people who, available for work | The specific thing: what, for whom, from when | Never |

## The template test

| Id | Level | Looks like | Fix |
|---|---|---|---|
| `template` | FAIL | None of the inventory shows on the first screen | Put the product's own nouns, numbers and objects on it: in the words, the moment and the signature |
| `thin-identity` | WARN | Only one inventory item shows | The same, harder |

## Earned atmosphere

Glass, grain, glow and a fade into the ground are tells when they are a default and right when they do a job the page cannot do another way. They are allowed when three things hold: the build spec (`sauce/references/spec.md`, Colour or Layer order) names the job in a line, the element carries `data-sauce-allow` for it and nothing else on the page does, and the values below are kept. One kind of atmosphere per page.

| Atmosphere | Its job | Kept to |
|---|---|---|
| Glass | Text or a control over a photograph that must keep showing through | Blur 12 to 24px, a tint of the ground at 40 to 70 percent so the text holds 4.5 to 1 over the brightest part of the photo, a 1px edge one tone lighter; on one panel, never on the nav by habit |
| Grain | The surface of a shader, a 3D scene or a flat render that reads as plastic without it | 3 to 6 percent, static or redrawn at most a few times a second, on that canvas only, never over type |
| Glow | Light from a lit thing in the picture: a lamp, a screen, an ember | From its source outward, in the light's own colour, `data-light-from` pointing at the source; never on chrome, cards or buttons |
| Fade | A photograph melting into the page instead of ending in a box | A gradient to the exact ground hex over the picture's last 15 to 30 percent, on the edges that meet the page; never a grey wash over the whole photo |

Two lights are part of a product moment and need no declaring. A moment's stage (`sauce-app`, `kit/moments.css`) carries the light and depth a lit screen has, under house rule 15, so a wash or a shadow inside `.sm-stage` is not a tell. And an edge of light on the one or two cards a page most wants seen (`sm-card data-edge="glow"`, in the accent) is a highlight; on a third card it is a habit, and every one of them is a tell again.

## Running it

Inject `scripts/tells.js` into any page, in any browser tool, then call:

```js
await sauceTells();                                                       // returns a report object
await sauceTells({ log: true, inventory: ['kiln', 'cone 6', 'glaze'] });  // prints it, and runs the template test
```

What a page means on purpose:

```html
<meta name="sauce-allow" content="tracked-caps, shadow">   <!-- the whole page -->
<div data-sauce-allow="loop">                              <!-- one element and its children -->
<span data-live>                                           <!-- something really live, like a status dot -->
```

## How it measures

- Anything inside a visually hidden box (a data table kept for screen readers) is not seen, so it is not judged.
- Colours are parsed by the browser itself, so rgb, hsl, oklch, `color()` and names all count. A glow is a shadow in a bright colour.
- A 1px shadow with no blur is a hairline drawn another way, not depth, so it is not a `shadow`.
- One catch-all rule usually reaches every element, so each distinct transition is counted once.
- Among siblings of the same kind, the first or last often sits flush with the edge on purpose; only the middle ones are judged for uneven padding.
- Stylesheets from another origin cannot be read, so their hover rules go unchecked.

## What the check cannot see

Read these by eye on the screenshot: a hero that is a glossy blob or a stock robot; a fake product UI built from grey bars; a picture with a white box around it; a chart that means nothing; a layout where three things all try to lead; type that is technically on the scale but still says nothing about the product. These are why the run reads the screenshots and does not stop at a clean report.
