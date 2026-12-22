# The header and the phone menu, in full

## The header

**Anatomy.** Each part has a reason to be there:

| Part | Rule |
|---|---|
| Wordmark or logo | The real brand asset, never redrawn. Links home. |
| Links | Three to six, named for what a visitor wants (Menu, Book, Work, Pricing), in the order they want it. |
| One action | The single thing the business wants most (Book a table, Request a bid, Order, Get started), styled as the style's primary button. |
| Current place | `aria-current` on the page or the section in view, drawn in the style's own way (a flag, a grease-pencil underline, an accent rule). |
| Theme control | Only if the site has two themes. Drawn from the style's world, with an accessible label. Never a generic sun and moon. |
| Live signal | One real, useful readout from the business or the page (open now, tonight's act with a countdown to doors, today's date, the stage's state), drawn as a small object from the style's world (a ticket with notched ends, a plate, a tag). Strongly recommended: it is what separates a designed header from a bar of links. Computed before first paint so nothing beside it moves. Never invented. |
| Hover | Links do something on hover and focus (a text roll, a drawn line, a fill that sweeps), within the style's motion language; never only a colour change. |
| Search | When there is enough content to search (publications, docs, shops). |
| Skip link | Always: "Skip to content", the first focusable thing. |

**Pick one of four patterns.** Choose by the site, not by habit, and write the choice and its reason in the brief:

| Pattern | When | How |
|---|---|---|
| The top bar | Four or fewer destinations, a business people scan (a shop, a SaaS, a restaurant), an action that must stay in sight | The classic row: wordmark, links, action, live signal. Quiet and short: it never becomes a full-width slab of links that takes the first screen's top fifth. |
| The centred mark | A name and a mark that are the reason people come (a school, a restaurant, a shop, a venue, a club), four to six destinations | The mark and the name sit in the middle of the bar on a three-column grid (`1fr auto 1fr`): the links in the left column, the live signal and the action in the right, both columns the same width so the mark sits at the true centre of the screen, not the centre of what is left over. On a phone the mark stays centred between the menu button and the one action. |
| The menu button and side panel | A page that is mostly one journey, a hero that needs the whole first screen, more than six destinations | A wordmark and one labelled menu button float over the page; the menu slides in from the right edge over a dimmed page (`data-sheet="side"` with a `[data-nav-panel]` inside). |
| The side tab | Long reads, guides and story pages, where people jump between sections | A tab fixed to the page's edge (`[data-nav-tab]`), labelled with what it opens ("Contents", "The menu", "Chapters"), that pops out a side panel or a centred card (`data-sheet="centre"`) listing the sections, the current one marked. It sits on the right edge; `data-side="left"` on the tab and the sheet moves both to the left edge, the tab reading upward and the panel sliding in from the left. The wordmark stays small in a corner. |

**Many pages.** Past eight links a menu is grouped: wrap the heads in `[data-nav-groups]`, each head a `[data-nav-group]` with its name and its pages, and the kit widens the panel and sets the heads side by side (one column on a phone). The header is the same on every page and marks the page you are on with `aria-current="page"`. How a site of five to thirty pages is planned and checked is in `sauce/references/pages.md`.

The Contents card is the strongest form of the tab on a long page: every section by name, the one in view marked (the kit's section spy does it), and nothing else in it but the action.

**On every phone, whatever the pattern:** a labelled menu button in a slim bar and a full-screen menu that opens with motion from the style's world. The kit turns the side panel and the centred card into the full-screen menu under 760px and hides the side tab.

**Readable over anything.** A header or tab that floats over the page has no ground of its own, so it changes ink with what passes under it: `autoContrast(el)` sets `data-on="dark"` or `"light"` on it from the ground of the section under it (a print, a card or a frame narrower than half the screen does not count, so a row of small pictures cannot make it flicker), and changes only once the whole bar is across a section edge, and the style gives its two inks as `--nav-on-light` and `--nav-on-dark`. A section that sets its own ground carries `data-ground="dark"` or `"light"`, and everything inside it reads as that ground, so a large paper print in a dark room never flips the bar. Mark photographs and films the same way, because a picture has no background colour to read. The responsive audit scrolls the page and fails `nav-contrast` when a header link drops under 3 to 1.

**Size and behaviour.** 64 to 80px tall on desktop, at most 64px on phones. It condenses after the first scroll (`data-scrolled`), may slide away on long scrolls down and returns on any scroll up (`data-hidden`), never covers anchors (`scroll-padding-top`), and stays above the page with a solid ground or with auto-contrast: no glass blur, no floating pill. The kit keeps the notch clear with a transparent top border that the bar's ground shows through, so a style sets the bar's own padding freely and draws its rule with `border-bottom`, never the `border` shorthand.

**On phones.** Wordmark, the one action when it fits, and a menu control that says "Menu" (an icon alone is ambiguous) or is unmistakably from the style's world with a label for screen readers. Businesses people phone (trades, restaurants, clinics) keep a tap-to-call button in the bar.

**One action at most, and small.** The phone bar is the mark, the menu control and at most one small action that sits inside the bar (a bag count, a search icon, the tap-to-call button). A desktop object that hangs from the bar (a price tag on a string, a card, a ticket) does not shrink onto the phone bar: it becomes a dock at the bottom of the screen, in thumb reach, drawn from the same object (the tag becomes a perforated stub), shown once the page's own version has scrolled away and stepped aside over the footer and any moment drawn near the bottom. The `sauce-responsive` audit fails a crowded bar or one with an object taller than 48px or hanging past its edge (`phone-bar`).

**Everything stuck under the bar follows it.** The kit writes the bar's height to `--nav-h` and sets `data-nav-hidden` on `html` while the bar is away, and `nav.css` turns both into `--nav-now`, the line where the page starts at this moment. A sticky element sits at `top: var(--nav-now)`, or takes `data-stick` (with `--stick-gap` for room below the bar), and slides up with the bar. A sticky top set to the bar's height as a number leaves a gap the moment the bar hides; the audit fails it with `sticky-gap`.

## The phone menu

A designed sheet, not a white drawer of links. It opens from the style's world: a printed index feeding down (riso), a work order (field-ready), a contents page (almanac), a contact strip (darkroom), a parts tray sliding up (exploded-view). Inside: big links (at least 44px, usually 56 to 84), the action, the contact essentials and the theme control if there is one.

Behaviour (the kit does all of it): opens on tap, focus moves into it, Tab is trapped inside, the page behind is inert and does not scroll, Escape, the close button, a backdrop tap and choosing a link all close it, focus returns to the menu button, and it closes itself if the screen grows into the desktop layout.

It fits a short phone. On a 375x667 screen every link, the action and the contact line are on screen without scrolling the sheet: the art in the sheet (an illustration, a plate, a big wordmark) is sized in `svh` and steps down under `@media (max-height: 700px)`, the links tighten to their 44px minimum before anything is cut, and only then does the sheet's middle scroll, with the action pinned at the bottom.

## The theme control

Draw it from the style's world: a printer's colour bar (riso), a work light for day and night shifts (field-ready), tonight's real moon phase (almanac), a pull-cord light switch (darkroom), an oscilloscope screen (datasheet), a candle (menu-card), a keycap with a per-key LED (exploded-view). It is a `<button>` with `aria-pressed` and a label that says what it does ("Switch to the dark theme"). The stored choice is applied in `<head>` before paint, so the page never flashes the wrong theme:

```html
<script>try{const t=localStorage.getItem('theme');if(t)document.documentElement.dataset.theme=t}catch(e){}</script>
```

A theme change may be a View Transition in the style's language (the riso halftone reprint, the almanac terminator sweep).
