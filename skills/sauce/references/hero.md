# The hero

The first screen is judged in a second. A hero is composed, not assembled: one leading thing, one name, one object to act on, all from the same world, with nothing left over. A collage of props, a stock serif and a plain bar on top is the template look, however creative the props are.

## The pool

A hero takes one of these forms. `scripts/deal.mjs` deals one that suits the style, the kind of build and whether image generation is connected, and steers away from the forms of the last builds. Any form can be overruled when the subject plainly asks for another.

| Form | What leads | Needs |
|---|---|---|
| `picture` | One picture made for this screen, the name huge in its calm part | a photograph or generated art (sections 1 and 1b) |
| `type` | The name or the offer, set so large it is the composition, one real fact beside it in the data face | nothing but the style's display face and a fact worth setting |
| `object` | The style's object at hero size (the ticket, the menu card, the pack, the title block) with the real facts and the one action | the object drawn in the style, live under the hand (section 4) |
| `live` | A board with the figure that changes: open now, the next departure, the score, today's price | a real figure and its source; never a made-up number |
| `plan` | A drawing of the place or the system in lines (a plan, a map, a section, a route) that the visitor enters by tapping a part | the real layout of the place or the system |
| `stage` | One 3D object the visitor turns, framed like a cover | a model (`sauce-stage`) |
| `view` | One real photograph of the place, full bleed, the name in its calm part, coloured by what is under it | real or public-domain photographs of the actual place |
| `product` | The product alone on its ground with its own shadow, the name huge above or beside it and never covered | a cut-out packshot with its shadow kept |
| `demo` | The product working: the actual app, a recording of it, or for a product not built yet, a product moment: one real task from start to finish with real content, in the site's style, playing through as the page loads | the product itself, or a moment built with `sauce-app`'s kit from this product's real task; never a generic dashboard of grey boxes and placeholder bars |

The name is never covered. A product, a 3D object or a picture may touch the bottom edge of the hero's name, but never stands in front of its letters at any width: at 1280 and 1440, where a wide name and a tall object meet, move the object beside the name, set the name above it, or size the name to the column the object leaves. The audit fails `mark-covered`.

The hero fills the first screen. On a desktop it is at least the screen's height less the header (`min-height: max(620px, 100svh - <header>)`), so the next section never shows on landing; on a phone the whole hero fits the screen it lands on, name, action and object together. Fill the height by composition, never by stretching: the object keeps its own shape (a fitted rectangle, `aspect-ratio` and a `max-height`), the type and the object centre in the space, and a row along the hero's foot (the hard facts, the proof, the next departure) closes it. On a phone the rows go type, object, foot, with the object taking the room left (`minmax(0, 1fr)`, `min-height: 0`) and cropped rather than shrunk to a stamp. A page that opens on a short intro on purpose (an article, a docs page, a sub-page under a full hero) marks it `data-hero-short`. The audit fails `hero-height`.

Six forms need no photograph or generated art (`type`, `object`, `live`, `plan`, `stage`, `demo`), so a missing image tool is never a reason to fall back on a template. Every form keeps the rules below that apply to it: one thing leads, the name in the style's own type, a header with something live in it, one object to act on, a phone composition of its own, and one load sequence.

## 1. One picture, made for the layout

For the `picture`, `view` and `product` forms.

- **One dominant image, generated or shot for this screen.** Not a sample plate, not three cut-outs arranged on a wall. Write the brief for the layout: where the subject sits (a third of the frame), where the dark or calm space is (where the name will go), the light, the lens, the film. `sauce-imagegen`, kind `photo`, ask for "clean empty space on the left two thirds for large type".
- **The phone gets its own picture.** A landscape photo cropped to a phone cuts the subject off the edge. Generate a portrait recomposition with the landscape file as `--ref`: same subject, same light, subject whole in the upper half, calm space below for the name. Serve it with `<picture><source media="(orientation: portrait)" ...>`, declare each file's real width and height.
- **No stand-ins that look like stand-ins.** If real photography will exist, say so in the delivery note; until then the generated picture must still be good enough to ship.

## 1b. Framed like a film still

- **The subject is the size of a cover, not a thumbnail.** On a desktop the object or subject fills 55 to 75 percent of the screen's height. Small and far away reads as a catalogue; close and slightly low reads as a portrait.
- **On its third, never in a corner.** The subject's centre sits on a third line, on the side the type leaves free, and nothing of it touches the screen's edge unless the crop is deliberate and generous (more than a third of the object off the frame, so it reads as a crop and not a mistake).
- **A camera with an eye.** Slightly below or at the subject's eye line, a long lens (little perspective distortion), one light from the side. A camera high above looking down is a diagram; use it only for a plan or a map.
- **Depth in layers.** Something near (out of focus, or cut by the frame), the subject, and the ground behind. One flat cut-out on a flat colour is a sticker.
- 3D heroes: `sauce-stage` measures this (`stage.framing()`) and warns in the console when the cover shot is small or off an edge.

## 1c. It runs on its own, and the visitor can take it

A live thing in the hero (a dial, a mechanism, a sign, a sequence) plays by itself from the first second, slowly enough to read, and hands itself to the visitor the moment they reach for it; when they let go and wait, it picks up again. A dial that turns only when dragged is a dead screen for everyone who does not think to drag it. `sauce-motion`, `attract()` and `references/journey.md`.

## 1d. A metaphor is played for real

When the hero's idea is a process from the subject's world (a print coming up in the tray, a ticket torn from the roll, a kiln door opening, ink pulled through a screen), the first screen performs that process the way it happens, not a sign for it. A dissolve, a fade or a slide that stands for the process is the template look in a costume.

- **Its physics, not its label.** Find how the real thing behaves and do that: a print develops by its tones, shadows first (`sauce-motion/assets/develop.js`); paper tears along its perforation and falls (`sauce-motion/references/physics.md`, "The tear-off"); a liquid surface ripples from where it was touched.
- **Its material.** Paper has grain and a tint, a bath has a surface, a tin has a seam and a printed edge. The material is drawn at the size of a cover, close, with the light of its room (the safelight, the floodlight).
- **A beginning, a middle and an end.** It starts from the real starting state (blank paper, a whole ticket), plays for four to eight seconds, and ends on the name and the one action, which then stay. It never loops back to the start on its own.
- **The hand takes part.** The visitor can do the thing the process invites: stir the bath, pull the stub, turn the dial. What the hand does follows the same physics.
- **The juror's test.** Would someone screenshot it to show what this studio did? If the hero would read the same with the motion removed, the metaphor was never played.

## 1e. The type inside the scene

For the `product` and `picture` forms, when the subject can stand on its own. The flat page becomes a deep scene when a word is part of the set:

- **A backdrop word behind the subject.** One word from the subject's world (the model, the place, the season, the ingredient), set as large as the stage allows in the style's display face, behind the subject. It is scenery, not the name: a `<span aria-hidden="true">` or a picture, never the `h1`, and the page says the same thing in real text elsewhere.
- **The subject stands in front and covers part of it.** A cut-out with real alpha (`sauce-imagegen`, `cutout`), placed so it hides a letter or two but leaves the word readable at a glance. Keep the cover the same at every width by placing both on the frame's unit (5b).
- **Something nearer still.** A blurred piece in the foreground (a leaf, a crumb, a second object out of focus) at the frame's edge gives the third layer.
- **It stands on something.** A soft contact shadow under the subject, in a deeper tone of the ground's hue (rule 15), so it rests instead of floating.
- **The name stays clear.** The `h1` sits where nothing covers it (the audit's `mark-covered` holds); the backdrop word is the only type the subject may cross.
- **Motion keeps the layers.** On load the word arrives first, then the subject; on scroll or pointer each layer moves at its own depth (`sauce-motion`, "Smoothing"), the word least.

## 2. The name, set big, in the style's own type

- One huge thing on the page, and it is the name or the offer. Size it to fit the space between the header and the bottom object: `font-size: min(var(--t-4), calc((100svh - 500px) / 1.7))`.
- **Use the style's faces.** Each style names its display, text and data faces because they belong to its world. Do not swap in a stock editorial serif or a one-word-in-italic headline (Instrument Serif, Fraunces, Playfair, Bodoni): it is the commonest AI giveaway there is. If a style's face is not right, change the style, not the font.
- A masked line reveal gets a mask taller than the letters (see `sauce-motion`), and wrapped capitals need a line-height of about .9 or more.
- Two lines at most at every width, three at most on a phone, with the arithmetic in `references/copy.md` section 2. A headline that needs more is a sentence: move the rest into the supporting line.

## 3. The header is part of the hero

A bar with a logo and four links is the template. Give the header one live, useful thing from the business (tonight's act and a countdown to doors, today's opening hours and whether it is open now, the next departure), links that do something on hover (a roll, a draw), a single action that looks like the object of the world (a tag, a stub, a plate), and a phone version that is its own design. `sauce-nav-footer` has the anatomy.

## 4. One object to act on

The action is not a button, it is the style's object, set where the thumb is: a ticket with a tear-off stub (flyer-wall), a menu card, a pack, a title block, a pass. It carries the real facts (name, time, price) and the one action. It slides in after the picture and the name, and it reacts when used (the stub tears off, then the page scrolls).

## 5. Phones are a second composition

Not the desktop made smaller. Picture on top and whole, name set into its dark lower part, the object below it, the first screen still showing what this is and the action. Turn objects that were side by side (a ticket's stub) to stack, and turn the perforation to match.

## 5b. One frame, one unit

A screen that is composed (the first screen, a pinned scene) is laid out on a frame and scaled as one picture, not reflowed. Choose the frame (1440 x 900 on a desktop is usual) and write every size on that screen as a multiple of one unit: `--u: min(100vw / 1440, 100svh / 900)`. The name, the subject, the gaps and the offsets then grow and shrink together, so the subject keeps its place against the word at 1280 x 720 and at 2560 x 1440 alike, instead of drifting off it as columns reflow at each width.

- **Floors.** Small text never shrinks under 12px (`max(12px, calc(14 * var(--u)))`), and controls keep their 44px.
- **Tiers by shape as well as width.** Tall screens (narrower than 760px, or taller than wide) take the phone frame, `--u: calc(100vw / 390)`, and their own composition (section 5). Short screens (a phone on its side, anything under about 560px tall) take a one-row arrangement with the subject beside the name. Very wide screens stop the unit growing (`min(..., 1.333px)`, the frame at 1920) and centre the composition on its ground.
- **Short laptops.** 1440 x 720 and 1280 x 720 are common; the unit follows the height there and the whole screen shrinks as one, rather than cutting off its foot. Check them with the sweep's `--short`.
- **A scene with things placed on it** (labels on a photograph, pins on a map) lives in one box of the frame's size, scaled to cover the screen around a focus point that decides what a portrait screen keeps; its controls are placed only inside the part that shows.
- **What the visitor uses keeps its own size.** The header, the menu and the buttons are set in rem, not in the unit: a navigation scaled down for a short laptop is one nobody can hit.
- **Only composed screens use the unit.** The reading sections below stay fluid, on the style's `clamp()` scale.

## 6. The load is choreographed

The load is a timeline, written in the spec as a table before it is built (`references/spec.md`): element, from, to, delay, duration, easing. It plays once, everything has landed by 2.5 seconds (most forms by 1.8), nothing waits on it, and reduced motion shows the finished state.

- **It waits until it can play cleanly.** Start once the display face has loaded and the lead picture has decoded, raced against 2.5 seconds, then wait two frames so the first frame of the timeline is the first frame painted. A failsafe at 4 seconds shows the finished state whatever happened. Elements hidden for the load are hidden only after the script has marked the root, so a page without script shows everything.
- **Each thing enters the way it lives.** The header comes down 10 to 20px from above, the content rises, a piece that belongs to a side comes in from that side, and fine print, logos and the legal line only fade. The picture settles from a scale of 1.12 to 1 over about 1.8 seconds (a clip from 1.05).
- **The lead gets the longest time.** The name's lines rise out of their masks over 800 to 1,000ms, 80 to 110ms apart; smaller pieces take 500 to 700ms; siblings start 80 to 200ms apart. The lede follows the name, the object to act on comes last.
- **Leaving is faster than arriving.** When the hero changes state (a slide, a colourway, a step), what leaves goes in about half the time of what arrives, on an ease-in, and the new state starts entering before the old one has quite gone.

Where each form starts:

| Form | The first thing | Then | The last thing |
|---|---|---|---|
| `picture`, `view` | the picture settling from 0ms | the header at 200ms, the name's lines from 350ms | the object to act on, by about 1.2s |
| `type` | the name's lines from 0ms, the slowest move on the page | the header at 300ms, the fact beside it fading in at 700ms | the action |
| `object` | the name | the object rising into place with its facts | one small reaction of the object (a stub that shifts, a lid that lifts a few pixels), then stillness |
| `live` | the board's frame and labels | the figures rolling up to their real values, settled by 2s | the action |
| `plan` | the lines of the drawing, drawn in their own order | the labels fading in as their part of the drawing arrives | the name and the action |
| `stage` | the canvas fading in over 900ms while the object turns in from about 50 degrees and scales from .9 to 1 over 1.6s, its shaders compiled before it shows | the name | the action, then the idle turn after a pause |
| `product` | the name | the product rising 24px as its own shadow grows under it | the action |
| `demo` | the name and the product's frame | the moment starting once the name has landed | the action |

One light that follows the pointer is enough for the rest.

## 7. Carry the vocabulary through

The object from the hero comes back everywhere, smaller: the same notch in the header pill, the same perforation between a list row's date and its name, the same stamp on a sold-out row, the same barcode on the info card, the same "tear here" above the footer, and the scrollbar drawn as a perforated line with scissors cutting along it. A page with one good object and plain everything else reads as a template with a prop.

## 8. Five seconds, then the letters

A stranger who looks at the first screen for five seconds should say what this is, who it is for, and what to do next. If the title only makes sense after scrolling, the hero has failed, however good it looks. The first screen has one `h1`, and it names the thing: the name with what it does, the product with what it is for, the event with its date and place.

## 9. Check it at the letter level

The audit measures boxes and, since the last release, the letters themselves (`ink-clipped`, `ink-overlap`). After it passes, zoom into the first screen at 1440 and 390 and read the type: every E has its bottom bar, every O its base, no line touches the one above, no text sits on a busy part of the picture. Then look at 320 too.

## What reads as slop

- Props arranged on a wall instead of one picture.
- A stock serif headline with one italic word, or a gradient behind the headline.
- A bar with a logo and four links, and a button pill in the corner.
- The desktop crop used on a phone, so the subject runs off the edge.
- The same tilt, tape and staple on everything: decoration that holds nothing.
- Motion that is the same fade-up on every block.
- A subject pushed into a corner, or shot from high above and far away.
- A live thing that waits to be touched, then a page that never moves again below the hero.
- The sticker look: a fat display face with a hard shadow under it, a cartoon drawing of the product where the product should be, props (peppers, crumbs, coffee beans) spinning or bouncing around it, and round badges slapped on at an angle. Show the real product, photographed or rendered from its real shape, and let the type sit flat.
