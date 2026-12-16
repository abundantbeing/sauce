# Polish, and the steering moves

Polish is the last pass on a design that has already been judged and fixed. It makes the page finished: every state works, every edge is aligned, the browser's own surfaces carry the design, and the code holds nothing it does not need. Polish never changes the idea, the content or the sections the brief asked for. If the concept is wrong, say so and go back to `sauce/references/idea.md`.

## Order

Triage in this order, and do not perfect one corner while another falls below the same bar:

1. Anything broken or blocked: a control that does nothing, a link to nowhere, an image that fails, content lost on a phone.
2. Missing states: loading, empty, error, success, disabled.
3. Hierarchy, flow and the phone composition.
4. Visual and motion inconsistencies.
5. Code and asset clean-up.

## The checklist

**States.** Every button, link, field and card has a default, a hover (only where a pointer exists, inside `@media (hover: hover) and (pointer: fine)`), a `:focus-visible` state, an active state, and a disabled state. Every form has a loading, an error and a success state. Errors sit next to the field and name the problem and the way out. Every control is reachable with the keyboard in reading order, with a skip link first.

**Alignment.** Align to the grid's anchor lines and the spacing scale, not to whatever the last edit produced. Fix the optical edge as well as the measured one: large display type that starts with a round or diagonal letter (O, C, A, T, W) looks indented, so pull it left by about 0.04 to 0.06em. Put more space above a heading than below it. Related things sit close, unrelated things sit far.

**Display type.** Tighten tracking as the size grows: about minus 0.02 to minus 0.04em at display sizes, zero at text sizes. Leading about 0.9 to 1.05 for display, 1.45 to 1.6 for running text. Keep running text to 45 to 75 characters a line. Use `text-wrap: balance` on headings and `text-wrap: pretty` on paragraphs. Break a headline by hand only between phrases, and check the break at every width. Keep capitals to short labels, with a little tracking. Use tabular figures where numbers line up, in prices and tables.

**Browser surfaces (house rule 21).** The parts the page did not draw still show the browser's defaults unless the design claims them. Check each one: the text selection (`::selection`, in the accent of the section it is in, with no box on tight display type; select a line in every section to see it), the caret (`caret-color`), form accents (`accent-color`), the focus ring (in the accent, offset from the control), link underlines (thickness and offset set on purpose), the scrollbars (`sauce-scrollbar`), and the form placeholders (in the secondary ink, passing contrast). These are the cheapest signal that a page was built and not assembled, and the first thing generated sites skip.

**Colour.** Body text and its background pass 4.5 to 1, large text and controls 3 to 1, in every theme the site ships. Never put grey on a coloured field: derive the secondary text from that field's own ink. On a dark theme, add one step of weight or 0.01em of tracking to light text, and a touch more leading, since light text looks heavier on dark.

**Pictures.** Every image has its width and height, and alt text (or `alt=""` when it is decoration). A row of pictures shares one crop ratio. The set shares one treatment: all greyscale or all in colour. No text sits over a picture without a calm area under it.

**Icons.** One drawing grid, one stroke weight, one size optical step across the set. Every icon is inline SVG. An icon that stands alone has a name for screen readers.

**Copy.** Controls name their action in one or two words. Numbers add up. Claims match the brief. Plain words beat genre words. Curly quotes and apostrophes. No counters such as "3 of 8" unless the count says something the reader needs.

**Motion.** One focal moment. Every move has a reduced-motion version that keeps the content and drops the travel. Loops pause off screen and stop under reduced motion. Nothing waits on an animation before the content shows. Exits are faster than entrances.

**Code.** No raw colour in a component: every colour comes from a token. No `transition: all`. No leftover debug output, dead selectors, duplicate tokens, or styles for markup that no longer exists. Run `scripts/slop.mjs` again, and fix what it finds.

## Steering moves

Three moves, named for the pot: more heat, less heat, boil down. Use one move when a round names a feeling about a part of the page. Each move applies to the named part only. Everything around it stays as it is, and no new colour, typeface or effect is added unless the move asks for it.

**More heat** answers "flat" or "timid". A section reads flat when it quietly opts out of the strongest moves the rest of the page already makes. Find those moves: the display type at full strength, the motif the page owns, the density the neighbours use. Raise the flat part to that level, using its own type scale and its own motif. Commit to one decisive move, then quiet the things around it so that move reads. If every element got louder, the section got flatter.

**Less heat** answers "loud", "shouting" or "tiring". Pull the saturation of the loudest colour toward 70 to 85 percent of its strength. Drop the heaviest weight one step. Shorten the travel of any motion. Remove the decorations that do no job. Add space before anything else. Keep the idea and the accent. Restraint still needs a point of view: plain grey on white is not quiet, it is unfinished.

**Boil down** answers "busy", "too much" or "where do I look". Find the one job of the screen. Remove the second action, the repeated line, the decorative container, and move the detail behind a tap. Check against the brief that nothing it asked for has gone. The test is the one from `sauce-sections`: name the section's job in one line, and the object that does it.

After any move, run the scan and the sweep again, then look at the screen the move changed, at 1440 and 390.
