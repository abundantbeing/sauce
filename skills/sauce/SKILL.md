---
name: sauce
description: Use when designing, building or redesigning a website, landing page, portfolio, product page, app or dashboard that must look designed rather than templated - "make it fire", "award level", "not AI slop", or any interface where taste is the point. Start here; it runs the build and calls the other Sauce skills when they are needed.
---

# Sauce

One idea taken from the subject, a committed style, custom art, a real header and footer, motion that feels physical, and it holds on every screen. This card is the whole run. Open a reference or another skill when its step says so, not before. A step that raises a question has its details in `references/run.md`.

**Which run?** A new site or a redesign: this one. The inside of a product (an app, a dashboard, an admin panel): `sauce-app`. A screen that exists and should only stop looking generic, or a review with no edits: `sauce-reduce`.

## The run

1. **Read what is real.** The brief, the brand files, and for a redesign every page of the old site. List each ask with its verb (hear, try, book, compare) in `.sauce/build.json` as `asks`, and mark what delivers it with `data-ask="<id>"`. Note live bugs; the client will want them. `references/idea.md`.
2. **Inventory the subject.** Eight to twelve things only this client has: its place, objects, printed things, constraint, numbers. For software, the product at work is the subject. More than one page: draw the map (`references/pages.md`).
3. **Deal the hand.** `node scripts/deal.mjs --brief "<one line>"` (`--no-art` with no image tool). It reads the trade and what is being made (`--kind site`, `app` or `dashboard` puts it right), then deals a style, a ground and colours, a hero and how it is laid out, the second screen, the header, the first line, what the visitor leaves with, a tempo, a voice and three ways to an idea, away from the last builds. Wrong trade: `--trade <id>`. What the person asks for always wins: `--set key=value` fixes that part and the rest is dealt round it, or kept once dealt. Never deal again to fish.
4. **Find the idea.** One candidate from each lens, strike what fails a test, `deal.mjs roll 3 --strike <n>`. Then one sentence, one signature interaction, four to six moves that answer to it. Tell the person in a line and keep building. `references/idea.md`.
5. **Set the style.** Take the dealt one's idea and moves, never its costume: colours, type, scrollbar and layout are this site's own. `sauce-styles`; a reference to match goes through `sauce-recipe`; no supplied logo means a name drawn in `sauce-lettering`.
6. **Write the claims, then the page.** The argument in order, each claim with what proves it (`references/copy.md`), then `deal.mjs courses --claims <proofs>` lays out the middle. Compose the first screen (`references/hero.md`) and write `.sauce/spec.md` (`references/spec.md`): every number, every word, the phone, the load, eight to fifteen checks you can measure.
7. **Make the art.** `sauce-imagegen`; a 3D object, `sauce-stage`; a picture in dots, `sauce-dither-print`.
8. **Build from the spec.** Tokens and `base.css`, header, phone menu and footer (`sauce-nav-footer`), scrollbars (`sauce-scrollbar`), sections (`sauce-sections`), the signature early, then motion (`sauce-motion`), last the favicon, icons and share card (`sauce-brand`).
9. **Verify like a skeptic.** All with zero FAIL: `sauce-critique` `slop.mjs`, `sauce-reduce` `check --inventory`, `sauce-responsive` `sweep.mjs <url> --all`, `pages.mjs` for many pages, `sauce-speed` `frames.mjs`. Read the screenshots. No script, reduced motion, keyboard, console. Then the critique's sixteen passes, three rounds at most. A Stop hook holds the build to this; what is waived gets a reason in `.sauce/waivers.json`, and a FAIL is never waived.
10. **Hand over.** Where to see it, the idea in plain words, each ask ticked with where it lives, what stands in for real photographs, what was not checked, the live bugs. A film of it, if wanted: `sauce-reel`.

## House rules

They hold on every page, in every style. Each in full, with its reason: `references/house-rules.md`.

1. **One idea.** Every effect answers to it, and it comes from the subject.
2. **Only one thing is huge.**
3. **Decoration does a job or goes.** No numbered labels, no small label over every heading, no em dashes, no filler words, no invented figures, quotes or logos.
4. **Never the category template.** No gradient blob, no bento of icon cards, no glass bar, no "Trusted by" strip.
5. **Real assets.** The brand's files as given; art made for its place, with real transparency, never cropped to fit.
6. **Every image declares width and height.**
7. **Type is measured after its font loads.**
8. **A designed header, footer and scrollbar,** for this business, on phones too.
9. **Motion with reduced motion.** Nothing important waits on it.
10. **Verified at 1440 and 390,** in each theme it ships.
11. **One theme unless there is a reason for two.**
12. **Credit is optional.** Sauce adds none.
13. **The hero is composed, not assembled:** one thing leads, one thing to act on, one load.
14. **Zoom in before you say it is done:** letters, edges, crops.
15. **No shadows behind boxes.** An object on a ground casts one; a box never does.
16. **Every site ships its brand surfaces:** icon set, manifest, share card.
17. **Every section has one job and reads as one object.**
18. **No blank screens** between sections or after a scroll scene.
19. **Fast without changing the look.**
20. **Equal margins, and every void closed.**
21. **Browser surfaces are designed:** selection, caret, fields, focus, underlines.
22. **No tells, and the subject shows** on the first screen, twice.
23. **An interaction finishes what it says, and stays where it was made.**
24. **Software shows itself working,** in a real task with real content.

## The person you build for

They judge by eye and fast. Show progress early, speak plainly, never ask them to approve a plan. When they say something looks off, measure it before arguing; they are usually right. Record what they react to: `deal.mjs like floodlit`, `deal.mjs dislike paper`.

`references/quality.md` is the bar a first build is held to. Look at it before step 8 and again after step 9.
