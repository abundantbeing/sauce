# Lettering: the deeper notes

## How a name is made

1. **The hand.** The seed deals the traits of one alphabet. The letters are held as strokes with a direction, a joint and an end, so the same A can be a peak, a flat-topped frame or an arch before any tool touches it.
2. **The setting.** Letters are spaced by the white between them, measured row by row, so an L before a T closes up and two upright stems stay apart. There is no kerning table to maintain.
3. **The tool.** Each tool walks the strokes and builds them its own way: where a curve becomes facets, what happens at a corner, how one stroke meets another, how an end stops.
4. **The check.** Every letter is drawn, filled and compared with the rest of its alphabet by where its strokes run, not by how much ink it holds, so a fat letter with thin arms is still judged on its arms.

## The hand

Pin a trait with `--set`, a letter shape with `--form`. Leave the rest to the seed.

| Trait | What it changes | Range that holds |
|---|---|---|
| `width` | narrow to wide | 0.78 to 1.3 |
| `even` | 0 is the old proportion (a narrow E beside a wide O), 1 sets every letter to a like width | 0 to 1 |
| `waist` | where the bars of A, E, H and R sit | 0.41 to 0.61 |
| `round` | 0.2 is a rounded box, 1 a full oval | 0.2 to 1 |
| `open` | how far C, S, a, c and e open | 0 to 1 |
| `branch` | how low an arch leaves its stem in n, h and r | 0 to 1 |
| `x` | height of the small letters | 0.62 to 0.81 |
| `weight` | stroke width as a part of the capital height | the tool sets it |
| `contrast` | thick to thin | the tool sets it |
| `slant` | degrees | 0 to 14 |

| Letter | Shapes |
|---|---|
| A | point, flat, arch |
| E | square, round |
| G | bar, spur, hook |
| I | plain, slab |
| J | plain, cap |
| K | branch, crotch, high, kick |
| M (and W, w) | deep, short, splay, arch |
| P | shut, open |
| Q | cross, under, kick, flat |
| R | leg, stem, swing |
| Y | fork, cup |
| a | double, single |
| e | flat, tilt |
| g | single, flat, double |
| l | plain, tail |
| t | hook, plain |
| y | fork, cup |
| & (`and`) | loop, et |
| the open ends of C, S, a, c, e, s (`mouth`) | mouth (square to the stroke), level, plumb |

## The tools

| Tool | Reach for it when the client | Best at | Suits |
|---|---|---|---|
| `carve` | cuts, engraves, builds to last, or sells something slow | 100px up | capitals, two or three words |
| `stencil` | ships, roasts, brews, stores | any size | capitals and title case |
| `cut` | works in paper, sheet, leather, or for children | any size | everything |
| `brush` | sells by the counter: food, signs, haircuts | any size | title case, short names |
| `ribbon` | wraps, dresses, delivers | 60px up | capitals, short names |
| `wire` | bends, weaves, repairs small things | 80px up | everything |
| `rope` | is near water, climbs, rides | 100px up | title case |
| `neon` | is open late | 80px up, dark ground | title case, short names |
| `pipe` | plumbs, heats, brews | 110px up | capitals, up to eight letters |
| `groove` | plays, runs, ploughs, skates | 70px up | everything |
| `circuit` | wires, measures, charges | 80px up | capitals |
| `stitch` | sews, or puts its name on a cap | 120px up | title case |
| `brick` | builds | 130px up | capitals, up to nine letters |
| `tile` | lays tile, or has a pool | 120px up | capitals |
| `punch` | sells tickets, lights a sign, handles data | 80px up | everything |
| `icing` | bakes or serves something sweet | 100px up | title case |
| `plank` | works in timber | 100px up | capitals |
| `truss` | lifts, spans, welds | 130px up | capitals, up to eight letters |
| `inlay` | sets colour in metal: watches, badges, glass, grand hotels | 80px up | capitals, needs three colours |
| `engrave` | deals in money, records or the sea | 110px up | capitals |
| `tape` | packs, moves, prints its own posters | 70px up | everything |

Colours: `inlay` wants `--accent`, `--third` and `--fourth` as the enamels and `--ink` as the metal. `tile` uses `--accent` for the grout and `--third` for the odd tile. `carve` takes `--accent` as the lit wall, a step lighter than `--ink`. `ribbon` takes it as the back of the strip. `neon` needs a dark `--ground`; it draws the hot core and the unlit glass itself, and never a glow.

## The cuts

| Cut | Where | Earns its place when |
|---|---|---|
| `wave` | a crossbar | water, sound, air |
| `no-bar` | a capital A | a peak, a tent, a roof |
| `high-bar`, `low-bar` | A, E, F, H | the business is about height, depth or weight |
| `low`, `high` | any one letter | something is dropped, lifted, launched, out of line |
| `join` | a letter and the next | two people, two trades, a weld |
| `sweep` | the leg of R, K, k, the tail of Q | a road, a route, a signature, a long lead |
| `rays`, `hands`, `spokes` | O, Q, o, 0 | sun and light, time, wheels |
| `handle` | U, u | a cup |
| `candle` | I, i, l | candles, a chapel, a birthday |
| an object (`droplet`, `flame`, `leaf`, `sun`, `moon`, `bolt`, `fish`, `bird`, `key`, `flower`, `loaf`, `sail`, `ball`) | the dot of an i or j, a full stop, a crossbar, a counter | the object is what they sell or make |

Name a second or third copy of a letter by number: `"o2:hands"` is the second o. The dot of an i is the safest place for an object: the letter keeps its shape. A counter is next. A crossbar costs the most reading, so proof it twice.

## When a name will not sit

- **It reads as a row of posts** (Hill, Illum, Minimi). Choose a tool with a strong corner (`cut`, `ribbon`, `plank`), title case, and `--form "l=tail"`.
- **It is long.** Stack it, or pin `--set "width=0.8"`. Past twelve letters leave out `brick`, `pipe`, `truss` and `stitch`.
- **It is three letters.** Go wide and heavy: `--set "width=1.25"`, and let the cut carry more.
- **One letter shouts.** Swap its shape with `--form` before you change the seed.
- **It closes up in the header.** You are using the large file. The small one drops the detail and gives the letters more room.
- **It looks right and reads wrong.** Trust the reading. Somebody will say the name on the phone.

## Moving it

The file is plain paths in drawing order. A line tool (`wire`, `neon`, `groove`, `circuit`, `rope`) can be drawn on with a dash offset; `brick`, `tile`, `plank` and `tape` can arrive piece by piece behind a mask that follows the courses. Play it once on load, end on the exact file, and show that file at once under reduced motion.
