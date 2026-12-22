# Critique: the passes, the score, the caps

Judge the render. Each pass looks at one thing and writes down what it finds, with the name of the screen it saw it on. Do them one at a time and in order, then score, then apply the caps.

**Judge the page that was dealt.** A page led by its type, a live board, a plan or a 3D object is not a picture page with the pictures missing. Hold it to its own kind at full strength; mark down a half-hearted one, never the kind.

## The sixteen passes

1. **One second, then five.** Look away after one second. There should be exactly one answer: a word, an image, an object. "A website" means there is no focal point. Then give the first screen five seconds as a stranger. Can you say what this is, who it is for, and what to do next? If the title only makes sense after you scroll, it is not a title. The page has one `h1` that says what the thing is.
2. **Squint.** Blur the page until the text becomes grey bars. Two or three large masses with clear size differences should remain. Many similar small masses means everything is medium and nothing leads.
3. **The idea.** Cover the logo. Could this first screen belong to a competitor, or to a business in another trade? If you can swap the name and the noun and the page still works, it has no idea. Then scroll to the pricing, the FAQ and the footer. The idea should reach all three. If the page turns into stock blocks after the first screen, it has an opening, not an idea. Read the section headings alone as one argument; if they could be shuffled, there is none. Name the signature interaction in one line. If you cannot, the page has no live thing.
4. **Edges.** Follow the left edge of each text block down the page and count the distinct x positions. A composed page has two or three, reused on purpose. Six means things were placed one at a time. Then zoom into the corners of every card and panel: each border runs all the way round and meets itself, and a box inside a box keeps concentric corners (the inner radius is the outer radius less the padding between them). A highlight that stops short of a corner, or a border that fades out over its own glow, is a broken edge (`slop.mjs`: `edge-gap`, `edge-mix`).
5. **Frame and space.** Check the left and right margins are equal at every width, and that no section keeps its text in one half with the other half empty. Measure the gaps between sections: about 120 to 240px on a desktop and about 112px on a phone, always larger than any gap inside a section. Any run of plain ground taller than half a screen is a hole unless something closes it on purpose (see `sauce-sections/references/rhythm.md`).
6. **Type.** Is the step from body text to headline decisive, about three times or more? Are there more than five sizes? Does any headline run past two lines at 1440 or 768, or three at 390? Does any headline end on one orphan word? Is any paragraph wider than about 75 characters, or centred over three lines?
7. **Colour.** Name the proportions out loud: which colour holds most of the screen, which supports it, where the accent is. The accent should mark the action and one other thing. An accent that turns up in ten places means nothing. Running text should be in the full ink, not a soft grey. Then list every colour that fills a section or a band and find each one somewhere else on the page (the mark, the buttons, the product's own screens). A colour that lives in one section only is an orphan: it reads as unfinished, and it goes.
8. **Substance to look at.** Cover the words. What is left on each screen that was made for this subject: a picture, drawn art, a working thing, real data drawn as itself, the name set as the image? A page can live on one of these alone, if that one is strong enough to carry it down to the footer. A screen left with nothing but boxes, icons and bare ground was filled, not designed. Then look at each picture there is: one ratio per row, one treatment for the set, no grey placeholder, nothing hanging off an edge, no words over a part too busy to read them on.
9. **Sameness.** Write one word for each section's layout (split, list, full bleed, grid, statement, strip). The same word twice in a row is the template showing.
10. **Phone.** Is the 390 screen a composition of its own, with its own crop and its own line breaks, or the desktop squeezed? Does the first screen show what this is and the action without scrolling? Does anything scroll sideways?
11. **The brief delivered.** Does every section the brief asked for deliver its information in full, at a readable size: each item, each price with what it includes, each answer? Is the primary action a real button on the first screen? Is any screen a narrow column of small text on bare ground? That is an underbuilt page, not a restrained one. Then the opposite: can a stranger say what each timetable, schedule or comparison tells them within ten seconds? Too much at once is a FAIL of its own (`sauce-sections`, item 13).
12. **Collisions, states and reveals.** Scroll in small steps through the whole page. Nothing may cover a headline or a button at any scroll position, including the fixed header. Take a screenshot at the end of each scroll scene and each reveal: content must be there, and no band of background may be left where a reveal did not fire. Scroll each scene again with a fast flick: one that was already at its end before it came on screen did not follow the scroll (`sauce-motion`, Scroll).
13. **Every letter, every frame.** Zoom into each headline at 1920, 1440 and 390 and read its first and last letters: a fluid headline outgrows its column on a big screen and loses the edge of its last letter to an `overflow: clip`. Then walk every drawn box (tickets, labels, barcode panels, footer plates, buttons) at the widths between breakpoints (1100, 960, 880): no word may touch or cross a border. The sweep reports both (`ink-clipped`, `text-spill`); the zoomed screenshot is the proof.
14. **The journey.** Load the page and keep your hands off for ten seconds: a live hero shows at least three states on its own, and takes your hand when you reach for it. Then scroll in steps of half a screen and write one word for what moves at each step. If everything that moves is in the hero and the rest only fades in, that is hero-only motion, and it has a cap. Two "nothing" in a row outside a still stretch meant for reading is a dead patch. The footer closes the idea instead of trailing off (`sauce-motion/references/journey.md`).
15. **What the shapes say.** Shrink each drawn mark, icon, mascot and moving figure to thumbnail size, fill it solid, and ask a stranger's question: what else could this be? Rounded columns, paired round forms, a dot with a tail, a hand, a cross, a flame or a star can all carry a meaning nobody chose, and movement or repetition makes it louder. A figure that stands for a person or a vehicle keeps the parts that say so (wheels, a frame, a rider's shoulders), not the abstract blob. If any shape can be read as a body part, a symbol, a gesture or an insult, redraw it until it cannot; a FAIL otherwise.
16. **Every act completes.** List each control that names a physical act (take, tear, open, lift, develop, pour, stamp, fold) and do it. The act plays to its end state: the ticket's stub tears off along its perforation and comes away, the print comes up from blank, the lid comes off. A label that changes while the object stays whole is a FAIL (house rule 23). Then pick each option in each picker and check that only its own section answers. Last, look at each control before touching it: a slider, tab row or dial that does not show it moves will be scrolled past, and its feature goes unseen (`sauce-sections`, item 12).

## The score

Score like a juror: four criteria, 1 to 10 each. The weights are design 40 percent, usability 30 percent, creativity 20 percent, content 10 percent.

**Design (40%):** composition, type, colour, the art or the working thing, craft.
- 9 to 10: every screen holds as a poster; nothing could move or go.
- 8: confident and coherent, with one or two soft spots a designer would notice.
- 7: clean and professional, a clear system, little tension.
- 6: tidy and anonymous. It reads as a kit.
- 5 or less: weak hierarchy, accidental spacing, default type, mismatched art.

**Usability (30%):** orientation in three seconds, readable text, obvious actions, an honest phone.
- 9 to 10: you know what it is, who it is for and what to do without scrolling; flawless on a phone.
- 8: clear and comfortable, with minor friction.
- 7: works, with one real problem.
- 6 or less: you have to hunt, or something breaks.

**Creativity (20%):** an idea you can state in one sentence and see carried through.
- 9 to 10: a concept specific to this subject that you have not seen applied this way.
- 8: a clear idea with one memorable move.
- 7: a tasteful version of a known approach.
- 6 or less: the category default.

**Content (10%):** words and pictures that are specific, true-sounding and edited.
- 9 to 10: every line could only be about this subject.
- 7 to 8: concrete, with some generic lines.
- 6 or less: slogans, filler, stock.

`overall = 0.4 x design + 0.3 x usability + 0.2 x creativity + 0.1 x content`

Calibration: a strong award-site jury lands near 7.5 to 8.0. An honest 8.5 is rare. If your first score for your own work is 9, score it again as the juror who did not build it.

## The caps

The caps override the arithmetic. Apply each one that is true, and say which. A cap is for a page that is broken or borrowed, never for one that chose a different form, and it does not apply to a part the brief never asked for.

**Overall**

- Any FAIL left by `slop.mjs`, a house-rule break visible in a screenshot (an eyebrow, a number label, gradient text, a hard shadow, a tilted label), or a FAIL in passes 11, 15 or 16: overall cannot exceed **6.0**.
- A headline past two lines on a tablet or a desktop, or three on a phone, a prop that spins or bounces on a loop, a cartoon stand-in for a real product, or monospace used as decoration: overall cannot exceed **6.5**.

**Creativity**

- Pass 3 fails (the page could belong to anyone): creativity cannot exceed **6**.
- A near repeat of a recent build (`sauce/scripts/deal.mjs check` warns), or three or more pieces of the tasteful default left unwaived: creativity cannot exceed **6.5**.
- Hero-only motion (pass 14), or a live hero that waits to be touched: creativity cannot exceed **6.5**.
- The idea stops at the first screen and never reaches the sections below or the footer: creativity cannot exceed **7**.
- No signature interaction, or it fails with the keyboard or under reduced motion: creativity cannot exceed **7.5**, and usability cannot exceed **7**.

**Design**

- Not enough made for the subject (pass 8): two or more screens with nothing on them but words in boxes, icons and bare ground, or a lead thing too weak or too small to carry the page: design cannot exceed **6.5**. The number of pictures is never the measure.
- Unequal margins, a section pushed to one side with nothing holding the other, or a stretch of plain ground taller than half a screen that nothing closes on purpose: design cannot exceed **6.5**.
- Running text set small and grey: design cannot exceed **6.5**.
- A letter cut off at any width, or words running past the border of their box: design cannot exceed **6.5**. Polish does not lift it; the fix is the column, the size or the wrap.

**Content**

- A placeholder such as a grey box, lorem ipsum or "image here": content cannot exceed **5**.
- A section the brief asked for is missing or reduced to a few words, or thin content is stretched over many screens: content cannot exceed **6**.
- Machine copy: three or more of the scan's `copy-` warnings left standing: content cannot exceed **6.5**.

**Usability**

- A blank band where a reveal did not fire, or content clipped off the screen: usability cannot exceed **5**.
- The five-second check fails, or anything covers a headline or a button at any scroll position: usability cannot exceed **6**.
- The page has a primary action and no real button for it on the first screen: usability cannot exceed **7**.

## The fix order

Fix in this order, because later items cannot rescue earlier ones:

1. **The idea.** If pass 3 fails, change the concept, not the details.
2. **Hierarchy.** One dominant element per screen. Make the big thing bigger and the small things fewer before anything else.
3. **Composition.** Shared edges, the gaps between sections, a different layout from each neighbour, the holes.
4. **Type.** Scale contrast, line breaks, measure, leading.
5. **The art or the working thing.** Replace what is weak, unify the crops and the treatment, make the lead bigger.
6. **Colour.** Proportion, and the accent kept for the action.
7. **Detail.** States, focus, small alignments, the phone refinements.
8. **Motion.** Last, because it can only make a finished composition feel alive.

When removing something leaves a gap, do not fill it with another ornament. Close the gap by enlarging what remains, or with a picture or a field of flat colour.

## The report

Write each round in this shape, so rounds can be compared:

```
ROUND n
Seen in one second: ...
Idea (one sentence): ...
Signature interaction: ...
Layout word by section: hero=... / ...=... / ...
Scan: FAIL n, WARN n (fixed or defended: ...)
Scores: design _; usability _; creativity _; content _; overall _.
Caps applied: ...
Top three problems, most visible first, each with its screen and its fix:
1. ...
2. ...
3. ...
```

Stop after three rounds. If round three still scores under 7.5, say so in the report, list what remains, and do not round up.
