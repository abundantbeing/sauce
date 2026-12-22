# Rhythm and the frame

## The middle of the page

A page is a meal, not a stack of trays. Before any section is drawn, its claims are in order and each has its proof (`sauce/references/copy.md`), and `deal.mjs courses --claims ...` has dealt each a composition. Then read the run as a whole:

- **No two neighbours share a shape.** Not the same columns, not the same side for the picture, not the same count of things. Alternating picture left, picture right is one shape done twice.
- **Scale leaps.** Somewhere in the middle one thing is suddenly four or five times larger than what came before it, and one is suddenly small and alone. The dealer marks where. Without a leap the page hums on one note.
- **The densest section follows the emptiest.** A table, a timetable or a list of forty things lands after a screen with one picture on it.
- **One still stretch** where nothing moves and something is read.
- **The second screen belongs to the hero.** It carries the same thing on (`sauce/references/hero.md`), so the middle starts at the third.
- **The last section before the footer asks,** and the footer ends. They are two jobs.

The grid is felt through alignment, not drawn. A composed page has one frame, two or three anchor lines, sections that differ from their neighbours, and no holes.

## The frame

- One pair of margins for the whole page, equal on both sides at every width, and never under 16px, phones included. The navigation sits on the same margins as the content. A header on a different inset from the page is one of the most common small faults.
- Large things run to the margins: type, pictures and colour fields. Constrain only the measure of running text, with a `max-width` in `ch` on the paragraph. Do not wrap the whole page in a centred container by reflex. On very wide screens, cap the layout at about 1760 to 1920px.
- A bleed starts from the margin. A row of pictures that runs off the right edge still starts on the left margin.
- Asymmetry goes inside the grid, never in the frame. An off-centre line, a third of the way across, works on symmetric margins.

## Anchor lines

- Choose two or three vertical anchor lines for the whole page: where the headline starts, where the section headings start, the price column. Every text block starts on one of them. Six anchor lines means no decision was made.
- Headings start on the outer margin or on the page's inner anchor line, in the same place for every section.

## Voids: placed or holes

A large empty area is either a rest, which something closes on purpose, or a hole, which nothing closes. Visitors name holes first, before any detail.

Things that close a void:

- The picture itself, with the type docked at its edge.
- A picture across the void: the photograph at the far side of an empty band, or the opposite picture in a stagger.
- The type, set large enough to span the space, or two short texts at the two ends of one baseline.
- On a one-screen page: the wordmark, the navigation and one fact, in the corners.

Things that do not close a void: a hairline, a grid line, a faint watermark, a decorative shape. Close it with the picture, the type, a step in ground tone or a field of flat colour.

Where holes come from, in rough order of frequency:

1. A gap between sections stretched too far.
2. Text in one half of a section, with nothing in the other half.
3. Content that arrives late: a reveal that has not fired, so the visitor scrolls onto bare ground while the words fade in.
4. A short block stretched to a full screen: a footer padded to the viewport, or a lone heading on its own screen.
5. A pinned scene that holds almost nothing for several screens.
6. Pictures of different heights, top-aligned in a row, leaving a gap under the short one.

## The numbers

- Sections sit 120 to 240px apart on a desktop, counted from the last line of one to the first line of the next. On a phone the gap is about 112px, which is what two default section paddings give (`--section` starts at 56px). A change of ground colour lets the gap be a little smaller.
- More than about 40 percent of a screen of plain ground between two sections is a hole.
- A heading has at least twice as much space above it as below.
- No stretch of the page taller than half a screen holds nothing at all. A pinned scene holds something at every scroll position.
- The first screen counts. When the sentence and the button take the left third, the upper right holds something (a picture, a fact, the action), or the name grows to meet them. An empty block over 28 percent of the first screen reads as a hole.

## Section variety

- No two neighbours share a layout. Name each section's layout in one word: split, list, statement, full bleed, strip, grid. The same word twice in a row is the template showing.
- Alternate dense and empty, picture and type, light and dark, so the scroll has a rhythm.
- A repeated module, such as a row of cards, is for archives only: a work index, a menu, a schedule. Anywhere else, repetition reads as a kit.
- Break the system once, on purpose. After the rule is established, one planned exception (a single centred line, one inverted section) is what makes the rule visible.
- A short page is fine. Do not add a section to look complete. Each section carries a claim (`sauce/references/copy.md`, section 1).

## Endings

End on a designed scene, not a column of links: the name at full width, the hero repeated in inverted colours, one contact fact set as a headline, or one quiet line. Practical facts (address, hours, email, the legal line) sit in the text face at a readable size, on the page's anchor lines.

## The phone is a second composition

- Each section has its own phone paragraph: what a phone visitor needs first.
- One dominant thing on the first screen. Re-author the line breaks, re-crop the pictures to portrait, and keep the unevenness with alternating widths rather than making everything full width.
- Margins 16 to 20px, body text 16 to 18px, touch targets 44px high.
- Sideways scroll and three-line headlines usually show up at 390 first. Check them there in every round.
- Navigation takes one row on a phone, so the headline, the supporting sentence and the action stay in the first screen. On a desktop, the navigation takes no more than about a tenth of the first screen.
