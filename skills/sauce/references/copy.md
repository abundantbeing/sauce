# Words on the page

Copy is a design decision made first. A headline that needs four lines cannot be rescued by type, and a page of slogans cannot be rescued by layout. Write the page as plain text before any markup.

## 1. The argument first

Answer each in one line, in a scratch note: who reads this and what they already know; what it is, said the way its maker would say it to a friend; the one thing the reader should believe after the first screen; what would make them believe it; what they do next.

Then list the page as claims, one per section, each with its proof:

```
1. It is a three-legged oak stool, made to order. Proof: the stool, large.
2. Each seat is cut from one board, so the grain is yours. Proof: three close-ups.
3. It takes six weeks, and you can follow every stage. Proof: the stages, photographed.
4. It costs 240 and ships from the maker. Proof: the price, and the button.
```

A section with no claim is filler; delete it. The order of the argument is the order of the page. That is how a page escapes the stock order of hero, logos, features, testimonial, pricing and a call to action.

## 2. Headlines fit two lines

Every headline, at every width, fits in two lines. On a phone a third line is allowed only when it is authored and checked. Do the arithmetic before you fall for a sentence:

```
characters per line = line width in px / (font size in px x k)
k = 0.40 for condensed faces, 0.50 for most grotesks and serifs at display size, 0.58 for wide faces and capitals
```

A phone at 390px with 20px gutters leaves 350px. At 44px that is about 16 characters a line, so about 32 for two lines. A 1100px desktop column at 104px is about 21 a line, so about 42. A hero headline of about 32 characters (four to six words) survives every width at a confident size. Past about 42, the sentence belongs in the supporting line.

- Give the headline a `max-width` in `ch` and `text-wrap: balance` so the lines come out even. Where the meaning needs a particular break, author it, then check the phone.
- Never rescue a long headline by shrinking it. A timid 28px headline of nine words is worse than five words at 64px. Cut a word.
- Avoid one orphan word on the second line. Rebalance by cutting a word, not by nudging the width.
- Section headings are shorter: two to five words.

**A statement is a paragraph, not a headline.** An intro sentence or a quotation set large is a `<p>` or a `<blockquote>`. Keep it to about 25 words, at statement size (36px or less on desktop, 24px on a phone), and to about three lines. Set larger, marked as a heading, or placed as the main line of the first screen, it is a headline and takes the two-line rule.

## 3. Headline shapes

Pick the plainest one that is true.

- **The name**, set large, with one line elsewhere saying what it does. Strongest when the name is short and the subject is visual.
- **What it is**: the category, with one specific word. "Furniture for small rooms."
- **The claim**: one sentence a competitor could not sign.
- **The instruction**: a verb first, short.
- **The place or the moment**: for hospitality, events and travel.

Shapes to avoid, because they are the average of every landing page:

- The mad-lib: "The AI-powered platform for modern teams."
- The tricolon: "Fast. Simple. Secure."
- The correction: "It is not just a tool, it is a workflow."
- "Reimagined", "redefined", "made simple", "Welcome to", and "Meet" for a product nobody has met.
- A question the reader did not ask.
- A headline that needs its colon. Drop the name, it is already in the header.
- One word styled differently: italic, a colour, an underline. The words carry the emphasis, not the typography.

Sentence case, and no full stop unless the voice uses them everywhere.

## 4. The supporting line, the body and the buttons

- **Supporting line.** One sentence of about 22 words at most, saying concretely what it is and who it is for. It carries the detail cut from the headline, and it never repeats the headline in other words.
- **Body.** Short paragraphs of plain statements. Prefer the specific noun and the real number: "ships in a week" over "fast delivery", "38 seats" over "intimate".
- **Buttons.** Name the action or the thing in one to three words: "Book a table", "See the plans", "Download for Mac". The primary action keeps the same name everywhere. One primary button per screen; a second action is a text link. No arrow on every button: at most one, drawn as inline SVG, on the primary action.
- **Navigation.** The wordmark, up to five links named by single nouns, and one action.

## 5. Proof without invention

Never invent customers, quotes from named people, press logos, user counts, ratings or benchmarks. Invented proof is dishonest, and visitors and reviewers spot it.

When the brief supplies no proof, use what is true by construction: show the thing itself, large; state how it works, specifically; use facts from the brief (the price, the place, the year, the materials, what is included).

Sample details are different, and they are expected. Where the brief gives the shape of the content but not every detail (six rooms, a short menu, twelve speakers), write the full set of plausible details, so the design is judged at its real density: each room with a name and its own rate, each dish with its price, each speaker with a talk. Name every sample detail in the report so the client can confirm or replace it. Never use real company names or real people in sample content.

## 5b. Concept mode: an invented brand

A demo, a pitch or a concept with no real client gets a whole invented world, because a page judged at half density is judged wrong. The brand is fiction, so its details may be too, and every one is written out:

- **A name that could exist.** Short, sayable, from the subject's world, checked against a web search so it is not a real company in the same trade. Product and model names in the same family (a range of bikes named after passes, teas after their hillsides).
- **Believable figures.** Prices, sizes, weights, hours, dates and specs that fit the trade and each other: a 9.4kg frame costs more than a 12kg one, a tasting menu runs longer than lunch. Every string of copy is real words, never "Small description here" or a heading repeated as its own body.
- **Still no borrowed trust.** No real people, real publications, real client logos or real awards, and no review stars; the proof is the thing itself, as section 5 says. Invented quotes stay out even in fiction, because they are the template's furniture.
- **Said once.** The delivery note says it is a concept with an invented brand, and the footer of a public demo says so in a line.

A real client's build never uses this mode: its facts come from the brief and the sample details are named for the client to confirm.

## 6. Furniture and genre

Read each line and ask whether a different company could print it unchanged. If it could, sharpen it or cut it.

Cut these:

- Genre words: unlock, seamless, elevate, empower, streamline, robust, next-gen, world-class, all-in-one, effortless, delve, leverage.
- Labels that pretend to be editorial: "Field notes", "Our philosophy", "Quietly trusted by". A section heading can simply say "Pricing".
- Furniture: established dates, coordinates, local time, version stamps, "Scroll", "Available for work" with a dot, and strings of words joined by middle dots.
- Three parallel items everywhere. Use the number the content has.
- Captions that narrate the design: "A clean, minimal layout for...".
- Generic labels: "Learn more", "Get started", "Click here". Name the action.
- The em dash as a habit. House rule: none in page copy. A full stop or a comma does the job.

`sauce-critique/scripts/slop.mjs` flags most of these.

## 7. Micro-typography

- Curly quotes and apostrophes, and a real ellipsis.
- A non-breaking space between a number and its unit, and before a short last word that would otherwise sit alone on a line.
- Tabular figures wherever numbers line up: prices, tables, dates in columns.
- No capitals for more than three words, and never small capitals below 13px.
- No justified text, and no centred paragraph longer than three lines.
- Ranges say "9 to 5", not a dash.

## 8. The voice

The dealer hands each build a voice, so the words change from site to site as much as the look does. The voice sets the person, the length and what gets named; the argument, the facts and the rules above stay. When the brand already has a voice in its own writing, that voice wins and the dealt one is dropped.

| Voice | Person | Sentences | Names | Sounds like |
|---|---|---|---|---|
| `plain` | second, sparingly | short, one fact each | the facts in the order the visitor needs them | "Open Wednesday to Sunday from 18:30. Book by phone." |
| `host` | second | short, warm, never gushing | what the visitor will get tonight | "Your table is by the old tram doors. We keep two for walk-ins." |
| `maker` | first | medium, concrete | materials, steps, one honest difficulty | "I cut every piece from one oak. The third leg always takes longest." |
| `local` | third | the first one carries who, what, where and when | people by name and role, places by street | "Tern and Tallow opens in the old tram depot on Rua da Alegria this Wednesday." |
| `spec` | imperative for actions, none elsewhere | labels and values | figures with units | "Reminders: sent at 3, 7 and 14 days. Price: 9 euros a month." |
| `dry` | any | plain, with one understatement a screen at most | the facts first, the wit after | "Forty-two steps down. The band has never once been early." |

Write the headline and the first screen in the voice, then read the page aloud. If two sections sound like different people, rewrite the odd one. The tasteful default (thoughtfully crafted, no fluff, built for people who) belongs to no voice; `slop.mjs` flags it as `tasteful-copy`.
