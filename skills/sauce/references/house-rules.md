# House rules: the reasons

**One idea.** When every effect answers to one sentence from the subject, the page reads as designed; when effects are chosen one by one, it reads as decorated. On one early site the first attempt, built from a design kit, was called "complete AI slop"; the second, a newspaper costume, "cool, but still basic"; the third, built from the name, landed.

**Only one thing is huge.** Scale is a spotlight. Two huge things cancel each other, and a page of huge things has no hierarchy. Section heads, titles, numerals and footer words stay moderate; the masthead, the stage or the product is the one big thing.

**Decoration does a job or goes.** Generated pages are recognisable by their ornaments: index numbers on sections (01 / 02, "No. 01", "Phase 2"), a small uppercase label above every heading, middle dots between everything, em dashes, "seamless", hairline grids for no reason, status dots that mean nothing, invented "Trusted by" logos and made-up stats. The same devices are right when they carry real structure or data in the style's world: a ruled index table in a broadsheet, an entry number that is the entry's real position, a mono measurement on a technical callout. Ask of every device: what job does it do here?

**Never the category template.** Each category has its default page (the SaaS gradient void, the restaurant food-video hero, the contractor hard-hat stock photo, the wellness lotus and pastel sunset). Each style names the template it replaces; read that line before building.

**Real assets.** A redrawn logo is a wrong logo. Hand-drawn SVG stand-ins for a brand mark are always noticed ("that is not our logo"). Use the client's real files; when art is needed, generate it in the style and process it properly.

**Real transparency, never a blend mode.** iPhone Safari skips `mix-blend-mode` on images, so a white-backed print shows as a white rectangle there. Take the paper out of the file and ship a dark-stock twin (`sauce_art.py print`).

**Never crop a generated image to make it fit.** Cropping cuts the composition the image was made for. Regenerate with a better subject or composition instead.

**Width and height on every image.** Without them the page jumps as images arrive, and the jump moves what the visitor was about to tap.

**Measure type after the font loads.** Text fitted to a width in the fallback font comes in small and then jumps when the real font arrives. Hold it hidden until `document.fonts.load()` resolves, then measure.

**A designed header and footer.** They are on every page; a stock bar and a link-column footer undo the concept on every page. Each style specifies its own.

**Branded scrollbars.** The scrollbar is on screen for the whole visit; a grey system bar beside a designed page is the first thing that breaks the spell. The page gets the style's rail, every inner scroller its ink, every horizontal row a branded track (`sauce-scrollbar`).

**Motion with reduced motion.** Motion makes the page physical; some people get sick from it. Every move has a reduced version, and nothing important waits on an animation.

**1440 and 390, in every theme it ships.** Most visitors are on phones. A page checked only on a laptop is half checked; a two-theme site checked in one theme is half checked again.

**One theme unless there is a reason for two.** A second theme doubles the art, the checks and the chances of a muddy screen. Most sites ship one, pinned so it holds whatever the visitor's system setting. Two themes are for long reading, documentation, apps used for hours, audiences at night, brands that live in both, or a client who asks.

**Removing ornament leaves space, and space is not a finish.** Taking the decoration away is half the job. The other half is substance: type at its real scale, the full content of every section, a picture made for the subject, a field of flat colour. A page that lost its ornaments and gained nothing reads as a wireframe. Fill the space with scale, content or a picture, never with another ornament.

**Equal margins, and every void closed.** One pair of margins, the same on both sides at every width, makes the page read as one sheet. A section pushed to one side, with the other half empty, reads as a mistake before anyone reads a word. A void is placed only when something closes it on the far side. Otherwise it is a hole, and visitors name holes first: "big random blank spaces", "everything shifted to one side".

**Browser surfaces are designed.** Text selection, the caret, form controls, focus rings, link underlines and scrollbars belong to the browser unless the page claims them. Generated pages leave them at defaults that match no design, and that is one of the quickest signs of assembly. `sauce-styles/base.css` themes the first set; `sauce-critique` checks the rest.

**Credit is optional.** The site belongs to the client. Sauce never adds a credit of its own; if the designer or the client wants one, it goes small in the footer's legal line.

**One job, one object.** A section built by adding parts (a list, then a panel to show the hovered item, then a legend, then a counter) ends up with three places to start and reads as too much, however good each part is. Owners say it plainly: "it's too much to go through", "do we even need this section". Name the job in one line first, build the one object that does it, and put the detail behind a tap. The same goes for what sits inside: a picture hanging off a card's corner, an effect dissolving the text someone is reading, a price dropped into a services list without what it includes. Each makes a section look slapped together.

**No blank screens.** A scroll scene that ends on its own background, with the next section starting a screen further down, reads as a broken page: the visitor keeps scrolling through empty colour and wonders whether the site has ended. Tie the scene's last move to the next section's arrival, and step through it slowly on a phone before calling it done.

**No tells, and the subject shows.** A page can follow every rule above and still carry the marks of a page nobody looked at: a gradient left on one button, an emoji in a status, an exclamation in a toast, a loop on a dot that is not live. Each is small; together they are what people mean by "AI-made". The check finds them by measurement, so they never depend on someone noticing. It is relative to the style, because a mark is slop only when nobody chose it; a style that uses tracked capitals as structure says so and passes. The inventory test asks the other half of the question: not only "is anything wrong" but "whose page is this". If none of the client's own things can be seen on the first screen, the page is a template in a good costume.

**Fast without changing the look.** A designed page earns its art and motion only if it opens quickly and sits still quietly; a hot phone and a slow first screen undo the design. Speed work that changes how the page looks is a design change made by accident, so every speed change is measured with the same numbers and screenshots before and after.

**Finish the act, keep it in its place.** A control that names a physical act sets up an expectation in the hand: "take this ticket" promises a tear. When the button only changes its label, the metaphor is a costume and the visitor feels the gap at once. Build the last frame of the act first (the stub torn free, the lid off, the print fully up), then the motion that gets there. The same instinct keeps an effect local: a visitor who picks an origin in one section expects that section to answer, and a whole site turning colour reads as a mistake, not a reward.

## Tells to look for in review

`sauce-reduce/scripts/reduce.mjs check` measures the common tells (gradient text, glows, emoji as icons, filler, decorative numbering, shadows behind boxes, loops that are not live, a pile of buttons, a grid of icon cards); `sauce-reduce/references/tells.md` lists them all. These need eyes:

- A headline over two lines on a desktop or three on a phone, or a second huge line competing with the first.
- Any label above a heading that only repeats the section name.
- Numbers that number sections.
- The em dash anywhere in page copy.
- Generic chrome icons (sun and moon, a plain hamburger, a magnifier with nothing of the world in it).
- A coloured stripe down one side of a card or callout, a headline with a marker underline, a tilted pill, gradient text, or a glass bar.
- A hard offset shadow under a card, a button or a label. Depth comes from soft shadows on floating things only, or from a tone step.
- A box that floats on a shadow, or an object that stands on nothing. A thing resting on a ground casts a contact shadow: soft, close under it, darker at the middle, in a deeper tone of the ground's own hue (a pale sand ground takes a brown-sand shadow, not grey). A pasted cut-out with no shadow reads as a sticker.
- A footer that is only link columns and a copyright line.
- A grey system scrollbar on the page, a code block or a horizontal row.
- An image with a white or black box around it in one of the themes.
- Anything that moves for no reason, or anything that should feel physical but slides on a CSS ease.
- A section whose job you cannot say in one line, or that has two columns, a panel and a list where one object would do.
- A picture or icon hanging over a card edge, sitting in the gap between cards, or under the words.
- A dither, wipe or print effect playing over text in the middle of the screen.
- A price outside the pricing section, or an "04 of 08" counter on a carousel.
- A screen of bare background after a scroll scene.
- A control named for an act that stops short of it (a ticket that will not tear, a lid that will not lift), or a pick in one section that recolours the whole site.
- An endless animation still running when its section is off screen, or a `will-change` left on for good.
