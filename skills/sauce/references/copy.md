# Words on the page

Copy is a design decision made first. A headline that needs four lines cannot be rescued by type, and a page of slogans cannot be rescued by layout. Write the page as plain text before any markup.

## 1. The argument first

Answer each in one line, in a scratch note: who reads this and what they already know; what it is, said the way its maker would tell a friend; the one thing to believe after the first screen; what would make them believe it; what they do next.

Then list the page as claims, one per section, each with its proof:

```
1. It is a three-legged oak stool, made to order. Proof: the stool, large.
2. Each seat is cut from one board, so the grain is yours. Proof: three close-ups.
3. It takes six weeks, and you can follow every stage. Proof: the stages, photographed.
4. It costs 240 and ships from the maker. Proof: the price, and the button.
```

Name what kind of proof each one is, because that decides how the section is built: `picture`, `figure`, `person`, `place`, `list`, `compare`, `steps`, `try`, `price`, `question`, `proof`, `words`. Then `deal.mjs courses --claims picture,figure,steps,price` lays the middle of the page out from them, no two alike in a row (`sauce-sections`).

A section with no claim is filler; delete it. The order of the argument is the order of the page, which is how a page escapes the stock run of hero, logos, features, testimonial, pricing. When the headings are written, read them alone and put "so", "but" or "then" between each pair. Where only "and" fits, merge the two or move one.

## 1b. The first bite

The dealer says what kind of line opens the page, so that not every page opens with a promise and a verb. Write the kind you were dealt, with this client's own nouns in it: `name` (the name alone, the rest under it), `order` ("Bring the chair."), `fact` (true today, with its figure), `price` (and what it buys), `hour` (what happens now or next), `promise` (and what happens if it fails), `quote` (real words, real name), `refusal` (what they do not do), `scene` (one moment, with an hour or a place in it), `question` (theirs, answered in the next line), `list` (three or four plain nouns), `address` (as a local would say it).

Then hold it against the visitor's first question, which the deal prints too. If the first screen does not answer it, the line is about the client and not about the reader.

## 2. Headlines fit two lines

Two lines at every width; on a phone a third only when it is authored and checked. Do the arithmetic before you fall for a sentence:

```
characters per line = line width in px / (font size in px x k)
k = 0.40 for condensed faces, 0.50 for most grotesks and serifs at display size, 0.58 for wide faces and capitals
```

A phone at 390px with 20px gutters leaves 350px: at 44px about 16 characters a line, 32 for two. A 1100px column at 104px is about 21 a line, 42 for two. So a hero headline of about 32 characters (four to six words) survives every width at a confident size, and past 42 the sentence belongs in the supporting line.

- Give it a `max-width` in `ch` and `text-wrap: balance`. Where the meaning needs a break, author it, then check the phone.
- Never shrink a long headline. Five words at 64px beat nine at 28px. Cut a word, which also cures an orphan on the last line.
- Section headings are shorter: two to five words.

**A statement is a paragraph, not a headline.** An intro sentence set large is a `<p>` of about 25 words, 36px or less on a desktop and 24px on a phone, in about three lines. Any larger, or marked as a heading, it takes the two-line rule.

## 3. Headline shapes

Pick the plainest one that is true.

- **The name**, set large, with one line elsewhere saying what it does. Strongest when the name is short and the subject is visual.
- **What it is**: the category, with one specific word. "Furniture for small rooms."
- **The claim**: one sentence a competitor could not sign.
- **The instruction**: a verb first, short.
- **The place or the moment**: for hospitality, events and travel.

Avoid the averages: "The AI-powered platform for modern teams"; "Fast. Simple. Secure."; "reimagined", "redefined", "made simple", "Welcome to"; "Meet" for a product nobody has met; a headline that needs its colon; one word in italic, a colour or an underline. The words carry the emphasis.

Sentence case, and no full stop unless the voice uses them everywhere.

## 4. The supporting line, the body and the buttons

- **Supporting line.** One sentence of 22 words at most: what it is and who it is for, in detail the headline had no room for.
- **Body.** Short paragraphs of plain statements, with the specific noun and the real number: "ships in a week" over "fast delivery", "38 seats" over "intimate".
- **Buttons.** The action or the thing in one to three words: "Book a table", "See the plans". The primary action keeps its name everywhere. One primary button a screen; a second action is a text link. At most one arrow, drawn as inline SVG, on the primary action.
- **Navigation.** The wordmark, up to five links named by single nouns, and one action.

## 5. Proof without invention

Never invent customers, quotes from named people, press logos, user counts, ratings or benchmarks. When the brief supplies no proof, use what is true by construction: show the thing large, say how it works, and use the brief's own facts (the price, the place, the year, the materials).

Sample details are different, and expected. Where the brief gives the shape but not every detail (six rooms, a short menu, twelve speakers), write the full set, so the design is judged at its real density: each room with its rate, each dish with its price. Name every sample detail in the report so the client can confirm or replace it. Never use real companies or real people in sample content.

## 5b. Concept mode: an invented brand

A demo or a pitch with no real client gets a whole invented world, every detail written out:

- **A name that could exist.** Short, sayable, from the subject's world, and checked by a web search against real companies in the trade. Product names come from one family (bikes named after passes, teas after their hillsides).
- **Believable figures.** Prices, sizes, hours and dates that fit the trade and each other: a 9.4kg frame costs more than a 12kg one. No heading repeated as its own body.
- **No borrowed trust.** No real people, publications, logos or awards, no stars, and no invented quotes even in fiction.
- **Said once.** The delivery note says the brand is invented, and so does one line in a public demo's footer.

A real client's build never uses this mode.

## 6. Words that give the page away

Ask of each line whether another company could print it unchanged. If so, sharpen it or cut it. `sauce-critique/scripts/slop.mjs` flags most of what follows.

**Never:** genre words (unlock, seamless, elevate, empower, next-gen, world-class, effortless); labels that pretend to be editorial ("Field notes", "Our philosophy"); furniture (established dates, coordinates, a ticking local time, version stamps, "Scroll", words strung on middle dots); captions that narrate the design; "Learn more" and "Get started"; em dashes.

**Once a page.** The next set sounds well written, which is why it slips through. Each is a good move the first time. The second time the reader hears the machine, because a person with something to say does not reach for the same trick twice. The scan warns on the second use.

| Device | Why it wears out | Write instead |
|---|---|---|
| Two clipped fragments: "No shortcuts. Just sails." | Rhythm standing in for a fact | One sentence with a verb |
| A correction: "not X but Y", "less X, more Y", "most studios... we..." | Argues with something nobody said | What it is |
| An object with a soul: "every stitch tells a story", "where craft meets comfort" | True of any object | What it is made of, by whom, in how long |
| "Quietly", "beautifully", "quiet confidence" | Praises itself | Nothing, or the fact |
| "The kind of place that..." | Points at a thing without naming it | The thing, and what it does |
| A dry last line on every paragraph: "It shows." | A punchline becomes a tic | End on the last fact |
| Three of everything | The list was made to fit the rhythm | As many as there are |
| Headings with one grammar: all "The ...", all commands | The template shows | A name, a number, a claim in turn |
| A question over every section | Makes the reader wait | The answer |

**Names have an address.** Generated pages share one cast: Priya Shah, Marcus Chen, Elena, Okafor, a company called Kestrel. Take first names and surnames from the client's town and generation, the way its school register or shop signs would have them. A real person keeps their name, whatever it is.

## 7. Micro-typography

- Curly quotes and apostrophes, and a real ellipsis.
- A non-breaking space between a number and its unit, and before a short last word.
- Tabular figures wherever numbers line up.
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

Write the headline and the first screen in the voice, then read the page aloud. If two sections sound like different people, rewrite the odd one. The tasteful default (thoughtfully crafted, no fluff, built for people who) belongs to no voice.
