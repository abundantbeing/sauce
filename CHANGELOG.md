# Changelog

## Unreleased

- **Fable Street, built again (Volume 2):** the repairs desk is now a model house with its front cut away. Water pours into one kitchen, another is dark, the street door stands open. Open a room to see it close, choose an answer, and it mends in front of you. When the last one is settled, evening falls.
- **Vimmel, built again (Volume 2):** the safety check is now a model of the big wheel with a check in each of its 24 cabins. A dark cabin is not proved. Pull the date and the dark climbs the wheel; prove them all and it turns.
- **The Volume 2 gallery:** it opens on a moving picture made of characters, with charts that answer the pointer, and has the scroll rail, the header and the footer of Volume 1.
- **A README you can read in one go:** under 140 lines, with every picture still there and the detail one link away in `docs/`. Two new checks keep it that way.
- **Drawn bars that show (sauce-scrollbar):** the kit's own plain bar was switched off in Chrome and Edge by a line meant for Firefox, so people saw the system bar with its arrows. It shows now, in panels and code blocks too, all eight Volume 2 dashboards have one of their own, and a check (`scrollbar-wins`) keeps it that way.
- **Words under a panel (sauce-responsive):** the sweep fails a line whose end runs under the piece beside it (`half-hidden`), and says which piece and by how much.

## 1.5.0

Every build is now dealt from the trade it is for, dashboards start from a question instead of a row of number cards, a client with no logo gets a name drawn for them, and the pack an agent has to read is little more than half the size it was.

### The dealer reads the trade

- **Fifty-four trades (sauce):** each one knows what its visitors ask first, what proves the answer, and which styles suit it or never do. The brief is read by its own words, so an emergency plumber no longer lands in a civic style because of a filler word. `deal.mjs trades` lists them and `--trade <id>` puts a wrong reading right.
- **Change one part, keep the rest:** once a hand is dealt, `--set mood=ocean` changes the mood and nothing else. A part that cannot live with the new one gives way, and a wrong name lists the right ones.
- **A site, an app or a dashboard:** the dealer reads that from the brief too. "A landing page for our dashboard" is a site, "a dashboard for job sites" is not.
- **Where things stand:** thirteen platings say how the words and the subject share the first screen (in the middle, in four corners, off the edge, on a shelf), with the phone layout and where a picture has to stay calm.
- **The second screen:** every hero form has three moves for what comes after it, so the first screen hands over to the next instead of stopping.
- **The first line and the last thing:** twelve ways to open the first line, thirteen things a visitor can leave with, and eight answers to what a control shows before anyone touches it. Pages stop opening on a claim and ending in a saved file by habit.
- **The middle of the page:** `deal.mjs courses --claims` takes what proves each claim, in order, and gives each its own layout from forty-eight. Neighbours differ, one is a leap in scale, and none comes twice.

### Dashboards that start with a question

- **Nineteen openings (sauce-app):** what needs me now, what will run out first, how much should we make, what changed and why, would we pass today, and fourteen more. Each says what leads, what a phone shows first, the first thing to do, the drawings that suit it and the states nobody draws.
- **Eight drawings that make a point:** `forms.js` adds strips, causes, a cone, a stream, lanes, days, ranges and cohorts, each with its table for screen readers.
- **Dealt as a screen:** a dashboard gets styles that carry work, no shopfront parts, and mostly no menu when it is one screen. `--set station=own` is for a question of your own.
- **Leave one out:** `aside.js` sets a shop, a day or a customer aside and works every figure on the screen out again without it.
- **Volume 2:** eight working dashboards in one gallery, each in its own world and on its own question: a block of flats, a stockroom counted in days, a ferry from above, a week as one sentence, five cheese caves, flowers by bicycle, a swimming squad and a big wheel.
- **No stripe down the side of a card:** a chosen row is marked by its ground and its weight, and the source scan fails a coloured stripe however it is drawn.

### Drawn names

- **A new skill (sauce-lettering):** a client's name is drawn, not typed. `letters.mjs` deals an alphabet for that client, makes its strokes with one of twenty-one tools from the trade (neon, brick, stitch, folded ribbon, enamel, cut sheet), adds one cut with a reason, and checks every letter against the rest at full size and in a header. A proof with a scrambled line has to be read back before the name ships.

### A lighter pack

- **One card for each skill:** every `SKILL.md` fits in 7 KB and says when to open the guide beside it. All eighteen came down from 173 KB to 93 KB, and the front door from 20 KB to 6 KB. Nothing was thrown away: the detail moved into `references/`.
- **One story:** the places where two guides disagreed are settled, among them whether an offer may open a page, how long a pinned scene may hold, which pictures come first and how a footer may end.
- **Tried cold:** two agents who had never seen the pack built a plumber's site and a baker's dashboard with it, and about twenty-five places where a guide was unclear, or pointed at something that had moved, are put right.
- **Commands that run:** the docs say `python3`, and the dealer prints the name your machine uses.

### Harder to fool

- **Words (sauce-critique):** the scan knows the second wave of machine copy (clipped pairs, lists of three, lines that say what a thing is not) and warns on the second use with what to write instead. It knows every shape of decorative number and leaves a real address, date or score alone.
- **Screens (sauce-responsive):** a quick pass steps a page through twenty-four widths and tells each break as a range with a fix. It raises the browser's own text size, reads every word over a picture against the real pixels behind it, and catches a lonely last word, a label that wraps badly and a comma that came loose from its button.
- **The shape of a page:** the sweep keeps a silhouette of the first screen, and the finish gate holds a build that looks like the last ones.
- **The finish gate by hand:** `finish-gate.mjs --check <folder>` says what is open without the plugin. On a machine with no browser, a check nobody could see is marked `[?]`, named in the hand-over, and never passed off as done.
- **The smallest text:** 12px for a label, 13px for anything read and 16px in a field, everywhere in the kits and the examples.

### Repaired

- A page with pictures embedded in it used to hang the scan. It now takes a blink.
- Every dealt palette carries its own words at 4.5 to 1, mid-tone grounds included. Some reds and oranges used to turn the ink white and fall short.
- The installers say what they linked, name the closest match for a mistyped skill, and end with an error when nothing was linked. They run on the bash a Mac ships with.
- Fieldcase, Tide, Sinter and Saltbox open a phone menu, and Switchyard's plan is in its own. Every demo keeps every link of its header in reach on a phone.
- Fieldcase drops its numbered labels and small capitals.
- Links to every gallery site show a picture when they are shared.
- Every demo says in its own words that its business is invented.
- The gallery publishes as plain files, and the repository has no hosted workflow left to fail. Every check and test runs before a commit instead.

### For contributors

- Sixteen new checks hold all of this, sixty-nine in all: one card for each skill, a header in reach on a phone, tabular figures only on numbers, a grid that cannot cut its last line, a pointer to a heading that exists, an icon that stays beside its last word, and ten more.
- The checks and the tests run side by side, and the slow ones were rewritten, so a commit takes about half a minute.
- `docs/evals.md` has a dashboard brief, and a rule that no two pages of a run may share a layout, an ending and a first line.

## 1.0.0

The first public release. Everything below was built in private from October to December 2026 and ships together.

### The last round before launch

- **No pick before the build:** nobody is asked to choose a direction, a comp or a style. What the person asks for (a look, colours, a layout, a reference, a feature) is fixed and kept, Sauce decides the rest from what is being built, says the idea in a line as it starts, and keeps going. A repo check (`no-pick-gate`) keeps a pick step from coming back into the docs.
- **The quality bar (sauce):** `references/quality.md` sets what a first build has to be, for a site, an app or a dashboard: eight things every finished build has, nine questions to ask of a screenshot, and what looks premium and is not. Sketches are judged against it and every critique asks its questions.
- **Colour and type (sauce-styles):** colours sampled from the subject, ground and ink switched as pairs for variants, a quiet frame around colourful content, greys and the dark close tinted toward the scene; a leading headline at 7 to 10vw on desktop and 12 to 20vw on phones, broken by hand, leading set by case and face, an 11px floor and air for small capital labels.
- **Apps and dashboards (sauce-app):** a plan step for apps (`spec.md`, "For an app or a dashboard"), the lead figure set like a headline, charts cut to their argument, small counts drawn as objects, a chart that is its own control, a staged first load, named curves, changes from the painted value, layouts that never jump, notes that say what changed, the scaled one-screen board and phones split into views.
- **Loading screens (sauce-motion):** a loader can turn into the brand mark, never flashes the wrong colour, skips on a key or tap, and `loader()` hands over to the first screen partway through its exit (`arrive`, `handover`).
- **Sections:** figures that prove something replace a row of stat tiles, and tabs replay their panel's build on a change, keep its height and take the arrow keys. A section builds by role on offsets, with a hard stop, instead of fading in as one block (sauce-motion).
- **Stage:** the lit look is tone-mapped neutrally so a brand colour holds in its lit face (`tone: 'film'` for a film look), with a faintly warm key and a cool rim. The source scan warns on the filmic curve (`filmic-wash`) and on a text field under 16px (`input-zoom`).
- **Product moments (sauce-app):** a moment kit for landing pages (`kit/moments.css`, `kit/moments.js`): one real task of the product played on a lit stage, with placements (`fit`, `rise`, `corner`), closed edges, a pause control and its finished picture under reduced motion. A moment starts when it suits it: a one-off once its stage is wholly in view, a looping component as soon as it shows, and `data-start` (`view`, `enter`, `load`) to choose. The demo works on phones: the window stays on its stage, the pause sits in the window bar clear of the words, and the header opens a phone menu.
- **Logo marks (sauce-brand):** `marks.mjs` draws every mark fresh from the client's name and brief on a 24 grid, from nineteen ideas of what a business does (calls, water, heat, bread, paws, leaves, money and more) and five shapes drawn from the name alone. Two clients in the same trade never get the same mark, `--seed` draws a new set, and the sheet picks grounds the marks read on.
- **Interface icons (sauce-brand):** `icons.mjs` goes out to four pinned open sets (phosphor, tabler, iconoir and a pixel set), ranks them for the site's idea and writes only the icons the site uses into one local sprite. Nothing else ships with a client site: no credits file, no footer line, no CDN call.
- **The brief, checked (sauce-critique):** every ask in `.sauce/build.json` needs a place on the page marked `data-ask`, and an ask to hear, see, try, book or compare fails when it is answered only in words. `brief.mjs` runs it alone, and the source scan runs it in the finish gate.
- **Styles are references:** a library style lends its idea and its moves; the colours, the type, the scrollbar and the layout can all be the site's own. The dealer shows the style as something to borrow from, and a move from a second style is fine while one idea leads. Each style still deals moods from its own list when there are no brand colours, and `--set mood=` overrides it.
- **Sections:** a page changes ground with at least three grounds, and its band of strongest colour is one the page already wears.
- **Colourways (sauce-motion):** `colourway.js` recolours the section a colourway is picked in, never the page, with every role solved for contrast.
- **Scrollbars:** the segments type is a sleek 3px line that reads on any ground.
- **Evals:** isolated builds with their own homes and no real credentials in reach, a heating and plumbing brief, and named models and effort in the report.
- **Pages:** the front page, the demos and the examples publish to GitHub Pages.
- **Checks:** a site never credits an outside source, a header nav hidden on phones needs a menu that opens it, a moment's `data-start` is one the kit reads, and frontmatter must be valid YAML, a test never waits on the real clock in its own code (it ticks a mocked one or runs frames by hand), and a script that starts Chrome waits until Chrome has written both its debugging port and path.
- **The build plan (sauce):** Sauce composes the first screen itself (sketching two or three comps and keeping the strongest when an image generator is connected) and writes its own plan into `.sauce/spec.md`, never a step the person has to read, pick or approve: the idea, the signature effect as a procedure, assets, type roles, tokens and easings, the frame and unit, every section with its copy, load and scroll tables, phone and tablet layouts, the reduced-motion still and 8 to 15 acceptance checks. The build follows it value for value, and the finish gate stops a run with no spec or an unticked check.
- **One frame, one unit:** the first screen is composed on a design frame where every size is a multiple of one unit, so it scales as one picture; phones get their own frame, and the hero's load is a timeline per form.
- **Choreography (sauce-motion):** exits quicker than entrances, idle motion out of step, still anchors, one driving value per transition, timing as data, and a settle after input. `damp` smooths by time whatever the frame rate, and `win` reads a progress through its own window.
- **Recipes:** a pinned stage with overlapping windows and controls inert until they land, a reading fill that inks a key paragraph as it is read, a marquee that runs at one speed at every width, and a row that becomes a snapping rail on phones.
- **Moving pictures:** a camera move made from the hero still, encoded light, shown on its first presented frame, and scrubbed from frames, never by seeking. Motion plates come from the frozen still when a video generator is connected.
- **Sets from one sheet (sauce-imagegen):** variants are planned as one sheet and cut into cells with `sauce_art.py cells`, so they share light, lens and hand; a picture's edges are briefed in the ground hex, and `photo --ground` reports whether they melt into it.
- **The scene:** an object standing on a ground casts its contact shadow, tinted with the ground, and a backdrop word can sit behind a cut-out subject while the name itself is never covered.
- **Earned atmosphere:** glass, grain, glow and a fade into the ground are allowed when the spec names their job and one element declares them.
- **Concept mode:** demos and pitches get an invented brand that could exist, figures that agree and every string written; real clients keep the rule against invented stats, quotes and logos.
- **Critique:** each fix is written as values from and to and carried into the spec. The source scan warns on pure black or white ink or ground, and on a ground painted on body and never on html.
- **Type:** split lines are measured with real spaces, and tight display tracking gives back the word gap it takes.
- **Speed:** a weight budget for the first screen on a phone, and a lower pixel ratio cap for full-screen shaders and frame sequences.
- **Stage:** a client's own model comes onto the stage in its look, and toon colours stay true to their tokens.
- **Counters:** a counted figure keeps its final value in the markup until it nears the screen, and text with no number is left alone.
- **The sweep:** every run reports render blockers (a script that throws, a file that fails, an error in the console), fails text whose declared face never loaded, and `--short` sweeps a 1440x720 laptop.
- **Sections that explain themselves:** a control that moves (a slider, tabs, a dial) shows it can be used before it is touched, with one nudge on first arrival and a real answer at rest; timetables and schedules read in ten seconds, one day at a time on one grid with one status per slot; and the short side of a long two-column section sticks, the booking form as well as the FAQ.
- **Scroll scenes (sauce-motion):** a scene whose steps are read as you scroll is driven by the scroll inside a pinned track and checked slow, fast and backwards; a scene that plays by itself finishes in about a second.
- **Headers (sauce-nav-footer):** the centred mark joins the header patterns and the dealer (`centre-mark`): the name in the middle of the bar, the links on its left, the live signal and the action on its right. Every header, menu and footer link is checked to land on the section its label names.
- **Found pictures (sauce-imagegen):** the people in them are the client's own (children and their teachers for a children's school), and the set shares one place, light and grade.
- **No comments in PowerShell either:** the no-comments check reads `.ps1` files, and the Windows installer prints its help with `-Help`, as `install.sh --help` does.
- **Critique passes:** substance fails a timetable a stranger cannot read in ten seconds, collisions flicks through each scroll scene, and the last pass looks at every control before touching it.

### Skills

- **sauce:** the front door. The run from brief to verified page, the dealer, finding the idea, the copy voices, twenty-four house rules and the finish gate.
- **sauce-styles:** fifteen styles by industry (riso-broadsheet, field-ready, almanac, darkroom, datasheet, menu-card, exploded-view, ledger, flyer-wall, gallery, field-guide, civic, floodlit, seamless, window-seat), each with light and dark palettes, prompt blocks and a generated sample. `recolor.py` puts any style in any colours, and pins one theme by default. `contrast.py`, `index.py`, a specimen page, a style board and a template.
- **sauce-imagegen:** image generation through whichever provider is set up (the Codex CLI, OpenAI, Gemini, Replicate or fal, or prompts written to files for any other tool) for direction comps and every site asset, coded directions and drawn stand-ins when there is none, with post-processing for real transparency, dark twins, sizes and a dimensions file.
- **sauce-stage:** cinematic Three.js heroes: scroll-directed camera shots, exploded views, drag to look, tap to inspect.
- **sauce-nav-footer:** designed headers, phone menus and footers, with an accessible behaviour kit.
- **sauce-scrollbar:** fifteen rail skins, one per style, and six more page types: line, segments, fill, map, dial and walker. Branded inner bars and horizontal tracks.
- **sauce-motion:** a dependency-free motion kit with reduced motion throughout.
- **sauce-responsive:** an in-page audit and a zero-dependency headless Chrome sweep.
- **sauce-sections:** sections that are well defined instead of slapped together. The section test (one job, one object, a glance then a tap, it fits its screen, nothing floats for no reason, effects stay out of the text, no blank screens, prices in one place, no counters, every word earns its place), a dependency-free expand kit with rows and stacks that open in place, and tested patterns for scroll hand-overs, autoplay, one-screen tools, editable amounts and inner scroll cues.
- **sauce-speed:** fast loads and smooth frames without changing the look, and `frames.mjs`, a zero-dependency headless Chrome measure of load and every-frame costs that names each animation that misses the compositor (with Chrome's reason), off-screen loops, SMIL, permanent `will-change`, restyle storms and short cache headers, and compares two builds run by run.
- **sauce-brand:** a favicon and app-icon set drawn for 16 pixels from the site's own style, a web manifest, and a 1200 x 630 social share card set in real type and checked letter by letter, from one command. House rule 16 and an audit warning when a page ships without them.
- **sauce-recipe:** a reference turned into a Sauce style, never a copy. `recipe.mjs` tastes a site, a saved page or a picture in headless Chrome at 1440 and 390 (grounds by the area they cover, inks and faces by the text they set, the largest type at each width, corners, lines, depth, spacing, transitions and reduced motion), hides consent banners without accepting them, and proposes the Sauce roles. `check` holds a style to the library's bar (both palettes, every role, the contrast pairs, no default faces, a finished kit), and `board` sets the reference beside the style drawn with its own tokens, Kept, Moved or Changed role by role. The worked example tastes the reduced Kiln Log dashboard into the firing-chart style.
- **sauce-reduce:** reduce a screen that already exists instead of starting over. `tells.js` measures the tells of a page nobody decided on (gradient text, hue gradients, washes, glows, shadows, glass, emoji as icons, badges, pills, filler, em dashes, shouting, greetings, decorative numbering, unchecked claims, placeholder data, tracked capitals, heavy headings, eyebrows, type and ink sprawl, default faces, proportional figures, mixed money formats, uneven siblings, hand-typed spacing, a pile of buttons, a "trusted by" strip, icon-card grids, rainbow series, loops, `transition: all`, hover lift), relative to the style: a Sauce style's tokens and `sauce-allow` declare what is meant. The inventory test checks the client's own things show on the first screen. `reduce.mjs` runs the check in headless Chrome and outlines each tell in red, keeps an editable copy of a live page (`save`), films the reduction on the page itself from any before and after (`film`: the tells marked and boiled off, then an ember line sweeping down the screen while every surviving word glides into its new place; wide, square and tall, with stills), and plates a run as a strip of every pass (`plate`). Four depths (thick, thin, already good, no base), a five-line note before any edit, and nine passes from words to motion. A vibecoded studio dashboard and its reduction as the example: 134 tells to none, with self-hosted type.
- **sauce-app:** the inside of the product. App shells, figures, tables, forms, states and charts with quiet chrome and the data leading, a chart chooser, a states checklist, and a dependency-free kit (`app.css`, `chart.js`: line, area and bar charts with a lead series, reference lines, a live point, keyboard readout and a data table for screen readers) that takes any style's tokens. Demo: the same console in any style with `?style=`.
- **sauce-dither-print:** pictures printed in two-colour 8 by 8 Bayer dither that come together with the scroll. A character's dots fly home along their own lines as its card rises into a stack, and turn over dot by dot to a second picture (a happy face, a solid ink) with a hop as it lands; words and figures print half inked and settle solid. `kit/dither-print.js` (no dependencies) with a library-free `scrollProgress`, `dither-print.css` (frame, crop marks, caption), a React wrapper, recipes for a card stack with ScrollTrigger, figures and a closing ticket, and a demo with characters drawn in code.
- **sauce-critique:** judging the finished page. `slop.mjs`, a zero-dependency source scan for house-rule breaks and the tells of an assembled page (dashes, eyebrows, numbering, hard shadows, gradient text, icon fonts, placeholder copy, unsized images, generic labels and more), with its own tests; sixteen juror passes with weighted scores, caps and a fix loop; a polish checklist with three steering moves: more heat, less heat and boil down.
- **sauce-reel:** a showcase film of the finished site, recorded from the real page. A headless rig slows the page's clocks and animations while it records so every frame lands at 60 fps, takes for the hero load, the signature interaction, a scroll, the theme change and the phone layout, and a Remotion template with a virtual camera, captions in the site's type, a phone frame and an end card.

### Rules, kits and the pack

- **No two alike:** `deal.mjs`, a seeded dealer that deals each build its style, ground, generated palette, hero form, navigation, tempo, voice and the style's kit parts, away from the last builds (kept per person and per project, with an off switch and a reset) and toward the person's likes and dislikes. It rolls the idea from three candidates, and flags a build that is a near repeat of a recent one.
- **Kits for every style:** each style names its suited heroes, three versions of each of its parts, its cliché and the signals that make it read as itself, so two builds in one style share a craft and not a page. Three new styles off the paper (floodlit, seamless, window-seat), generated palettes on paper, light, dark or a saturated colour, and nine hero forms, six of which need no generated art.
- **The tasteful default:** `tells.js` and `slop.mjs` catch the careful rut as well as the loud one: warm paper by habit, a fashionable serif, a grain overlay, a sprinkle of mono labels, bento tiles, bracketed labels and the copy that goes with them.
- **The finish gate:** a Stop hook in the Claude Code plugin runs the source scan and the near-repeat check before the agent may stop. A FAIL is never waived, a WARN needs a waiver with a reason, the checker itself is never waived, and after three rounds it stops and says what is still open. `SAUCE_GATE=off` switches it off.
- **The copy layer:** six voices dealt with the hand (plain, host, maker, local, spec, dry), apps only get the ones made for apps, and the motion tempos (brisk, measured, patient, mechanical, sprung) as a table of numbers.
- **A variety eval:** one brief five times, six briefs in a row and a blind line-up of first screens, with the numbers a change must keep.

- **Brand:** a real logo. The S is the sauce: an amber S with sauce running off its tail into one drip, beside the rest of the name in ink, drawn as vector from Bricolage Grotesque with a drop that gathers and falls in the README. The README opens on the wordmark in a field of ASCII dither on black. The mark is the amber S and its drip on black, plain so it reads at 16 pixels, and the social card is the README header carried to 1280 x 640, with icons to match (`docs/brand/`); `src/logo.py` rebuilds them all. The old raster wordmark and the README screenshot are gone.
- **sauce:** routes existing screens to `sauce-reduce` and apps to `sauce-app`; house rule 22 (no tells, and the subject shows) and the tells check in the verify step.
- **sauce:** house rules 20 (equal margins, every void closed) and 21 (browser surfaces are designed), and a limit on plain ground in rule 18. New `references/copy.md`: the two-line headline arithmetic, headline shapes to avoid, proof without invention, and the genre words to cut. `idea.md` gains candidate ideas, the competitor test and the live-thing test; `hero.md` gains the five-second check; the verify step runs the critique.
- **sauce-styles:** `references/type.md` (few sizes, display leading and tracking per size, the optical edge, measure, faces, and the details that make type look set), a proportions section, and base styles for the text selection, the caret and form accents.
- **sauce-sections:** `references/rhythm.md`: one frame with equal margins, anchor lines, voids that are placed or are holes, gaps of 120 to 240px on a desktop and about 112px on a phone, section variety, endings, and the phone as a second composition.
- **sauce-motion:** numbers for reveal timing, staggers, the first frame, pinned stages and text contrast, and the patterns Sauce does not use (preloaders, gates, custom cursors, wheel hijacking, scrambled text).
- **sauce-imagegen:** `references/sourcing.md`: real pictures from open collections, in the order that comes first, with licence rules (public domain, CC BY and CC BY-SA with credits, no NC or ND), the honest-use test, and how credits are kept.
- **sauce-responsive:** the heading-lines check enforces the rule it documents: two lines on a desktop, three at most on a phone.
- **Kits and examples:** every hard offset shadow is gone. The keyswitch keycap loses its solid lower side (the one visible change), and its current-link and tray markers, the gallery rail's end tick, the dial's current item, the map frame's bottom edge and the sheet's hairline are drawn with borders, backgrounds and text decoration that render the same. The saltbox showcase loses its hard offsets, and the almanac fleuron is drawn as inline SVG.
- **sauce:** house rules 17 to 19 (one job and one object per section, no blank screens, fast without changing the look), with their reasons and review tells, and a speed check in the verify step.
- **sauce-motion:** scroll scenes hand over to the next heading, transitions stay out of the text, autoplay waits for the reader; the performance rules name the traps (two animations of one property, SMIL, looping shadows) and point to `frames.mjs`.
- **sauce-scrollbar:** a set marker size instead of a long proportional thumb, and scroll cues for inner panels with thin or hidden bars.
- **sauce-responsive:** short phones (375x667) as a rule and `sweep.mjs --short`; `--help` no longer prints code.
- **sauce-nav-footer:** the phone menu fits a 375x667 screen with its last link and action in view.
- **sauce-scrollbar, sauce-nav-footer:** on mouse screens the header gives up the rail's column, so the scrollbar is never under the nav; phones start the rail below the header and its `--nav-extra`.
- **sauce:** house rule 15, no shadows behind boxes; the riso line scrollbar's hard offset is gone.
- Installers for Claude Code, Codex and Hermes, a Claude Code plugin marketplace, and a front page linking every preview.

### From the demo rounds

Three demo sites were built, judged by a designer and rebuilt, and every note became a rule, a kit change or a check.

- **sauce:** house rule 23: an interaction finishes what it says and stays in the section it was made in. A ticket you take tears off, a lid comes off, a print comes up from blank, and a pick recolours its own section, never the page. `slop.mjs` warns on `page-recolour`.
- **sauce-critique:** sixteen juror passes. New: what the shapes say (nothing in the art reads as something embarrassing) and every act completes (each button that names an act plays it to its end).
- **sauce:** sites of five to thirty pages. `references/pages.md` (the site map, page types, one first screen per page, the header at scale, one source for what repeats, moving between pages) and `scripts/pages.mjs`, which checks a whole folder as one site (titles, one h1, links and anchors land, the same header everywhere, the current page marked, no orphans, a grouped menu past eight links) and sweeps every page. `sauce-nav-footer` menus group their links under heads with `data-nav-groups`.
- **sauce-motion:** `assets/develop.js`, a WebGL darkroom print that comes up by its tones, shadows first and highlights last, under a safelight, with a ripple where it is pressed. `references/physics.md` gains the developing print and the tear-off, `hero.md` gains "a metaphor is played for real", and `slop.mjs` warns on `develop-fade` and lets a loop that pauses off screen and under reduced motion through.
- **sauce-stage:** a lit look (studio light, tone mapping and five finishes from metal to matte), a model that turns on its own after a pause, and spin in the hand with inertia.
- **sauce-scrollbar:** the rail takes the colours of the section under it (`tint`, on by default), can use the site's own small object as its thumb (`marker`) and roll it as it travels (`roll`). Rail marks are never slanted (check `rail-level`).
- **sauce-nav-footer:** the header's ink follows the section it is over by a vote across whole sections, and changes only once the bar is fully across an edge, so it never flickers over a pinned scene.
- **sauce-styles:** selection colours come from each section's own tokens, and tight display type gets a clear selection in the accent ink. `sweep.mjs` audits `selection-overlap` and `selection-ground`, `mark-covered` (the name is never covered) and `zoom-res` (a loupe reads its source at full resolution).
- **No two alike:** eighteen colour moods in `moods.json`, and two builds in a row never share a hue family. `recolor.py` gives light grounds a tint of their own colour where the style asks for one.
- **sauce-reduce:** the inventory test matches a client's things by stem and accent, so "single-origin tins" finds "tin".
- **sauce-brand:** the font check reads the fonts the page actually loaded by name, so a loaded face is never reported missing (check `no-fonts-check`).
- **sauce-reduce:** `slop.mjs` fails an import map address that is not a path or a web address, a glow drawn by a lamp in the art (`data-light-from`) is not called a colour wash, and archived copies like `site-r2` are skipped by `slop.mjs` and the finish gate.
- **sauce-nav-footer:** the header reads its ink from the section it sits over, so a light picture inside a dark section no longer turns the header dark.
- **sauce-scrollbar:** the rail repaints when a section's colours change in place, not only when the section under it changes, and rail thumbs have even corners (check `rail-level`).
- **sauce-responsive:** no page bounces past its first or last screen on any device, phones included (check `no-bounce-anywhere`).
- **sauce-styles:** `contrast.py` checks every block that sets its own `--bg`, so a section with weak ink on its own ground fails.
- **sauce-responsive:** `sweep.mjs` gives wide screens a mouse and narrow ones a finger, so hover and pointer rules apply as on a real device, and `--wait-for` holds the sweep until a page says it is ready.
- **sauce-styles:** `recolor.py` needs `--out` and never writes over a style's own files, and a style can name its own accent hues (`accentHues` in its kit.json), which every colour mood keeps.
- **sauce:** `deal.mjs` checks a hand against other projects only, so dealing again for the same project is never called a near repeat.

### Phone, tablet and desktop

The fourth round was a review on a phone. Every size is now designed on its own and checked on its own.

- **sauce-responsive:** a section, "Each size is its own design", with what navigation, the scrollbar, sticky parts, the hero title, decoration, scroll motion and measure do on a phone, a tablet and a desktop. Rules 22 to 28 and their checks: headings never split inside a word (`word-split`), drawings around a title lay out from the screen they are on with a ring of clearance (`mark-off-screen`), sticky bars follow a header that hides (`sticky-gap`), the phone gets a slim scroll line and never the system bar (`phone-scrollbar`), a drawn thumb sits on the centre of its line (`thumb-centre`), the phone bar holds the mark, the menu and one small action (`phone-bar`), nothing that moves on scroll widens the page (`scroll-wide`), and a scroll moment starts once its object is wholly in view and obeys its physics (`pour`).
- **sauce-scrollbar:** a phone form for every rail, a slim line with a small head that shows while scrolling, set with `--rail-phone-*` tokens, and one centre line for track, thumb and marker.
- **sauce-nav-footer:** a bottom dock for buy actions on phones, which steps aside over the hero, the footer and moments drawn near the bottom, and `--nav-now` with `data-stick` for sticky parts under a header that hides.
- **sauce-motion:** scroll moments run from their object's own box, containers obey their physics and layers, and motion stays inside its section.
- **Demos:** Nachtronde's phone hero fits its title with the lap marks inside the screen, and its sticky clock follows the header. Skarv has a slim phone scroll line. Andorinha's hanging price tag becomes a perforated stub docked at the bottom on phones, its bean thumb rides the centre of the line, and the tin refill pours from a scoop into the open tin only once the tin is in view, with the lid clear of the stream.
