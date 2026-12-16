# datasheet

**The product's component datasheet.** Every electronic part ships with a datasheet: a features list, absolute maximum ratings, specification tables with minimum, typical and maximum, performance curves with real axes, a pinout, a typical application circuit, ordering information. It is the most honest document in engineering, because every claim is a number. This style sells software the same way. The light theme is the printed datasheet; the dark theme is an oscilloscope screen.

![sample](sample.webp)

## Fits

Developer tools, APIs, databases, infrastructure, observability, AI models and inference products, security tools, hardware and embedded, technical B2B.

Does not fit: consumer lifestyle, food, anything that cannot state its numbers.

## What it replaces

The SaaS template: dark navy with purple glow gradients, a bento grid of icon cards, floating 3D blobs, a fake dashboard of grey bars, a terminal mockup with invented commands, "Supercharge your workflow", a logo marquee in the hero. Here every claim is a measured spec, charts have real axes, and the code shown is code that runs.

## Palette

| Role | Light (datasheet) | Dark (oscilloscope) | Use |
|---|---|---|---|
| `--bg` | #FAFAF7 | #0B0F0E | paper / screen |
| `--bg-2`, `--bg-3` | #F0F1EC, #E3E5DE | #111816, #1A2320 | table bands, code blocks |
| `--ink` | #101418 | #E6F1EC | text and rules |
| `--accent` | #1F5BFF | #F2D024 | curve blue / channel-1 yellow: charts, links, the main button |
| `--trace-1`, `--trace-2` | #1F5BFF, #D43D7A | #F2D024, #35E0C2 | chart series |
| `--grid` | #E3E5DE | #1A2320 | chart graticule |

Two traces at most per chart. Colour is spent on data, not on chrome.

## Type

- **Display and text:** Chivo. Headlines bold and tight, at moderate size: a datasheet's title is not huge.
- **Data:** Chivo Mono for values, units, code, endpoints, version strings that are real.
- Numbers in tables are tabular figures, right-aligned, with units in their own column.

## Layout

- **Header (hero):** the product name and one line of what it does as a function ("Postgres branching for every pull request"), a short features list (five or six real bullets), the install command or the main action, and on the right the product drawn as a chip package (the signature).
- **Specifications:** tables with Parameter, Conditions, Min, Typ, Max, Unit. Real numbers from benchmarks, with the test conditions stated. Rules belong here; it is a table.
- **Typical performance:** two or three charts with labelled axes, units and the test setup in a caption (latency against load, cost against volume, cold start time).
- **Typical application:** a real, runnable code example in a code block, with the expected output.
- **Ordering information:** pricing as a table of tiers with their limits, not three floating cards.
- **Revision history:** the changelog, real dates.
- The footer is the datasheet's last page: company, support, legal and status.

## Components

- Buttons: square, accent fill with white text (light) or ink text on yellow (dark).
- Code blocks: `--bg-3` ground, mono, a copy button, no fake window chrome.
- Tables: ink header rule 2px, row rules 1px `--rule-soft`, generous row height on touch.
- Charts: SVG with a graticule, axis labels in mono, a legend that names the conditions.

## Motion language

Instrument-precise: fast, linear where a beam would be linear, eased where a needle would settle.

| Move | What it does |
|---|---|
| Beam sweep | Charts draw as a scope beam sweeping left to right (`stroke-dashoffset` with linear timing), with a bright head that fades. |
| Needle settle | Numbers count to their value and settle with a small overshoot, like a meter needle. Only for real values. |
| Pin pulse | Hovering a pin sends a pulse along its trace to the package. |
| Timebase | A thin scale with divisions across the top of the viewport tracks scroll progress. |

Reduced motion: charts drawn, numbers shown, no pulses.

## Signature interaction

**The chip.** The product is drawn as an integrated circuit package with its API, SDKs and integrations as pins along the sides. Hovering or tapping a pin shows its signature (the endpoint, its parameters, a one-line example) in a callout attached to the pin, and pulses the trace. On phones the package becomes a vertical pin list with the same callouts.

## Art direction

Technical line drawings (`art-style.txt`): thin black lines, one blue accent, no text. Commission: the chip package for the hero (or draw it in SVG from the real API list, which is better because pins must be real), spot drawings of the concepts (a connector, a relay, a crystal for a scheduler), a 404 (a chip with a bent pin), a footer bookend. Charts are never generated; they are built from real data.

## Navigation

- **Header:** the datasheet's header strip. The product name and, on wide screens, its one-line function in the text face; links (Docs, Pricing, Changelog, Status) where Status shows a real live state dot; "Sign in" as a text link and "Get started" as the primary button. Once scrolled, a thin timebase scale along the bottom edge shows reading progress.
- **Theme control** (two-theme sites only): paper and scope, drawn as a small oscilloscope screen whose trace lights in dark mode.
- **Phone:** product name, "Get started", "Menu". The menu draws the product as a small chip package with the links as pins along its edges, each 56px tall, plus docs search.

## Footer

The datasheet's last page. Groups (Product, Developers, Company, Legal) in tidy columns; the revision line (the latest release with its real version and date, linked to the changelog); system status; the security contact; the legal line. A thin line drawing of the package closes it. On phones: Developers first, then Product, then Company and Legal.

## Scrollbar

The page rail is the oscilloscope timebase: a graticule of ticks with the trace and its bright beam dot marking where you are (`skin: 'datasheet'`). Code blocks and specification tables use the thin bar in the code colours; the timebase ties in with the header's reading-progress scale. Second type: `map`, for long documentation: the whole document in miniature, the frame in the trace colour. See `sauce-scrollbar`.

## Rules of this style

- Allowed here: rules and tables, mono for values and code, small type for conditions, dense information.
- Banned here: glow, gradient backgrounds, icon cards, invented metrics, fake dashboards, fake terminals, decorative version labels, logos in the hero.
