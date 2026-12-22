# The run, with its details

The card in `SKILL.md` is enough for most builds. Open the step you are on when it raises a question.

## 1. Read what is real

Real content only, never lorem. For a redesign, every template and every page (`idea.md`, "Crawl"). Deliver each ask the way a visitor would want it: "hear a call" gets the call staged on the product's own call screen, "see it work" gets the product moving, "try" gets something to do. In `.sauce/build.json` an ask is a line (`"hear a call"`) or `{ "ask", "id", "met": false, "why" }` for one the build cannot meet. The source scan fails an ask with no place on the page, and one answered only in words.

## 3. Deal the hand

- **What is dealt.** The trade it read and what that trade's visitor wants first; a style, a ground and a mood; for a site a hero, its layout (the plating), the second screen, the first line's shape (the first bite) and what the visitor leaves with (the aftertaste); for an app or a dashboard an opening (`sauce-app/references/openings.md`); a header, a tempo, a voice, the style's kit parts, three ways to an idea.
- **What it remembers.** The last builds, in `~/.sauce/history.json` and `./.sauce/history.json`, and the person's taste. `--no-history` or `SAUCE_HISTORY=off` switches that off, `deal.mjs reset` forgets it, `deal.mjs check` says whether this build repeats a recent one.
- **What it is for.** A starting point that is not the last site's. When the brief plainly needs another part, fix it with `--set` and the rest is dealt round it. No part of a library style locks a site: not its colours, its fonts, its scrollbar or its page plan.
- **When it reads the wrong trade,** `deal.mjs trades` lists the ones it knows. For a trade it has never met, take the nearest and overrule what does not fit.

## 4. Find the idea

An idea that makes the page read as another category fails, however beautiful: a software product dressed as an engineering drawing reads as an engineering firm. For a place or a trade, its physical world; for software, the product at work.

## 5. Set the style

- Put it in the brand's colours (`sauce-styles/scripts/recolor.py`), or the dealt mood when the brand has none. The palette has to suit the client: when a mood fights the trade, `deal.mjs --set mood=<one that fits>` changes that one part, keeps the rest of the hand, and is worth a line on why.
- Borrow a move from a second style when the idea wants it, as long as one idea still leads.
- One theme, unless rule 11 gives a reason for two.

## 6. Compose

Nobody is asked to pick a direction. Sketch two or three first screens (with `sauce-imagegen` as desktop and phone comps, or in code), judge them against `quality.md`, keep the strongest. Only when the person asks for options are the sketches shown. The plan in `.sauce/spec.md` is Sauce's own, never a step to approve.

## 8. Build

Read the style's `STYLE.md` sections for the part you are building. Each section gets its job in a line before its markup. Copy the kits, then change what this site needs changed: a kit is structure and behaviour, not a look.

## 9. Verify

| Check | Holds |
|---|---|
| `sauce-critique/scripts/slop.mjs <dir>` | the source: tells, invented facts, missing asks |
| `sauce-reduce/scripts/reduce.mjs check <url> --inventory` | the rendered page: tells by measurement, the subject on the first screen |
| `sauce-responsive/scripts/sweep.mjs <url> --all` | every width from 320 to 1920 and between, larger text, a phone on its side, first screens against the last builds |
| `sauce/scripts/pages.mjs` | every page of a larger site |
| `sauce-styles/scripts/contrast.py` | the palette, every pair |
| `sauce-speed/scripts/frames.mjs <url> --phone` | what drops frames, by name |

The finish gate (`scripts/finish-gate.mjs`, a Stop hook in the plugin) runs the source scan, `deal.mjs check` and the spec's checks on any project with a `.sauce/build.json`. The build cannot stop with no spec, an open FAIL, or a WARN that is neither fixed nor waived in `.sauce/waivers.json` (`[{ "id", "file", "reason" }]`, the reason a sentence the client would accept). After three rounds it lets go, and the hand-over says what is open. `SAUCE_GATE=off` is the person's switch, never the agent's.

Without the plugin, run it by hand before you hand over: `node scripts/finish-gate.mjs --check <project folder>` prints what is open and ends with an error while anything is. A waiver for an acceptance check names it (`"id": "spec-open", "check": "<its first words>"`).

**No browser on this machine?** The source scan, the gate, `pages.mjs` and `contrast.py` still run. Mark the checks only a browser can settle `[?]`, read your own markup at 390 and 1440 for what could break, and say in the first lines of the hand-over that nobody has seen the page yet.

## 10. Hand over

A local address from a launch config, the idea in plain words, one line for each signature feature, each ask ticked with its place (or why it could not be met), the art and what stands in for real photographs, what was checked and what was not, the live bugs you found, and what comes next. When they are about to record or present, do not change the site under them.
