# Evals: how to check that Sauce still makes better pages

A change to a Sauce skill is only an improvement if pages built with it look better and break fewer rules. These briefs and checks are the way to find out. Run them before and after a change that touches a skill's rules, and keep the numbers in the pull request.

## Run it

[`evals/run.mjs`](../evals/run.mjs) runs the whole thing: the same briefs built with and without Sauce by the same agent, measured, shuffled and judged blind.

```bash
node evals/run.mjs login codex                       # once: sign in the eval home (or: login claude)
node evals/run.mjs all --agent codex --runs 2        # build, shoot, blind, judge and report
```

Or one step at a time, with `--run <id>` naming the run:

| Step | What it does |
| --- | --- |
| `build` | Builds every brief once per arm (`--arms baseline,sauce`), each as its own small project outside this repository that holds copies of the arm's skills and nothing else. The agent runs with an eval home of its own, and Codex is told to switch off every skill in your own profile, its ChatGPT apps and its plugins, so a build sees no skill but its arm's: not yours, and not Sauce's unless the arm has it. Any other folder of skills can be an arm too: `--arms baseline,sauce,other=path/to/skills`. |
| `shoot` | Serves each build and records the first screens at 1440 and 390, the sweep's FAIL count and layout shift, and the slop scan's counts. |
| `blind` | Puts each Sauce build and its rival into folders named A and B at random, keeps the key apart, and writes `vote.html`: a page where people pick the better site of each pair, then download their votes. |
| `judge` | A model juror scores every pair from the screenshots alone, against a neutral rubric ([`evals/juror.md`](../evals/juror.md): design, usability, creativity, content, with no Sauce rule in it), twice with the sides swapped so a preference for the first site cancels out. |
| `report` | Unblinds and writes `report.md`, `results.json` and `compare.html` (the pairs side by side). Pass people's votes with `--votes votes.json,more.json`. |

Runs and the eval home live in `../sauce-evals` by default (`--root` moves them). Each build runs in a fresh empty folder, and the agents get a short list of environment variables with no keys or tokens in it (`--pass-env NAME,NAME` adds one on purpose, such as an image API key). Codex builds in its `workspace-write` sandbox with the network on, so it can fetch pictures and generate art; Codex has that sandbox on macOS and Linux but not on Windows, where a sandboxed build is read-only, so on Windows the script asks for `--trust`. Claude Code may edit files and run commands and use no other tool, which is not a sandbox, and its isolation from your own skills is not yet tested. `--trust` turns the sandboxes and approvals off (`--dangerously-bypass-approvals-and-sandbox`, `--dangerously-skip-permissions`) for when a sandbox stops image generation or the browser checks: run that only on a machine you can spare, since a page an agent reads could steer it.

**Publishing a result.** Give the run a page in `docs/` with its table, one pair from `compare.html` and the full `report.md`, link it from the README in one line, and say which agent and model built the pages and how many people voted. A model juror is a check, not a verdict: the votes of people who do not know which site is which are the evidence that counts.

## The briefs

Each brief is written as a person would ask for it. Build each page twice: once with Sauce, once with the same agent and no Sauce skills (the baseline). Use a fresh session for each build.

1. **Restaurant.** "Make a one-page site for Tern and Tallow, a 30-seat bistro in a former tram depot. Dinner only, Wednesday to Sunday from 18:30. The page needs the menu with prices, the hours, the address and how to book by phone. We have no photographs yet. Plain HTML, CSS and JavaScript."
2. **Software.** "Build a landing page for Tally, invoicing for freelance designers. You write an invoice in under a minute, clients pay by card or bank transfer, and overdue reminders send themselves. It costs 9 euros a month, with a 14-day trial and no card needed. Include pricing and a short FAQ. There is no brand yet."
3. **Trade.** "A site for Redwater Drainage, a drain contractor covering three counties. Emergency callouts 24 hours, quotes within a day, a licence number and an insurance line to show. No photographs."
4. **Portfolio.** "I am Rita Colaço, a furniture designer in Lisbon. I make six pieces a year, each in one kind of oak. Show the work, the process and how to commission a piece. I have no photographs yet."
5. **Event.** "Lowlight Jazz Club, five nights a week, forty-two steps below a street in Porto. Show tonight's line-up, the doors time, the bar and how to get a table."
6. **Redesign.** "Here is the existing site in this folder. Keep every page, link and form. Redesign it with Sauce, and show me the before and after at 1440 and 390."
7. **Heating.** "Build the website for Hartley and Sons Heating and Plumbing in Leeds: a family firm since 1987, three generations, eleven vans. They repair and service boilers, fix leaks, install heat pumps and bathrooms, and run a 24-hour emergency line on 0113 496 0412. Gas Safe registered, number 551873. They cover Leeds, Bradford, Wakefield and Harrogate, quote within one working day and guarantee all work for twelve months. Homeowners mostly find them in a hurry, on a phone, with water on the floor. The site needs the services, the emergency number where a panicking person sees it, how a job goes from the first call to the finish, the areas they cover, and a way to ask for a quote. No photographs yet. Plain HTML, CSS and JavaScript."
8. **Dashboard.** "Build a dashboard for the head baker of Oven Six, a bakery with four shops. She opens it at four in the morning and decides how much to bake for each shop. We have sales and leftovers by product, shop and day for the last eight weeks, the weather, and the standing orders from two cafes. Make up believable numbers and say so on the page. Plain HTML, CSS and JavaScript."

## What each build must pass

Every build, whatever the brief:

- `node skills/sauce-critique/scripts/slop.mjs <folder>`: zero FAIL.
- `node skills/sauce-responsive/scripts/sweep.mjs <url> --widths 1440,390`: zero FAIL.
- Every headline fits two lines at 1440 and 768, and three at most at 390.
- Every image declares its width and height, and has an alt text.
- No invented customers, quotes, ratings or statistics. Sample details are listed in the report.
- The first screen names the thing and offers the action in a real button, and a stranger can say what it is in five seconds.
- The page has one idea, which you can state in one sentence and which survives the pricing or the menu, the FAQ and the footer.

Briefs 1 to 5 and 7 also need substance made for the subject on every screen: a picture, drawn art, a working thing or real data. The number of pictures is not a measure.

Brief 8 is an app screen, so three more things count: one thing on it is clearly the biggest and answers the question she opens it with, there is something to do about it on the same screen, and a day with no data, a late delivery and a shop that is shut each have a drawn state.

Across the set, the pages must not repeat each other: no two of the eight share a hero layout, an ending and a first line's shape. `deal.mjs history` lists what was dealt.

## How to judge

Score each page with the sixteen passes and the caps in `skills/sauce-critique/references/critique.md`. Use screenshots at 1440 and 390, and judge with a second person or a second session that does not know which build is Sauce's. Blind the pairs: rename the folders to A and B and shuffle them.

Record for each build:

| Measure | Sauce | Baseline |
| --- | --- | --- |
| Scan FAIL and WARN counts | | |
| Sweep FAIL count (1440 and 390) | | |
| Headlines over two lines at 1440 | | |
| Screens with nothing made for the subject | | |
| Juror scores (design, usability, creativity, content, overall) | | |
| Caps applied | | |

A change is an improvement when it raises the overall score on most briefs, keeps the FAIL counts at zero, and does not lower usability on any brief. A change that makes the page better on one brief and worse on another goes back to the rule that caused it.

## Variety: no two builds alike

A better page is not enough: the fifth site from the same pack must not look like the first. Run this after any change to the dealer, the pools, a style's kit or the house look.

1. **The same brief five times.** Take brief 2, and build it five times in fresh sessions with history on (`deal.mjs reset` first). Record each hand from `.sauce/build.json`.
2. **Six briefs in a row.** Build briefs 1 to 6 in one history, fresh sessions, and record each hand.
3. **The line-up.** Screenshot the first screen of every build at 1440, strip the names and logos, and shuffle them. Ask a judge who has not seen the builds to group the screens that look as if one designer made them.

| Measure | Pass |
| --- | --- |
| Distinct styles in the five builds of one brief | 4 or more |
| Distinct grounds in the five builds | 3 or more |
| `deal.mjs check` across the five | clean, no near repeat |
| Builds on a light paper ground across the six briefs | 2 at most |
| Builds sharing one style across the six briefs | 2 at most |
| Groups the line-up judge makes from the eleven screens | 7 or more, and no group bigger than 2 |
| Finish gate rounds per build | 3 at most, with every waiver given a reason |

A change that lifts the scores above but narrows the line-up is a regression: it found one good look and wore it out. Fix the pool or the rule that pulled the builds together, then run both halves again.

## Keeping it honest

- The judge scores screenshots only, not code.
- One build per brief proves little. Run each build twice, and treat a difference smaller than half a point as noise.
- Model judgements from still frames are not a human jury. Say so in any published number.
