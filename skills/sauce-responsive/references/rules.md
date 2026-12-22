# The rules, with their reasons

The name in brackets is what a report calls a break of the rule; `audit.md` says how it is measured. A rule with no name is yours to check by eye.

## Width

- **No sideways scroll, ever.** Fix the element that sticks out (the audit names it). Hiding the symptom on `html` or `body` also breaks `position: sticky`. Usual causes: a flex or grid child without `min-width: 0`, a long word or address, a fixed width, a `100vw` element beside a scrollbar, a transform that pushes something out. (`overflow`)
- **Moving pieces stay in their section.** Something that moves on scroll (a lid, a card, a drawing that slides) never makes the page wider, not even for one frame. Keep it inside its section's box at every size and give the section `overflow-x: clip` as a guard. (`scroll-wide`)
- **Drawings lay out from the screen they are on.** Labels, plates and marks round a hero title or on a canvas are placed from the column and its gutter, never from an inset tuned at 1440. A title with marks round it keeps a ring of clearance (24px on phones, 40px on tablets) and is fitted to what is left. (`mark-off-screen`)
- **The page ends where its last element ends.** An entrance waiting at the foot fades in place instead of rising, and nothing transformed hangs past the end, or the page scrolls on and snaps back under the thumb. It does not bounce at either end (`html { overscroll-behavior-y: none }`, in base.css), so it cannot run past the footer or carry the wheel into a page that embeds it. (`past-end`, `end-snap`, `bounce`)

## Words

- **Type is fluid and readable.** Sizes come from `clamp()` scales with a `rem` part (every Sauce style has one), so they grow when a visitor zooms or asks for larger text. `text-wrap: balance` on headings, `pretty` on paragraphs. (`text-size`, `measure`, `text-setting`)
- **The floors.** 12px is for a small label beside something else: a unit, a tag, an axis. Anything that is read, a caption or a line of help included, is 13px or more. A form field is 16px, or iOS zooms the page when it is tapped. (`text-size`, `input-zoom`)
- **Headlines fit.** Two lines on a desktop, up to three on a phone. One that fits a phone only by splitting a word is too big for it: step the size down or cut words. One short word alone on the last line reads as a mistake: balance the lines or tie the last two words. (`heading-lines`, `word-split`, `lonely-word`)
- **Labels, names and prices stay whole.** A button's label sits on one line; the row of buttons wraps, not the words in it. A name, a price or a time never breaks in two, at the usual text size or a larger one. (`label-wrap`, `breaks-apart`)
- **Words stay inside their frame.** Text in a drawn box (a ticket, a label, a button) wraps or shrinks before it reaches the border. A box with a fixed part beside the text (a barcode, an icon column) stacks the two through a container query once the text has less room than its longest word. (`text-spill`, `clipped`)
- **Letters are never sliced.** Display type set tighter than its font hangs out of its line box, so a box that clips it (a masked reveal, an `overflow: hidden` wrapper, a fixed-height hero) must be taller than the letters, not only the line: padding below, cancelled by a negative margin. The same goes for the sides: a headline sized with a large `vw` part outgrows its column on a big screen, and a clip there cuts the last letter. Zoom into the screenshot too: a layout can look right and still miss the foot of every E. (`ink-clipped`)
- **Wrapped lines never touch.** A line-height chosen for one line of capitals (.8) is too tight the moment the text wraps. Large type that can wrap needs about .9 or more, or a layout where each line is its own block. The headline that fits one line at 1440 is the one that wraps at 390. (`ink-overlap`)
- **Measure type only after its font has loaded.** Anything sized from text (a masthead fitted to the width, a marquee, a split-line reveal) waits for `document.fonts.load()` and measures again on resize, or it pops in small and jumps. (`font-fallback`)
- **Words over a picture are read against that picture.** A photograph has a bright patch somewhere, and a crop moves it: the headline that is clear at 1440 sits on the window at 390. Keep a calm part of the picture under the words at every crop, or darken that part with the picture's own dark, behind the words only. (`picture-contrast`)

## Pictures

- **Every image reserves its space.** `width` and `height` on every `<img>`, the file's real pixels (`sauce_art.py` writes them to `dimensions.json`), or `aspect-ratio` on a wrapper that crops. (`image-size`, `image-ratio`, `cls`)
- **Sharp and light.** `srcset` with real widths and a `sizes` that matches the layout; the lead image `loading="eager" fetchpriority="high"`, the rest lazy; art in WebP. A phone never downloads the desktop's hero film. (`image-res`, `zoom-res`)

## Touch and forms

- **Thumb-sized targets.** 24px is the legal minimum, 44 is ours, with 8px between. Links in running text are exempt. (`tap-target`)
- **Touch first, hover as a bonus.** Hover effects live in `@media (hover: hover) and (pointer: fine)`. Menus open on a tap and close on Escape, a tap outside and a choice.
- **Forms.** The right `type`, `inputmode` and `autocomplete`, a visible label, and the error beside its field.

## Screens

- **Viewport units that do not jump.** `100svh` for a full first screen (it holds while the address bar moves), `100dvh` only for what must follow the visible area, such as a dialog, never bare `100vh` on a phone. `viewport-fit=cover` with `env(safe-area-inset-*)` padding for anything fixed to an edge. The hero fills the first screen on a desktop and fits whole in it on a phone (`sauce/references/hero.md`). (`hero-height`, `hero-framing`, `mark-covered`)
- **Short screens too.** 375x667 is 180px shorter than the usual test phone: menus, docks, sheets and dialogs fit it without hiding their last item. Size art in them with `svh`, step it down under `@media (max-height: 700px)`, and let a sheet's body scroll with its action pinned. Laptops are short as well (1440x720, 1280x720), and a composed first screen scales as one from its height (`sauce/references/hero-craft.md`, "One frame, one unit").
- **On its side.** At 844x390 the first screen still shows the title and the action: a full-height hero becomes `min-height` with its height from the content.
- **Zoom is never blocked**, by `user-scalable=no` or `maximum-scale=1`. At 200% everything still reads in one column. (`viewport`)
- **Each theme the site ships**, checked at a phone width too: art twins, borders, focus rings, the 3D stage.
- **Reduced motion at every width.** Content hidden for a reveal is shown when motion is reduced or the script fails.

## The header, and what floats

- **No link is lost on a phone.** A link that folds away needs a menu button that brings it back. (`nav-lost`)
- **A phone bar holds the mark and the menu.** One small action may join them (a bag count, a search icon). Anything larger, a hanging price tag or a buy card, moves to a dock at the bottom in thumb reach, which steps aside over the hero, the footer and any moment near the bottom. A header too tall to leave up hides on scroll. (`phone-bar`, `fixed-chrome`)
- **The header reads over everything.** It keeps its links at 3 to 1 against whatever passes under it: its own ground, or an ink that changes with the ground (`autoContrast` in `sauce-nav-footer`, with `data-ground` on photographs and films). (`nav-contrast`)
- **Nothing sits over it.** A tag, a badge, a scrollbar label or a floating button never covers a nav control, at rest or while the pointer is at the right edge. A floating readout names what it counts or stays hidden: a bare "0%" reads as a debug line. (`over-nav`, `bare-readout`)
- **Sticky things follow the header.** A header that hides on scroll moves everything stuck under it: `top: var(--nav-now)` or `data-stick` from `sauce-nav-footer`, never its height as a number. (`sticky-gap`)
- **The scroll rail never sits on content**, and a touch screen gets the style's own slim line, 16px across at most, never the system bar or a desktop rail shrunk. A drawn thumb sits on the centre of its line and turns about its own middle. `sauce-scrollbar`. (`under-rail`, `phone-scrollbar`, `thumb-centre`)
- **Selected text follows its section's colours**, and on tight lines the highlight of one line never covers the next. (`selection-ground`, `selection-overlap`)

## Moments

- **A moment starts when it suits it.** A one-off that tells a story (a reveal, a scroll-driven lid) starts once the whole object, with the room its motion needs, is on screen below the bar, and ends before the object reaches the bar. Drive it from the object's own box, since the object sits elsewhere at each size. A component that loops (a live window in a card, a ticker) plays as soon as it shows. Say which in the markup: `data-start` is `view`, `enter` or `load`.
- **Containers obey their physics.** A lid comes off and clears the stream before anything falls, pieces fall into the open mouth and vanish inside it, and the lid goes back after the last one. Mark such a moment `data-pour`, with `data-pour-lid`, `data-pour-mouth` and `data-pour-item` inside it. (`pour`)

## The family

- **Two builds in a row do not share a first screen.** Words left and subject right is a good plan once; seven times in ten it is a template. The sweep keeps the shape of each first screen beside the build and says when a new one repeats it. (`look-alike`)
