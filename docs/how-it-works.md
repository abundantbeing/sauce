# How Sauce works

What the agent does between your brief and a finished page, and why two builds never come out the same.

Ask an AI agent for a website and you usually get a gradient blob behind the headline, three cards with icons, pill buttons, a "Trusted by" strip and a grey scrollbar. Ask a careful one and you get the other same page: cream paper, a serif headline, a mono label in brackets, a grain overlay and a bento grid. Sauce works the way a studio does instead.

## From brief to page

1. **Read what is real.** The brief, the brand, and for a redesign the whole existing site, never lorem ipsum.
2. **Deal the hand.** The trade is read first. Then style, ground, palette, hero and its layout, the second screen, navigation, first line, ending, tempo, voice and parts, away from the last builds. An app or a dashboard is dealt the question it opens with instead of a hero.
3. **Find the idea.** Name the rut, write three candidates from three lenses, roll for one, and tie it to a physical world with one signature interaction.
4. **Compose it, then plan it.** Nobody is asked to pick a direction: the design comes out of what you are building. Sauce sketches two or three compositions (generated, or coded when no image generator is set up), judges them against the brief and keeps the strongest, then writes its own plan: the frame and its unit, every asset, every string of copy, the load and scroll timed to the millisecond, and the checks this build will be held to. Ask to see options and it shows them.
5. **Make the assets.** The client's name drawn letter by letter when there is no logo, the art set with real transparency, from whichever image provider you have, honest public-domain pictures when you have none, and drawn stand-ins as the last resort, always named in the report.
6. **Build.** Tokens and base, the header, phone menu and footer, the scrollbars, real content in the dealt voice, the signature interaction, then the motion at the dealt tempo.
7. **Verify like a skeptic.** The tells check, a sweep at every width from 320 to 1440, screenshots read, reduced motion, keyboard, contrast and a clean console, then a source scan and a juror's critique with its caps.
8. **The finish gate.** In Claude Code the plugin's Stop hook runs the scan and reads Sauce's build plan before the agent may stop: no spec, no stop, and every acceptance check is ticked or waived. A FAIL is never waived; a WARN needs a waiver with a real reason; after three rounds it stops and says what is still open. `SAUCE_GATE=off` is your switch.

Already have a screen? `sauce-reduce` starts from what exists instead of a brief. Have a reference to match? `sauce-recipe` tastes it into a style. Building the product itself? `sauce-app` carries the style inside. Finished? `sauce-reel` films it.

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

## House rules

Twenty-four house rules hold on every page. A few of them: only one thing is huge; decoration does a job or goes; no decorative numbering or eyebrow labels; every image declares its size so nothing jumps; no category template, ever; and the tasteful default (cream paper, a fashionable serif, grain, bento tiles, bracketed mono labels) counts as a template too. All of them are in [`sauce`](../skills/sauce/SKILL.md).
