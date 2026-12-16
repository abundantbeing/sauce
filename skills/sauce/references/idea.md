# Finding the idea

The difference between a page that looks designed and one that looks generated is almost never the finish. It is whether there is an idea that only this client could have, carried through everything.

## Crawl first (redesigns)

Use the client's real content, every template:

- `sitemap.xml`, the RSS feed, paginated index pages, and every post or product: title, date, summary, tags, cover image, the full body.
- Every template type: home, index, detail, tag or category list, archive, about, contact, 404, search.
- Note what is broken on the live site (stale sitemap, wrong counts, inconsistent tags, missing images, slow pages): telling the client builds trust.

Save the crawl as data (JSON) the build reads, not as copy-pasted HTML.

## Inventory

Write eight to twelve things that belong to this client and to no competitor:

- **The name**, and what it means literally and physically. (A name about slacking off: slack rope, a hammock.)
- **The place**: the street, the building, its materials, its light, its signs and paint colours.
- **The objects of its world**: tools, machines, packaging, printed things (tickets, labels, menus, timetables, forms, drawings).
- **Its numbers**: the real figures that define it (seats, depth, minutes, the year, the batch size).
- **Its constraint**: the thing it lives with (one batch a month, by appointment, closed in winter, only at night).
- **Its rituals and hours**: when things happen.

## When the inventory is thin

Ask the subject these, and keep any answer that is specific enough to draw:

- **Its output.** What does it produce? Put the real output on the page as material.
- **Its shape.** What does it look like in cross-section or in silhouette? Enlarge that, or make it the one motif.
- **Its name.** Can the letters hold a photograph, stack into a wall, or split across corners?
- **Its place.** Is there one view that makes someone want to be there?
- **Its ritual.** Is there a sequence the page can perform as it scrolls?
- **Its printed things.** The ticket, menu, label, receipt, timetable or manual that already exists in its world.
- **Its opposite.** Which other category owns the feeling this one lacks?

## The rut, three candidates, a roll

1. **Name the rut.** Write the page every competitor in the category ships, in one line, concretely: "a hero video of the dining room, a menu PDF, a reservations button, Instagram tiles". Add the forms of the last three builds (`deal.mjs history`). Nothing on this list may be a candidate.
2. **Three candidates.** The dealer hands you three lenses (the place, a printed thing, its constraint, a tool of the trade, its opposite, and so on). Write one candidate idea through each lens, each a sentence from the inventory, each with its signature interaction in a line. Three real candidates from three kinds of material, never three wordings of one idea.
3. **Test them.** Run the two tests below on each: the moves test and the competitor test. Strike any that fails.
4. **Roll.** `deal.mjs roll <n> --strike <numbers>` picks one of the candidates still standing: strike every one that failed a test, so a struck idea is never built. Take the roll unless one candidate is clearly stronger for this subject, and then say why in a line. The roll is there so that the same kind of idea does not win every time because it is the easiest to write.

## The idea

One sentence that ties an item from the inventory to a world its buyer recognises, so the page can behave like that world: for a place or a trade, its physical world; for software, the product at work (below, "Software").

- A site named for slacking off: *the machines work the shift while the human slacks, and the cables hang slack*: a masthead that hangs from a wire and slacks off when idle, dividers that pull taut.
- A directional drilling contractor: *the page is the job site marked out before digging*: locate-paint colours mean services, the scroll is a bore passing under the road.
- An astrology writer: *today's page of an old almanac*: the real moon tonight, red-letter days for gatherings.

Test it: can you name the **signature interaction** (physical, responsive to the visitor, memorable enough to tell someone about) and **four to six supporting moves** (chrome icons, dividers, the scrollbar, the theme switch, the 404, the footer) that all answer to the same sentence? If not, the idea is a theme, not an idea. Try another inventory item.

## The competitor test

Put the nearest real competitor's name into the sentence: the bakery two streets away, another oak furniture maker, another hut on the same mountain. If the sentence still works, the idea belongs to the category. "A loaf of bread" is every bakery; "the seven doors of the street this one is named after" is only this one.

## The category test

Show the first screen to someone who has not read the brief. Within five seconds they should name the kind of business it is: a jazz club, a plumber, invoicing software. If they would say "an engineering firm" for an AI product, or "a print shop" for a bistro, the idea has dressed the client as another category. Keep the idea's material, and put the client's real offer in front of it.

## Software

For software, an app or an AI product, the product is the subject, and the buyer wants to see it work before they read about it.

- **The inventory is its moments.** One real task from start to finish (a missed call answered, a booking landing in a calendar, an invoice paid), what goes in and what comes out, the screens a user lives in, the alerts it sends, its real numbers.
- **The rut** is a gradient hero with a laptop screenshot, a row of icon cards, a logo strip and a pricing table. Name it, then leave it.
- **Product moments are the art.** Build each moment in the site's style with `sauce-app`'s kit, from this product's own content: the caller's words, the slot it booked, the price it quoted, the text the owner gets. The hero is the moment that sells the product; each feature card shows its own moment. Each plays as it scrolls into view, the way a short screen recording would (a message arriving, a slot filling, a summary landing), and holds its final frame; the hero loops while it is on screen, and under reduced motion every moment is its final frame. `sauce-app`'s "Moments on a landing page" says how to build them. A grey dashboard with placeholder bars is not a moment; neither is a phone with a blank screen.
- **The idea still applies.** It decides how the moments are framed and staged (the lighting, the materials, the motion, the voice), not whether the product is shown. A product that is only explained through a metaphor fails the category test.
- **Generated art** works around the product: a scene of the customer's world, a texture, a symbol. It never stands in for the product's own screens.
- **A conversation is staged as the product's own screens.** When the brief asks to show a call, a chat or a reply, it is never a script on a plain ground. Put it in cards and displays the product would really show: the call screen with the caller, a running timer, a waveform that moves while someone speaks and captions line by line; beside it, what the product did landing as it happens (the slot booked, the quote, the text on the owner's phone). Sound is the client's to supply; the page reads complete without it.

## The live thing

The signature interaction is often one thing the visitor can do, or something that differs on each visit, made from the idea: choose a wood and see the chair in it; set the loan and read the real monthly figure; see whether the stove is lit right now and how long until the last ferry. It uses the subject's real content, works on a phone with a thumb, has a plain fallback without script, never blocks reading, and is one thing, not a playground. Build it with the hero. Do not add it as motion late in the build.

## Two failures to avoid

- **The default kit.** Gradient hero slab, blurred blobs, a serif headline with one italic word, dot-prefixed labels, a bento grid, a stats row, a pill button. Executed well it still reads as generated.
- **The borrowed costume.** "Make it brutalist", "make it a newspaper": a genre with no reason. It reads as a template of a different kind.

## Say it as you start

A line or two to the person as the build begins: the idea sentence and the signature interaction. Then keep building. Nothing waits for their approval: the design comes out of what they are building, and the first thing they judge is a page that already looks finished. When they want a change, they say so, and it is cheap because the plan is written down.

## Symbols over words in the chrome

Replace generic chrome with objects from the idea's world: a printer's loupe for search, a server rack for the menu, a colour bar for the theme, a keycap with an LED, a pull-cord light switch. Generic sun and moon icons and hamburgers undo the concept.
