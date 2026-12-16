# The passes

Nine passes, in order, each across the whole screen before the next. When the page already loads a Sauce style or a real brand system, use its tokens and only fix how they are used; the values here are for pages that have none.

## 1. Words

Words go first: the length of a headline sets its size, and rewriting the copy is how you find out what the product actually is.

- The title names the place or the period (`Overview`, `Firings`, `October 2026`), never a greeting.
- A headline says what the product does for whom, in the product's own nouns. If it would fit a competitor, it is not done.
- Labels are short and plain: `Search`, `Export`, `Schedule a firing`. Buttons say the action, verb first.
- A change says what it compares with: `+12% vs September`, `8 more this week`.
- No exclamation marks, no em dashes, no filler (the `filler` list in `tells.md`), no "AI-powered" as a label. If the AI does something, name the thing it does.
- Short strings (labels, buttons, captions, headings) end without a full stop. Paragraphs keep theirs.
- Claims and figures: keep what the person confirms, sourced and quiet; ask about the rest; cut what nobody can confirm. Placeholder data becomes plausible data in the right units, and goes in the report.
- Count the words on the first screen before and after. A reduction usually cuts a third.

## 2. Rhythm

- One spacing scale on a 4px base: 4, 8, 12, 16, 20, 24, 32, 40, 48, 64, 80, 96, 128. Any multiple of 4 is fine; 2 is fine for nudges inside small controls.
- The same thing is the same size: every row in a list one height, every card in a row one padding, every gap in a grid one gap.
- Distance makes groups: the space inside a group is smaller than the space between groups. A section label sits closer to its own items (8) than to the group above (24).
- Density follows use: controls 4 to 12 inside, panels 16 to 24, page edges 24 to 32 on desktop and 16 on phones, sections 32 to 64 in apps and 80 to 128 on landing pages.
- Things line up: icons in one column, labels on one line, figures right-aligned in one column. Remove stray nudges (`translate-y-[1px]`, `ml-[7px]`).
- App navigation is the densest part: rows 32 to 36 on desktop with 2 to 4 between them, 44 on touch. Measure it after the pass; it is where spacing breaks most.

## 3. Colour

Build the palette from the world in the note, not from the screen as it was.

- **One ground and its steps.** A ramp of four surfaces (deepest, page, raised, active), three inks (primary, secondary, muted) and a hairline. For a page with no system, make the ramp in OKLCH with almost no chroma tinted toward the world's hue, so no surface ever reads as a colour:

  | Role | Dark L | Light L | Chroma |
  |---|---|---|---|
  | Deepest (sidebar) | 0.14 | 0.95 | 0.004 to 0.008 |
  | Page | 0.17 | 0.985 | 0.004 to 0.008 |
  | Raised (cards) | 0.20 | 1.00 | 0.004 to 0.008 |
  | Active (selected row, input) | 0.24 | 0.94 | 0.006 to 0.010 |
  | Ink | 0.93 | 0.20 | 0.006 |
  | Ink 2 | 0.73 | 0.42 | 0.010 |
  | Ink 3 (meta, axes) | 0.63 | 0.52 | 0.012 |
  | Hairline | ink at 6 to 10% | ink at 8 to 12% | |

  On a Sauce style, `recolor.py` does this for you from a brand colour.
- **One accent, spent where it means something:** the primary action, the selection, the one figure or line that matters now. If you can point at more than three uses on one screen, take some away.
- The accent comes from the world (ember for a kiln, signal yellow for a scope, moss for a garden) or the real brand. A violet-to-blue glow is not a brand colour unless the person says it is.
- Text on the accent passes 4.5:1; if it does not, darken the accent or set dark text on it. The accent as text on a surface gets its own darker or lighter step (`--accent-ink`).
- Status colours carry meaning only, toned to sit in the ramp.
- Apps and dashboards keep their surfaces neutral; the colour lives in the data and the moment. Landing pages may tint their ground further toward the world.
- Remove every gradient between hues, every glow, every coloured shadow and wash. A gradient may stay only as a small tone shift within one colour, or inside the moment where it is the subject (heat under a firing curve).

## 4. Type

- Families come from the house: the Sauce style's pair, the brand's real face, or a pair chosen for the world (a technical grotesk and its mono for instruments; a book face for reading; a grotesk with character for a shop). One family for the interface and at most one partner, usually a mono for figures and meta.
- A short scale. For an app: 12, 13, 14, 16, 20, 24, 32. For a landing page, add one display size, and only one thing is huge (house rule 2).
- Weights 400 and 500, 600 for rare emphasis; nothing heavier unless the style's display weight says so. Hierarchy comes from size and ink, not weight.
- Sentence case. Tracked capitals only where the style sets labels that way.
- Tight tracking only on display sizes; small text gets zero or a little more. Watch inherited tracking: a figure at 32px with `-0.02em` passes `-0.64px` to the `°C` beside it.
- Figures: `tabular-nums` in every column and every changing number, one money format per screen, units in a quieter ink.

## 5. Marks

- Every emoji used as an icon becomes a line icon from one set (the project's own, else a single open set) at one size (16 or 20) and one stroke (1.5). Icons take their row's ink; they never get their own colours.
- An icon earns its place by helping someone find or recognise a thing. Icons in every card title and before every label go.
- Counts and meta become quiet mono text. Keyboard shortcuts become keycaps. Status becomes a word with the signature mark, not a glowing pill.
- `New`, `Beta`, `Pro`: gone, or quiet text where it changes what someone does.
- The logo: the real one as it is. A slop logo (emoji, sparkle tile) becomes the wordmark in the house type plus a flat mark in one ink, if the person agrees.
- The signature from the note, everywhere it belongs: in the Kiln Log reduction, the pyrometric cone stands for queued, slumps while firing and bends when done, in the sidebar, the table and the cone pack.

## 6. Surface

- Radius by size: controls 6 to 8, cards and panels 10 to 14, sheets 16 to 20. Nested radius: inner = outer minus the padding between them, never under 4. Not everything is a pill.
- Depth from tone steps and hairlines (house rule 15). On a page with no Sauce style, a soft neutral shadow may stay on something that floats over other content (a menu, a sheet), and nowhere else.
- No glass, no glow, no neon border. Borders are hairlines at 6 to 10% of the ink.
- The active state is a surface step with a hairline, not a gradient.
- Focus is visible on every control, in the accent or the ink, 2px with an offset.

## 7. Layout

- The sections stay, in their order. Inside a section, proportion and alignment may change when it makes the screen clearer.
- One primary action on a screen, at most one quiet second beside it. Everything else moves into the page or a menu.
- One thing leads: the moment is the biggest thing on the first screen; everything else is set at a modest scale.
- Vary sizes with intent: a row of compact figures above one wide chart, a wide panel beside a narrow list. A row of identical cards each with the same content reads as a template.
- Apps keep real app proportions: the shell fills the viewport, the sidebar 232 to 280, content fluid up to about 1440. Never squeeze an app into a centred column.
- Landing pages: text on one side and the visual given at least half, or text over a large product view; centred stacks only for a short hero with no visual. The first screen is composed as a whole, with no dead band.
- Phones get their own composition (`sauce-responsive`): stacked in reading order, 44px targets, dense views simplified rather than shrunk.

## 8. Moment

- The richness the chrome gave up goes here, in one or two places from the note.
- In an app: a chart drawn with care from real data (`sauce-app`), a live reading set large, a real object (a card, a receipt, a part) built in code with real materials.
- On a landing page: the product shown doing the one thing the headline claims, built in code with plausible data; or art from the world with `sauce-imagegen`; or the object staged with `sauce-stage`.
- Decorative filler goes and is not replaced: blobs, orbs, nebulas, floating cubes, robots, brains, circuit lines.
- You can say in one sentence what the moment shows and why it belongs to this product. If you cannot, it is decoration.

## 9. Motion

- Remove loops on things that are not live, `transition: all`, hover growth and lift, springs on simple UI, parallax, and everything that flies in from its own direction.
- Keep motion that explains: a hover is a quick change of tone (120 to 160ms), a press a tiny scale down, a menu fades and rises a few pixels from where it opens, a changed figure tweens, a live reading may breathe once a second if it is really live.
- One easing curve and three durations. Animate transform and opacity; never width, height, top, left or large blurs.
- At most one entrance on load, for the main content. Everything respects reduced motion (`sauce-motion`).
