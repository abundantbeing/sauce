<p align="center">
  <picture>
    <source media="(prefers-reduced-motion: reduce)" srcset="docs/brand/sauce-readme-ascii-still.svg">
    <img src="docs/brand/sauce-readme-ascii.svg" width="720" height="270" alt="Sauce. Design skills that pop, not slop.">
  </picture>
</p>
<p align="center">
  <b>Design skills that make your coding agent build websites and apps like a design studio.</b><br>
  One idea per site, a committed style, custom art, cinematic 3D, designed headers, footers and scrollbars,<br>
  motion that feels physical, apps whose data leads, and a check that finds every tell of AI-made design.
</p>

<p align="center">
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-MIT-1d1d1f?style=flat" alt="MIT license"></a>
  <a href="https://agentskills.io"><img src="https://img.shields.io/badge/Agent_Skills-compatible-1d1d1f?style=flat" alt="Agent Skills compatible"></a>
  <a href="#install"><img src="https://img.shields.io/badge/Claude_Code_%2F_Codex_%2F_Hermes-install-f2a541?style=flat" alt="Install for Claude Code, Codex or Hermes"></a>
  <a href="#skills"><img src="https://img.shields.io/badge/skills-18-1d1d1f?style=flat" alt="18 skills"></a>
  <a href="#styles"><img src="https://img.shields.io/badge/styles-15-1d1d1f?style=flat" alt="15 styles"></a>
  <a href="CHANGELOG.md"><img src="https://img.shields.io/badge/version-1.0.0-1d1d1f?style=flat" alt="Version 1.0.0"></a>
  <a href="#credits"><img src="https://img.shields.io/badge/by-Jon_Komet-f2a541?style=flat" alt="By Jon Komet"></a>
</p>

<p align="center"><sub><a href="#install">Install</a> · <a href="#sites-made-with-one-shot">Volume 1</a> · <a href="#dashboards-that-start-with-a-question">Volume 2</a> · <a href="#use-it">Use it</a> · <a href="#no-two-alike">No two alike</a> · <a href="#how-it-works">How it works</a> · <a href="#styles">Styles</a> · <a href="#scrollbars">Scrollbars</a> · <a href="#reduce">Reduce</a> · <a href="#apps-and-dashboards">Apps</a> · <a href="#skills">Skills</a> · <a href="#questions">Questions</a> · <a href="#contributing">Contributing</a> · <a href="#credits">Credits</a></sub></p>

---

Ask an AI agent for a website and you usually get the same page: a gradient blob behind the headline, three cards with icons, pill buttons, a "Trusted by" strip, and a grey scrollbar. Ask a careful one and you get the other same page: cream paper, a serif headline, a mono label in brackets, a grain overlay and a bento grid. Sauce gives your agent the way a studio works instead. It reads what is real about the client, finds the one idea only they could have, deals a style, a ground, a hero, a voice and a pace away from its last builds, makes the art, builds the header, footer and scrollbars properly, and checks the result on every screen before it is allowed to stop.

It works on what you already have too: point it at a vibecoded screen and it measures every tell, then reduces it to a designed one without losing a feature. And it carries the style inside the product, to apps and dashboards whose data leads.

Sauce is plain [Agent Skills](https://agentskills.io): folders of `SKILL.md` files, small dependency-free kits and scripts. It works in Claude Code, Codex, Hermes and any agent that reads skills.

## Install

**Any agent, with the skills CLI:**

```bash
npx skills add abundantbeing/sauce --skill '*' -g
```

Add `-a claude-code`, `-a codex` or `-a hermes-agent` to choose agents.

**Claude Code plugin** (this one also installs the finish gate):

```
/plugin marketplace add abundantbeing/sauce
/plugin install sauce@sauce
```

**Clone and link** (a `git pull` then updates every agent at once):

```bash
git clone https://github.com/abundantbeing/sauce.git
cd sauce
./install.sh            # macOS and Linux
./install.ps1           # Windows PowerShell
```

The installers link the skills into `~/.claude/skills`, `~/.codex/skills` and `~/.hermes/skills` (whichever exist, and following `CLAUDE_CONFIG_DIR`, `CODEX_HOME` and `HERMES_HOME` when they are set). `--targets agents` adds the shared `~/.agents/skills`, which Gemini CLI and others read. Options: `--targets` (`claude`, `codex`, `hermes`, `agents`), `--only` (a comma list of skills), `--dest` (any folder), `--list`, `--uninstall`, `--help`; on Windows the same names with one dash (`-Targets`, `-Help`). They never overwrite a folder that is already there. They say what they linked and where, make the folder of an agent you name with `--targets`, and end with an error when nothing was linked.

Start a new agent session afterwards so the skills load.

## Use it

Brief your agent the way you would brief a studio:

- "Use sauce to design a site for a neighbourhood bike repair shop."
- "Redesign example.com with sauce. Crawl it and find the idea."
- "Put our firm in the ledger style, in our colours: navy #1B2A4A and orange #E4572E."
- "Build the booking app for our ferry line with sauce, on a dark ground."
- "Add an exploded-view 3D hero of our espresso grinder."
- "Give this site a proper header, phone menu, footer and scrollbars."
- "Reduce this dashboard with sauce. It looks vibecoded."
- "Run the tells check on localhost:3000 and tell me how templated it is."
- "Review this dashboard without changing it. Give me a proof sheet for the next agent."
- "Plate the before and after so I can post it."

The `sauce` skill is the front door: it runs the whole job and calls the other skills when it needs them. Each skill also works on its own.

## No two alike

A pack with good taste still has a habit, and a habit is a template. So Sauce does not let the agent choose its favourite. Before any design work, a seeded dealer reads what is being made and for which trade, then deals the hand for this build, away from the last ones and toward what you like:

```text
$ node skills/sauce/scripts/deal.mjs --brief "a harbour ferry timetable"
  trade      travel          read from "ferry"; if that is wrong, deal again with --trade <id>
  visitor    Where does it go, when does it leave and what does it cost?
  style      civic           Public wayfinding.
  ground     light           (the style's own)
  colours    brick           brand colours first; without them: recolor.py civic --generate --mood brick
  hero       object          The style's object at hero size, carrying the real facts and the one action, live under the hand.
  plating    four-corners    Four short texts in the four corners and the subject alone in the middle with air all round it.
  on phones  The top two corners stay, the bottom two become one bar at the foot.
  then       the object lies down flat and the page goes on across it: its fields become the section's columns
  nav        menu-panel      A labelled menu button that opens a side panel.
  first bite scene           One moment told in a sentence, with an hour or a place in it.
  aftertaste seat            A seat kept: a date, a table, a bed or a place held, printed back with the hour and what to bring.
  tempo      brisk           voice  plain
  ideas      write one candidate from each lens, then "deal.mjs roll 3"
  not this   a stock photo of smiling people, a blue banner and icon cards for services
```

Ask for a dashboard and the same dealer deals a working day instead of a hero:

```text
$ node skills/sauce/scripts/deal.mjs --brief "a dashboard for a ferry harbour master"
  making     dashboard       read from "dashboard"; if that is wrong, deal again with --kind site
  person     write one line first: who opens this, at what hour, and what they decide with it
  station    rail            The docket rail: Where is every job?
  leads with Every job as a slip on one rail, placed by its stage and leaning by how long it has stood there.
  on phones  One stage at a time with the pile-up shown as a number on the next.
  first act  Move the slowest slip on, or say what it waits for.
  beside it  clock           What happens next, and what is running late?
```

- **It knows the trade.** Fifty-four trades, each with the question its visitors arrive with, what proves the answer, the styles that suit it and the ones that never do. An emergency plumber is not dealt a perfume counter.
- **A hand, not a theme.** Style, ground (paper, light, dark, a saturated colour, or a photograph), a generated palette, one of nine hero forms and one of thirteen ways to lay it out, the second screen, a navigation pattern, a motion tempo, a voice for the copy, and the style's own parts.
- **How it starts and how it ends.** Twelve ways to open the first line and thirteen things a visitor can leave with, so the pages do not all begin with a claim and close on a big button.
- **The middle is laid out too.** `deal.mjs courses` takes what proves each claim, in order (a picture, a comparison, a list, something to try, a place, a price), and gives each its own layout, never the same one twice.
- **Away from the last builds.** History lives in `~/.sauce/history.json` and the project's `.sauce/`. A build too close to a recent one is flagged. `--no-history` or `SAUCE_HISTORY=off` switches it off; `deal.mjs reset` forgets.
- **Toward your taste.** `deal.mjs like gallery` and `dislike candy` move the odds, never the rules.
- **The idea is rolled too.** Three candidate ideas from three lenses, and the dealer picks one, so the agent cannot keep the safe one.
- **Every style knows its cliché.** The hand names what the style looks like done lazily, and what must be kept for it to read as itself.

The brief still wins: when it plainly needs a part, `--set ground=dark` fixes it and the rest is dealt around it. Brand colours always come first.

## How it works

1. **Read what is real.** The brief, the brand, and for a redesign the whole existing site, never lorem ipsum.
2. **Deal the hand.** The trade is read first. Then style, ground, palette, hero and its layout, the second screen, navigation, first line, ending, tempo, voice and parts, away from the last builds. An app or a dashboard is dealt the question it opens with instead of a hero.
3. **Find the idea.** Name the rut, write three candidates from three lenses, roll for one, and tie it to a physical world with one signature interaction.
4. **Compose it, then plan it.** Nobody is asked to pick a direction: the design comes out of what you are building. Sauce sketches two or three compositions (generated, or coded when no image generator is set up), judges them against the brief and keeps the strongest, then writes its own plan: the frame and its unit, every asset, every string of copy, the load and scroll timed to the millisecond, and the checks this build will be held to. Ask to see options and it shows them.
5. **Make the assets.** The client's name drawn letter by letter when there is no logo, the art set with real transparency, from whichever image provider you have, honest public-domain pictures when you have none, and drawn stand-ins as the last resort, always named in the report.
6. **Build.** Tokens and base, the header, phone menu and footer, the scrollbars, real content in the dealt voice, the signature interaction, then the motion at the dealt tempo.
7. **Verify like a skeptic.** The tells check, a sweep at every width from 320 to 1440, screenshots read, reduced motion, keyboard, contrast and a clean console, then a source scan and a juror's critique with its caps.
8. **The finish gate.** In Claude Code the plugin's Stop hook runs the scan and reads Sauce's build plan before the agent may stop: no spec, no stop, and every acceptance check is ticked or waived. A FAIL is never waived; a WARN needs a waiver with a real reason; after three rounds it stops and says what is still open. `SAUCE_GATE=off` is your switch.

Twenty-four house rules hold on every page. A few of them: only one thing is huge; decoration does a job or goes; no decorative numbering or eyebrow labels; every image declares its size so nothing jumps; no category template, ever; and the tasteful default (cream paper, a fashionable serif, grain, bento tiles, bracketed mono labels) counts as a template too.

Already have a screen? `sauce-reduce` starts from what exists instead of a brief. Have a reference to match? `sauce-recipe` tastes it into a style. Building the product itself? `sauce-app` carries the style inside. Finished? `sauce-reel` films it.

## Sites Made With One Shot

**[Enter Volume 1](https://abundantbeing.github.io/sauce/)** · [Browse all ten source folders](showcase/volume-1/sites/)

Ten briefs, ten interactive websites made with Sauce. Fold a chair, separate an image into two ink plates, or send a miniature train around a tabletop. Open a site and try the part that makes it different.

<p align="center">
  <a href="https://abundantbeing.github.io/sauce/"><img src="showcase/volume-1/ink/share.webp" width="900" height="473" alt="Volume 1: a black-and-amber ASCII cover and previews of the one-shot sites"></a>
</p>

| Site | Try it |
| --- | --- |
| [Second Set](https://abundantbeing.github.io/sauce/showcase/volume-1/sites/second-set/) | Circle the ding on your board and leave with its repair slip. |
| [Signal FM](https://abundantbeing.github.io/sauce/showcase/volume-1/sites/signal-fm/) | Put the night in your own order and press its sleeve. |
| [Forma / Sella](https://abundantbeing.github.io/sauce/showcase/volume-1/sites/forma/) | Fold the chair. Save its spec. |
| [Pigment](https://abundantbeing.github.io/sauce/showcase/volume-1/sites/pigment/) | Turn an image into two printable ink plates. |
| [Tide](https://abundantbeing.github.io/sauce/showcase/volume-1/sites/tide/) | Shape the beam. Take its spec with you. |
| [Sinter](https://abundantbeing.github.io/sauce/showcase/volume-1/sites/sinter/) | Turn one tile into a wall. Save the layout as a sample board. |
| [Fieldcase](https://abundantbeing.github.io/sauce/showcase/volume-1/sites/fieldcase/) | Pack a gear case and save your measured foam layout. |
| [Margin Post](https://abundantbeing.github.io/sauce/showcase/volume-1/sites/margin-post/) | Pick a destination and print a foldable card. |
| [Threadform](https://abundantbeing.github.io/sauce/showcase/volume-1/sites/threadform/) | Weave a check of your own and keep it as a repeating tile. |
| [Switchyard](https://abundantbeing.github.io/sauce/showcase/volume-1/sites/switchyard/) | Run a train round the tabletop, then take the track plan home. |

## Dashboards that start with a question

**[Enter Volume 2](https://abundantbeing.github.io/sauce/showcase/volume-2/)** · [Browse the source folders](showcase/volume-2/sites/)

Nobody opens a dashboard to look at a dashboard. They open it to find something out, so `sauce-app` starts there: the dealer knows nineteen questions a working day begins with, and the question decides what the screen looks like. No row of number cards over two charts and a sidebar. Eight of them are here, all working, all invented.

<p align="center">
  <a href="https://abundantbeing.github.io/sauce/showcase/volume-2/"><img src="showcase/volume-2/share.jpg" width="1200" height="630" alt="Volume 2: bands of colour, each asking one question in its own lettering beside the dashboard that answers it"></a>
</p>

| Dashboard | It answers | Try it |
| --- | --- | --- |
| [Fable Street](https://abundantbeing.github.io/sauce/showcase/volume-2/sites/pass/) | What needs me now? | A block of flats with a light on for everyone who waits. Press 1, 2 or 3. |
| [Fifth Sack](https://abundantbeing.github.io/sauce/showcase/volume-2/sites/larder/) | What will run out first? | A stockroom counted in days. Drag the delivery line. |
| [M/S Sula](https://abundantbeing.github.io/sauce/showcase/volume-2/sites/deck/) | Where does it all stand? | A ferry from above. Move a lorry and she levels. |
| [Dog-Ear](https://abundantbeing.github.io/sauce/showcase/volume-2/sites/tasting/) | What changed, and why? | A week as one sentence. Leave a shop out and it is written again. |
| [Grotta Fonda](https://abundantbeing.github.io/sauce/showcase/volume-2/sites/probe/) | Is anything out of its range? | Five cheese caves. Only what leaves its band has colour. |
| [Petal Post](https://abundantbeing.github.io/sauce/showcase/volume-2/sites/round/) | Who will be late? | Flowers by bicycle, time against town, the better order one press away. |
| [Kelp Lane](https://abundantbeing.github.io/sauce/showcase/volume-2/sites/lineup/) | Who needs a hand? | A squad in its own pool, each against their own usual. |
| [Vimmel](https://abundantbeing.github.io/sauce/showcase/volume-2/sites/inspection/) | Would we pass today? | One word and a big wheel, a check in every cabin. |

## Demos

Three earlier studio studies built with Sauce, each from its own dealt hand. The clients are fictional.

<p align="center">
  <img src="docs/readme/demos.webp" width="2400" height="490" alt="The first screens of three Sauce demos: Nachtronde's night criterium with its lap clock, Skarv Arkitektur's darkroom print of a cabin, and Andorinha's spinnable printed coffee tin">
</p>

- **[Nachtronde](https://abundantbeing.github.io/sauce/showcase/nachtronde/)** ([source](showcase/nachtronde/)): six Friday-night bike races on closed Rotterdam streets, over six pages. A lap clock runs in the hero, the evening plays out on the course clock as you scroll, and the ticket tears off.
- **[Skarv Arkitektur](https://abundantbeing.github.io/sauce/showcase/skarv/)** ([source](showcase/skarv/)): timber houses on the Hardangerfjord. The hero develops a print in a darkroom tray, and the scrollbar is a strip of film.
- **[Andorinha](https://abundantbeing.github.io/sauce/showcase/andorinha/)** ([source](showcase/andorinha/)): a Lisbon coffee roaster. Each origin has its own printed steel tin to spin in 3D, and the scrollbar is a coffee bean.

## Styles

Fifteen complete styles, each a whole world rather than a colour scheme: its idea, palette, type, layout, components, motion language, signature interaction, header, phone menu, footer, scrollbar, art direction, and a kit of parts, heroes and a cliché to avoid.

<p align="center">
  <img src="docs/readme/styles.webp" width="1825" height="1290" alt="Fifteen Sauce styles, each shown with its name in its own type, its sample art, its palette and its scrollbar rail, on paper, light, dark, a saturated orange and a photographic ground">
</p>

| Style | The world | For |
|---|---|---|
| `riso-broadsheet` | A one-ink risograph broadsheet | publications, newsletters, research notes |
| `field-ready` | The job site marked out in locate colours | trades, utilities, civil, contractors |
| `almanac` | Today's page of an old almanac | spirituality, wellness, slow living |
| `darkroom` | Prints developing under the safelight | photographers, studios, portfolios |
| `datasheet` | The product's component datasheet | SaaS, developer tools, AI products |
| `menu-card` | Tonight's letterpress menu on cotton card | restaurants, cafes, bars, small hotels |
| `exploded-view` | A 3D machine you take apart by scrolling | hardware, devtools, engineering |
| `ledger` | The bound ledger and the adding-machine tape | finance, legal, professional services |
| `flyer-wall` | Photocopied flyers on the wall outside the venue | music, venues, nightlife |
| `gallery` | The drawing set and the material board | architecture, interiors, real estate |
| `field-guide` | The naturalist's pocket guide and the trail map | outdoor, travel, nature |
| `civic` | Public wayfinding: programmes as transit lines | nonprofits, education, public services |
| `floodlit` | The ground at night under the floodlights | sport, fitness, races, games |
| `seamless` | One product alone on a saturated paper sweep | packaged goods, beauty, fashion, shops |
| `window-seat` | The photograph is the ground, the trip a line of stops | hotels, rentals, trips, tour operators |

**Any style, any colours.** A palette is a starting point, never a lock. `recolor.py` puts a style in a brand's colours from three picks or one brand colour, or generates a palette from a mood and a ground when there is no brand, pushes every text pair until it passes contrast, and rewrites the art prompts so generated art comes out in the new inks:

```bash
python3 skills/sauce-styles/scripts/recolor.py ledger --brand "#1B2A4A"
python3 skills/sauce-styles/scripts/recolor.py darkroom --generate --mood ocean --ground colour
```

**One theme by default.** Most sites ship one, pinned so it holds whatever the visitor's system setting; a site ships both, with a theme control drawn from its world, only when it has a reason.

**Your own style.** Copy `skills/sauce-styles/styles/_template/` and follow the steps in [`sauce-styles`](skills/sauce-styles/SKILL.md). Have a reference (a client's site, a screenshot, a moodboard picture)? [`sauce-recipe`](skills/sauce-recipe/SKILL.md) tastes it in headless Chrome, proposes the roles from what it measured, checks the style you write from it, and sets the two side by side on a tasting board. The whole library at a glance, light and dark: [`docs/style-board.webp`](docs/style-board.webp).

## Scrollbars

The scrollbar is on screen the whole visit, so every Sauce site brands it, on every surface: the page, code blocks, tables, menus, dialogs and horizontal rows. Each style has its own page rail drawn from its world: a plug lowered on a cable, a drill head pulling conduit, the moon waxing as you read, a film strip, a ribbon bookmark, an adding-machine tape. Six more types sit beside the rails, from simple to illustrative:

<p align="center">
  <img src="docs/scrollbars.webp" width="1440" height="868" alt="The scrollbar types at real size: a reading line, a ribbon rail, chapter segments, an ink fill, a page map, a tram on its line, and a corner dial">
</p>

| Type | What it is |
|---|---|
| `rail` | The style's marker on a track, with a mark at each section and a tag naming the one you are in |
| `line` | A reading line under the header with section ticks; scrub it sideways |
| `segments` | One bar per section, each as tall as its section, each filling as you read it |
| `fill` | The edge fills with the accent as you read; the front drips when you scroll fast |
| `map` | A live miniature of the page drawn from its real layout; drag the frame, click to go |
| `dial` | A dial in the corner: turn it to scroll, tap it for the list of sections |
| `walker` | A traveller on a path: a tram on its transit line, footprints on switchbacks |

Native scrolling always stays in charge: wheel, keys, touch and find in page work as usual. The bars never run under the header, keep 44px grab areas, honour reduced motion, and give the system bar back in high-contrast mode.

## Reduce

To reduce a sauce is to boil it down until it tastes of what went in. `sauce-reduce` does that to a screen that already exists: it measures every tell of a page nobody decided on, the loud ones and the tasteful defaults, decides how much to change (and says so when the answer is nothing), writes a five-line note to agree before any edit, then works in nine passes, words first, until the tells are gone and the product's own things show.

<p align="center">
  <img src="docs/readme/reduce-plate.webp" width="1920" height="1080" alt="The still: the vibecoded dashboard with 134 tells beside its reduction with none, and a line naming what boiled off">
</p>

```bash
node skills/sauce-reduce/scripts/reduce.mjs check http://localhost:3000/ --as 0-before --inventory "kiln,cone 6,glaze"
node skills/sauce-reduce/scripts/reduce.mjs save https://example.com work/original.html    # only have a link
node skills/sauce-reduce/scripts/reduce.mjs film before.html after.html --name "Kiln Log"   # the reduction as a film and stills, to post
```

The check is relative to a style: a heavy display weight or tracked capitals pass when the style uses them on purpose, and a page can declare its own choices with `<meta name="sauce-allow">`. It outlines each tell in red on a copy of the screenshot. The film plays the reduction on the page itself, from any before and after: the tells marked, boiled off, and an ember line sweeping down the screen while every word that survives glides into its new place, in wide, square or tall. Every Sauce build runs the same check before it is called done (house rule 20).

## Apps and dashboards

A site is read once; an app is used for hours. `sauce-app` starts from the person who opens it: what do they need to find out first, at what hour, and what do they do about it? That question picks one of [nineteen openings](skills/sauce-app/references/openings.md), and the opening decides the screen, so a stockroom is counted in days, a ferry is seen from above, and a week can be one sentence. Then the chrome goes quiet and the data leads: one thing clearly the biggest, drawings chosen by the question they answer, figures that line up, every empty, loading and error state designed, and one signature mark from the product's world.

Its kit (`app.css`, `chart.js`, `forms.js` and `aside.js`, no dependencies) takes its colours and type from any Sauce style, so the product inside matches the site outside. See [eight drawings that each make a point](https://abundantbeing.github.io/sauce/skills/sauce-app/examples/forms.html), and [the eight dashboards of Volume 2](https://abundantbeing.github.io/sauce/showcase/volume-2/).

<p align="center">
  <img src="docs/readme/app-styles.webp" width="1452" height="912" alt="The same studio console in four Sauce worlds: the house ember on graphite, datasheet, ledger and field-guide at night">
</p>

## Skills

| Skill | What it does |
|---|---|
| [`sauce`](skills/sauce/SKILL.md) | The front door, on one page: the run from brief to verified page, the dealer, finding the idea, the copy voices, the house rules and the finish gate. Start here. |
| [`sauce-styles`](skills/sauce-styles/SKILL.md) | Fifteen styles by industry with tokens, prompt blocks, samples and a kit of parts each; `recolor.py` (brand colours or a generated palette on any ground), `contrast.py`, a shared `base.css`, a specimen page and a template for new styles. |
| [`sauce-recipe`](skills/sauce-recipe/SKILL.md) | A reference turned into a Sauce style, never a copy: `recipe.mjs` tastes a site, a saved page or a picture at desktop and phone (grounds by area, inks and faces by the text they set, corners, lines, spacing, motion), proposes the roles, checks the finished style against the library's bar and draws a tasting board of reference beside style. |
| [`sauce-imagegen`](skills/sauce-imagegen/SKILL.md) | Image generation through whichever provider you have set up: sketch comps Sauce judges before any code, and every asset a site needs (plates, spots, icons, textures, share cards, logos, turnarounds). With none, honest public-domain pictures, coded sketches and drawn stand-ins, named in the report. Post-processing for real transparency, sizes and a dimensions file. |
| [`sauce-brand`](skills/sauce-brand/SKILL.md) | The two smallest places a site is judged: a favicon and app-icon set drawn for 16 pixels from the site's own style, a manifest, and a 1200 x 630 social share card with real type, checked letter by letter. One command, head tags included. `marks.mjs` draws a mark of the client's own from its name and brief, and `icons.mjs` picks an open icon set that suits the site and writes only the icons it uses into one sprite. |
| [`sauce-lettering`](skills/sauce-lettering/SKILL.md) | The client's name drawn instead of typed. `letters.mjs` deals an alphabet from the client (proportions, waist, bowls, openings, the shape of the R, the g and the &), makes its strokes with a tool from the trade (twenty-one, from cut sheet and folded ribbon to neon, brick, stitch, enamel and lattice), gives it one drawn cut with a reason, and checks every letter against the rest at full size and at header size before it writes the name, a small version and a proof to read back. |
| [`sauce-stage`](skills/sauce-stage/SKILL.md) | A cinematic 3D hero in Three.js: a real object built from named parts, scroll-directed camera shots, an exploded view, drag to look from any angle, tap a part to fly in, drawn as a coloured technical illustration in the site's palette. |
| [`sauce-nav-footer`](skills/sauce-nav-footer/SKILL.md) | A designed header (a top bar, a centred mark, a menu with a side panel or a tab on the edge), phone menu and footer for every business, plus an accessible kit: focus trap, scroll states, current page, theme toggle, fitted type. |
| [`sauce-scrollbar`](skills/sauce-scrollbar/SKILL.md) | Branded scrollbars on every scroll surface: fifteen rail skins, six more page types, inner bars and horizontal tracks. |
| [`sauce-motion`](skills/sauce-motion/SKILL.md) | The motion language and a dependency-free kit: reveals, masked lines, scrubbed moments, springs and fixed-step physics, counters, page and theme transitions, a loader that only appears when loading is slow, and proper reduced motion. |
| [`sauce-reel`](skills/sauce-reel/SKILL.md) | A showcase film of the finished site, from the real page: a slow-motion headless recording so every frame of its motion is captured at 60 fps, the phone layout in a phone frame, a virtual camera in Remotion, captions in the site's own type, its own music and an end card with the URL. |
| [`sauce-responsive`](skills/sauce-responsive/SKILL.md) | Rules for every screen and an audit that measures them: a quick pass through 24 widths and larger browser text that tells each break as a range with a fix, and a full headless Chrome sweep with no dependencies across widths, themes, short and landscape phones, words over pictures and the shape of the first screen, with screenshots and a report. |
| [`sauce-sections`](skills/sauce-sections/SKILL.md) | Sections that are well defined instead of slapped together: one job each, one object to read, detail a tap away, pictures inside their containers, effects that stay out of the text, clean hand-overs from scroll scenes, tools on one screen that show they can be used, timetables read in ten seconds, and the short side of a long section kept in view. A dependency-free expand kit (rows and stacks that open in place) and tested patterns. |
| [`sauce-reduce`](skills/sauce-reduce/SKILL.md) | Reduce a screen that already exists instead of starting over: a style-aware tells check that outlines every tell, the inventory test (is anything only this product has on the first screen?), four depths from a full reduction to "already good, leave it", nine passes from words to motion, `save` for a live site you only have a link to, a portable proof sheet for review-only work, and a before-and-after plate as an image, a strip and a video. |
| [`sauce-app`](skills/sauce-app/SKILL.md) | The inside of the product: app shells, dashboards, tables, forms and charts with quiet chrome and data that leads, every state designed, keyboard first. Nineteen ways for a dashboard to open, each a question a working day starts with. A dependency-free kit of figures, tables, status marks, skeletons, SVG charts and eight drawings that make a point, all in any style's tokens, and product moments for the landing page: one real task played on a lit stage. |
| [`sauce-dither-print`](skills/sauce-dither-print/SKILL.md) | Pictures printed in two-colour Bayer dither that come together as you scroll: a character's dots fly home as its card rises into a stack, then turn over to a happy face with a hop as it lands; figures print half inked and settle solid; a ticket's stub says hi. A dependency-free kit with a React wrapper, recipes and a demo. |
| [`sauce-critique`](skills/sauce-critique/SKILL.md) | Judging the finished page: a zero-dependency source scan for house rules and generated-page tells (`slop.mjs`, with its own tests) that also holds the page to every ask in the brief, a juror's sixteen passes with weighted scores and caps, the fix loop, and a polish checklist with three steering moves: more heat, less heat and boil down. |
| [`sauce-speed`](skills/sauce-speed/SKILL.md) | Fast loads and smooth frames without changing the look: first screen first, nothing running where nobody can see it, loops on the compositor, 3D ready before it shows. `frames.mjs` measures load and every-frame costs in headless Chrome, names each animation that misses the compositor and why, and compares two builds run by run. |

## What it needs

| For | Needs |
|---|---|
| Image generation | Any one of: the Codex CLI with image generation on, or a key for OpenAI, Gemini, Replicate or fal (`python3 skills/sauce-imagegen/scripts/sauce_gen.py check` lists what it found). With none, the prompts are written to files for any tool, and Sauce says which pictures are stand-ins. Python 3.9+ with Pillow and NumPy for post-processing. On Windows the command is `python`, not `python3`. |
| The dealer, the finish gate, the source scan | Node 20+. Nothing to install from npm. |
| The responsive sweep, the speed measure, the tells check, 3D posters | Node 22+ and Chrome, Edge or Chromium. Nothing to install from npm. |
| The reduction film | ffmpeg (the stills and the strip need nothing more). |
| Recolour, contrast, style index | Python 3.9+ (Pillow for the index). |
| Showcase reel | Node 22+, Chrome for Testing and Remotion 4 (`npm i remotion @remotion/cli`); Python 3.9+ with Pillow and ffmpeg for the frames. |
| Everything else | A browser. |

## Previews

Every page below is linked from the [preview library](https://abundantbeing.github.io/sauce/#previews), served from this repository by GitHub Pages. To run them yourself, serve the repository root (`python3 -m http.server 8770`) and open `http://127.0.0.1:8770/`:

| Page | Shows |
|---|---|
| `/` | The front page, linking every preview |
| `/showcase/nachtronde/` | Nachtronde, a six-page site for a night bike race |
| `/showcase/skarv/` | Skarv Arkitektur, a timber architect's site with a darkroom hero |
| `/showcase/andorinha/` | Andorinha, a coffee roaster's site with a 3D tin |
| `/skills/sauce-styles/board.html` | All fifteen styles side by side, light and dark, each with its rail |
| `/skills/sauce-styles/specimen.html` | One style at a time, with live recolour into any brand's colours |
| `/skills/sauce-scrollbar/examples/gallery.html` | Every scrollbar type in the style that picks it; open one to scroll it for real |
| `/skills/sauce-stage/examples/keyswitch/index.html` | The 3D stage with a designed header, phone menu and footer |
| `/skills/sauce-motion/examples/lab.html` | Every motion recipe, with `?reduce=1` for the reduced version |
| `/skills/sauce-reduce/examples/before.html` and `after.html` | A vibecoded studio dashboard and its reduction, from 134 tells to none |
| `/skills/sauce-recipe/examples/kiln-log/board.html` | A tasting board: the reduced studio dashboard beside the style written from its recipe, role by role |
| `/skills/sauce-lettering/examples/names.html` | A street of twenty-one signs, each name drawn with a tool from its trade; press one to see the strokes under it |
| `/showcase/volume-2/` | Volume 2: eight dashboards, each opening with a question |
| `/skills/sauce-app/examples/forms.html` | Eight drawings that each make a point, for a shoe repair shop; add `?style=ledger` or any style |
| `/skills/sauce-app/examples/moments.html` | A landing page for a phone-answering product, its features played as product moments on lit stages |
| `/skills/sauce-app/examples/console.html` | An app screen built with the kit; add `?style=datasheet` (any style id) and `&theme=dark` |
| `/skills/sauce-sections/examples/stack.html` | A section with one job: layers and rows that open in place, in any style, with `?nojs` for the page without its script |
| `/skills/sauce-dither-print/examples/stack.html` | Rule cards that stack, each with a friend printed in dither that forms as its card rises and smiles as it lands, then figures that print in |

## Questions

**Will my site look like every other Sauce site?** No. The dealer hands each build its own style, ground, hero, navigation, pace and voice, away from the last builds, and flags a near repeat. The idea comes from your subject, the colours from your brand, and the art is made for you. Two bakeries in the menu-card style should share a craft, not a page.

**Can it fix a site I already have?** Yes. `sauce-reduce` keeps your content, sections and brand, and changes only what reads as unmade. Point it at your code, a link or a screenshot. If your screen is already good, it says so.

**Does it do apps and dashboards?** Yes, `sauce-app`: the same styles, carried inside the product, with the chrome quiet and the data leading. Ask for a dashboard and the dealer deals the question it opens with, not a row of number cards.

**How much does my agent have to read?** Little at a time. The eighteen descriptions it always sees come to under 6 KB, every skill's page is under 7 KB, and the details sit in reference files it opens only when the job needs them. A check in this repository keeps it that way.

**Do I need an image generator?** No. Sauce uses whichever provider you have. Without one, it deals heroes that need no art, codes its sketches, finds honest public-domain pictures or draws the subject, and tells you which pictures are stand-ins. Real photography is always welcome.

**Can I switch the memory or the gate off?** Yes. `SAUCE_HISTORY=off` stops the dealer remembering builds, `deal.mjs reset` forgets them, and `SAUCE_GATE=off` lets the agent stop without the finish gate.

**Does every site get a dark mode?** No. One theme by default; two when the site has a reason, such as long reading or documentation, an app used for hours, or an audience at night.

**Which agents?** Claude Code, Codex and Hermes are supported by the installers. Any agent that reads `SKILL.md` skills can use it.

**Does it pull in a framework?** No. The kits are plain CSS and JavaScript modules with no dependencies; the 3D stage loads Three.js from a CDN.

## Contributing

Sauce gets better every time it builds a real site. Issues and pull requests are welcome, especially:

- **Reports from real builds:** where the agent got stuck, guessed, or broke a rule, with the skill and the step.
- **New styles:** start from the template, pass `contrast.py` with zero failures and the sweep with zero FAIL at 1440 and 390, and include a sample made with the pack.
- **New scrollbar skins and types, motion recipes, fixes.**

All work must be original: no code, copy or art taken from other packs, templates or sites. See [CONTRIBUTING.md](CONTRIBUTING.md).

## Credits

Sauce is designed and maintained by **Jon Komet** ([@abundantbeing](https://github.com/abundantbeing)) of [Komet Studios](https://kometstudios.com). If it helps you ship something you are proud of, a star, a link back or a "Made with Sauce" is always appreciated.

## License

[MIT](LICENSE) © Jon Komet
