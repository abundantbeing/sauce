# House rules, in full

The card in `SKILL.md` has each rule in a line. Here is the whole of it, and why it is there.

## 1. One idea

Every effect answers to it. A borrowed costume ("make it a newspaper") is not an idea; the idea comes from the subject.

When every effect answers to one sentence from the subject, the page reads as designed; when effects are chosen one by one, it reads as decorated. On one early site the first attempt, built from a design kit, was called "complete AI slop"; the second, a newspaper costume, "cool, but still basic"; the third, built from the name, landed.

## 2. Only one thing is huge

Everything else is set at a modest, readable scale.

Scale is a spotlight. Two huge things cancel each other, and a page of huge things has no hierarchy. Section heads, titles and numerals stay moderate; the masthead, the stage or the product is the one big thing. A name that closes the footer may be large too, because it is never on screen with the first.

## 3. Decoration does a job or goes

No decorative numbering (01 / 02, No. 01, Step 2, Phase 01) as labels; no small label above every heading; no em dashes in page copy; no filler words ("seamless", "elevate", "unlock", "next-gen"); no invented stats, quotes or logos; no generic product UI (grey boxes, placeholder bars, a dashboard with no story in it).

Generated pages are recognisable by their ornaments: index numbers on sections (01 / 02, "No. 01", "Phase 2"), a small uppercase label above every heading, middle dots between everything, em dashes, "seamless", hairline grids for no reason, status dots that mean nothing, invented "Trusted by" logos and made-up stats. The same devices are right when they carry real structure or data in the style's world: a ruled index table in a broadsheet, an entry number that is the entry's real position, a mono measurement on a technical callout. Ask of every device: what job does it do here?

## 4. Never the category template

No gradient-blob hero, bento grid of icon cards, pill-button-everywhere, glass nav, or "Trusted by" strip in the hero.

Each category has its default page (the SaaS gradient void, the restaurant food-video hero, the contractor hard-hat stock photo, the wellness lotus and pastel sunset). Each style names the template it replaces; read that line before building.

## 5. Real assets

Brand assets used as given, never redrawn. Generated art in the style with real transparency on the site's stock, in each theme it ships (never a blend mode). Never crop or patch a generated image: regenerate.

A redrawn logo is a wrong logo. Hand-drawn SVG stand-ins for a brand mark are always noticed ("that is not our logo"). Use the client's real files; when art is needed, generate it in the style and process it properly.

iPhone Safari skips `mix-blend-mode` on images, so a white-backed print shows as a white rectangle there. Take the paper out of the file and ship a dark-stock twin (`sauce_art.py print`).

Cropping cuts the composition the image was made for. Regenerate with a better subject or composition instead.

## 6. Every image declares width and height

Nothing jumps while loading.

Without them the page jumps as images arrive, and the jump moves what the visitor was about to tap.

## 7. Measure type after its font loads

Nothing pops in small and then jumps.

Text fitted to a width in the fallback font comes in small and then jumps when the real font arrives. Hold it hidden until `document.fonts.load()` resolves, then measure.

## 8. A designed header, footer and scrollbar, every time

For this business, on phones too. No grey system scrollbar anywhere.

They are on every page; a stock bar and a link-column footer undo the concept on every page. Each style specifies its own.

The scrollbar is on screen for the whole visit; a grey system bar beside a designed page is the first thing that breaks the spell. The page gets a bar drawn from its own idea, every inner scroller its ink, every horizontal row a track of its own (`sauce-scrollbar`).

## 9. Motion with reduced motion

Every move has a reduced version; nothing important depends on an animation.

Motion makes the page physical; some people get sick from it. Every move has a reduced version, and nothing important waits on an animation.

## 10. Verified at 1440 and 390, in each theme the site ships

Before anything is called done.

Most visitors are on phones. A page checked only on a laptop is half checked; a two-theme site checked in one theme is half checked again.

## 11. One theme unless there is a reason for two

Most sites ship one: the style's own, or the brand's, pinned so it holds whatever the visitor's system setting (`recolor.py --theme light` or `dark`). Ship light and dark only when the site has a reason: long reading or documentation, an app or dashboard used for hours, an audience that reads at night, a brand that lives in both, or the client asks. Then, and only then, it gets a theme control. Every library style has both palettes ready, so either way is one command.

A second theme doubles the art, the checks and the chances of a muddy screen. Most sites ship one, pinned so it holds whatever the visitor's system setting. Two themes are for long reading, documentation, apps used for hours, audiences at night, brands that live in both, or a client who asks.

## 12. Credit is optional

Sauce adds no credit of its own. If the designer or the client wants a credit line, it sits small in the footer's legal line.

The site belongs to the client.

## 13. The hero is composed, not assembled

It takes one form from the pool (`references/hero.md`): a picture made for the layout, the type as the picture, the style's object at hero size, a live board, a plan to enter, a 3D object, the full-bleed view, the product alone, or the real product working. Whichever it is, one thing leads, the name is set in the style's own type, there is one object to act on, a header with something live in it, and one load sequence. No props arranged on a wall, no stock serif headline (the commonest AI giveaway), no plain bar of links.

A collage of props is the commonest way a clever idea still looks like a template: each piece is fine and nothing leads. Composition is deciding what is left out.

## 14. Zoom in before you say it is done

The audit measures boxes and letter outlines; your eyes still check the first screen at 1440, 390 and 320 for a missing bottom bar on an E, a line touching the one above, an image cut off by its frame.

Measured boxes can all be right while a letter has lost its foot. The person will see it in the first second, and a check that only reads numbers never will.

## 15. No shadows behind boxes

Flat fills, outlines and rules. No drop shadow, no hard offset block under a button, card or panel; depth comes from layering, scale and colour. The one exception is a product moment on its stage: it is a picture of a real screen in light, so it carries the light a screen carries (a lit stage, a pool of light under the window, a soft layered shadow and a top highlight), declared in the kit's `--sm-light` and `--sm-depth`. An object that stands on a ground (a product, a bottle, a bike, a 3D part) has the shadow it casts there: soft, close under it, tinted with the ground's own hue and never grey or black, and never under a box. Nothing else on the page floats.

A shadow under a card says that somebody reached for the default. An object on a table without one says that it was pasted there. The rule is one rule: light behaves as it does in the world.

## 16. Every site ships its brand surfaces

A bold favicon and app-icon set drawn for 16 pixels, its mark one symbol of two or three shapes that says the name or the product's job (three stacked lines for a product called Linework, a ticket stub for a box office), a web manifest, and a 1200 x 630 social share card with the name set in the site's own type, all made by `sauce-brand` and wired into `<head>`. A letter on a coloured square, a blank link preview or a card with a misspelt name is unfinished work.

A tab, a home screen and a pasted link are often the first thing anyone sees of a site. A blank one says that nobody finished.

## 17. Every section has one job and reads as one object

Its job fits in one line, the eye has one place to start, and the detail waits one tap away. Pictures and icons sit inside their containers, effects never play over the words being read, and a price is told once, in full, with what it includes (the one exception is an offer that is itself the opening line). A section that cannot say what it is for is cut. `sauce-sections`.

A section built by adding parts (a list, then a panel to show the hovered item, then a legend, then a counter) ends up with three places to start and reads as too much, however good each part is. Owners say it plainly: "it's too much to go through", "do we even need this section". Name the job in one line first, build the one object that does it, and put the detail behind a tap. The same goes for what sits inside: a picture hanging off a card's corner, an effect dissolving the text someone is reading, a price dropped into a services list without what it includes. Each makes a section look slapped together.

## 18. No blank screens

When a scroll scene lets go, the next section's heading is already on screen, on desktop and on phones. A screen of bare background between two sections is a bug, and so is a stretch of plain ground taller than half a screen, or a gap over 240px between sections on a desktop, unless something closes it on purpose (`sauce-sections/references/rhythm.md`).

A scroll scene that ends on its own background, with the next section starting a screen further down, reads as a broken page: the visitor keeps scrolling through empty colour and wonders whether the site has ended. Tie the scene's last move to the next section's arrival, and step through it slowly on a phone before calling it done.

## 19. Fast without changing the look

The first screen loads first, nothing runs where nobody can see it, loops run on the compositor, and every speed change is measured before and after with screenshots that match. `sauce-speed`.

A designed page earns its art and motion only if it opens quickly and sits still quietly; a hot phone and a slow first screen undo the design. Speed work that changes how the page looks is a design change made by accident, so every speed change is measured with the same numbers and screenshots before and after.

## 20. Equal margins, and every void closed

The left and right margins match at every width, never under 16px, and no section keeps its text in one half with the other half empty. Where a void appears, something closes it on the far side (the section's picture, a second column, a list, a figure or a field of colour). Otherwise it is a hole. `sauce-sections/references/rhythm.md`.

One pair of margins, the same on both sides at every width, makes the page read as one sheet. A section pushed to one side, with the other half empty, reads as a mistake before anyone reads a word. A void is placed only when something closes it on the far side. Otherwise it is a hole, and visitors name holes first: "big random blank spaces", "everything shifted to one side".

Taking the decoration away is half the job. The other half is substance: type at its real scale, the full content of every section, a picture made for the subject, a field of flat colour. A page that lost its ornaments and gained nothing reads as a wireframe. Fill the space with scale, content or a picture, never with another ornament.

## 21. Browser surfaces are designed

The text selection, the caret, the form controls, the focus ring, the link underlines and the scrollbars carry the palette, not the browser's defaults. `sauce-styles/base.css` sets the first ones; `sauce-critique` checks the rest.

Text selection, the caret, form controls, focus rings, link underlines and scrollbars belong to the browser unless the page claims them. Generated pages leave them at defaults that match no design, and that is one of the quickest signs of assembly. `sauce-styles/base.css` themes the first set; `sauce-critique` checks the rest.

## 22. No tells, and the subject shows

The tells check runs with zero FAIL, every WARN is fixed or defended in one sentence, and at least two things only this client has can be seen on the first screen. None of the tasteful default either: a cream ground nobody chose, the fashionable grotesque, mono labels in brackets, a film of grain, a bento grid, copy about craft. A style decision is declared, not assumed (`sauce-allow`). `sauce-reduce`.

A page can follow every rule above and still carry the marks of a page nobody looked at: a gradient left on one button, an emoji in a status, an exclamation in a toast, a loop on a dot that is not live. Each is small; together they are what people mean by "AI-made". The check finds them by measurement, so they never depend on someone noticing. It is relative to the style, because a mark is slop only when nobody chose it; a style that uses tracked capitals as structure says so and passes. The inventory test asks the other half of the question: not only "is anything wrong" but "whose page is this". If none of the client's own things can be seen on the first screen, the page is a template in a good costume.

## 23. An interaction finishes what it says, and stays where it was made

A control named for a physical act does the act all the way: a ticket you take tears off along its perforation and comes away, a lid you lift comes off, a print you develop comes up from blank. And its effect stays in the section where it was made: picking an origin, a flavour or a colourway recolours that section, never the header, the other sections or the footer. Only the visitor's own theme control changes the whole site. `sauce-motion`.

A control that names a physical act sets up an expectation in the hand: "take this ticket" promises a tear. When the button only changes its label, the metaphor is a costume and the visitor feels the gap at once. Build the last frame of the act first (the stub torn free, the lid off, the print fully up), then the motion that gets there. The same instinct keeps an effect local: a visitor who picks an origin in one section expects that section to answer, and a whole site turning colour reads as a mistake, not a reward.

## 24. Software shows itself working

For anything people use on a screen (software, an app, an AI product), the hero and every feature show a product moment: one real task of this product with real content (the call arriving, the booking landing, the summary on the owner's phone), built in the site's style with `sauce-app`'s moment kit (`kit/moments.css`, `kit/moments.js`), on a lit stage, playing as it scrolls into view (the hero loops while it is on screen), with its finished picture under reduced motion. The moment does not decide the hero's form: it can lead (the `demo` form), or sit inside whatever form was dealt (a call card under the plan's cutaway, the booking on the ticket, the summary in the picture's calm part). Every site's hero is its own. Each feature is a card that shows its moment, never an icon and a paragraph. A product explained only in words, or only through a metaphor, is unfinished however good it looks. `references/idea.md`, "Software".

People buy software they can picture themselves using. A paragraph with an icon asks them to imagine it; a real task, playing through, does it for them.

## Tells to look for in review

`sauce-reduce/scripts/reduce.mjs check` measures the common tells (gradient text, glows, emoji as icons, filler, decorative numbering, shadows behind boxes, loops that are not live, a pile of buttons, a grid of icon cards); `sauce-reduce/references/tells.md` lists them all. These need eyes:

- A headline over two lines on a desktop or three on a phone, or a second huge line competing with the first.
- Any label above a heading that only repeats the section name.
- Numbers that number sections.
- The em dash anywhere in page copy.
- Generic chrome icons (sun and moon, a plain hamburger, a magnifier with nothing of the world in it).
- A coloured stripe down one side of a card or callout, a headline with a marker underline, a tilted pill, gradient text, or a glass bar.
- A hard offset shadow under a card, a button or a label. Depth comes from layers, scale and tone (rule 15).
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
