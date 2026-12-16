---
name: sauce-app
description: Use when designing, building or reviewing the inside of a product rather than its website - web apps, dashboards, admin panels, internal tools, consoles, settings, data tables, forms, charts and graphs, stat tiles and KPIs, empty, loading and error states, app sidebars and navigation, dense screens used for hours. Also use when an app screen looks generic, cluttered or AI-made, when charts are rainbow-coloured or meaningless, when every number sits in a glowing card, or when a Sauce style has to carry from the marketing site into the product.
---

# Sauce app

A website is read once; an app is used for hours, by the same person, to get work done. So the idea moves. On a site it fills the page; in an app the chrome goes quiet, dense and exact, and the idea lives in two places: the **data**, drawn so it can be read at a glance, and one **signature** that only this product has (the cone that bends as a firing runs, the scope trace in a monitoring tool, the double rule under a ledger's total). Everything else gets out of the way of the work.

Use it with a style from `sauce-styles` (the same style as the product's site, so the two feel like one company), or with the product's own system. To clean up an app screen that already exists, run `sauce-reduce` first; this skill is where its passes get their app values.

## The run

1. **Name the work.** For each screen, one line: who opens it, what they need to know first, and what they do next. ("A studio manager checks which kilns are hot, and books the next firing.") The first thing on the screen answers the first need.
2. **Inventory the data.** List the real objects, figures and states: what a record is, its fields and units, the ranges, what changes live, what can be empty, what can fail. Draw from real or plausible data with real units, never `123,456`.
3. **Pick the house.** The product's Sauce style, or its brand system, in the shared role names (`--bg`, `--ink`, `--accent`, `--f-data`...), so `kit/app.css` and `kit/chart.js` pick it up. Apps ship both themes when people use them for hours (house rule 11); check both.
4. **Choose the one thing that leads** on each screen (usually a live figure or the main chart) and the signature. Say them in a line as you start, and keep building; nothing waits for approval.
5. **Write the plan,** for Sauce itself and never for approval: `.sauce/spec.md` with each screen's job and lead, the data, the shell's numbers, every state's words and action, every UI move and its timing, and the acceptance checks (`sauce/references/spec.md`, "For an app or a dashboard").
6. **Build the shell, then the screen,** with the rules below and the kit.
7. **Design every state:** empty, loading, partial, error, offline, no permission, one row, a thousand rows, a very long name. A screen is not done until each has been rendered once.
8. **Check:** `sauce-reduce` `check` with zero FAIL; `sauce-responsive` at 1440, 1280 and 390; the main task done start to finish from the keyboard; both themes.

## Rules

1. **Quiet chrome, loud data.** Surfaces, navigation and controls stay in the neutral steps of the ramp. Colour is spent on data and on the one action or reading that matters now. If the sidebar is the most colourful thing on the screen, start again.
2. **One thing leads.** Each screen has one main figure or chart, clearly the biggest; everything else is smaller and different in kind (a ranked list beside a chart, not a second chart of the same size).
3. **Figures are figures.** A stat is a label, a number and what it is compared with (`+12% vs September`). No sparkline, icon, ring or mini bar to fill the tile. Tabular figures everywhere, one format per unit, units in a quieter ink. The screen's lead figure is set like a headline, its unit a third its size.
4. **Pick the chart from the question.** Change over time is a line. Comparing a few things is bars, sorted. A share of a whole is one stacked bar or a ranked list with thin bars. Progress to a goal is one bar. A single live value is a number, set large. No pie with more than three slices, no 3D, no dual axes.
5. **One series leads.** The thing the screen is about carries the accent; the rest sit in quiet inks. Several hues only when the series really are different things, and even then one leads. Label lines directly or in one legend; a reference line (a target, a limit, last year) is a thin dashed rule with its label on it.
6. **Density by use.** Desktop rows 32 to 36 for navigation and 36 to 44 for tables; 44 on touch. Offer compact and comfortable where people live in a table (`data-density="compact"`). Padding 16 to 20 inside panels, 24 to 32 at the page edge.
7. **Tables do the reading for you.** Text left, figures right, units in their own column or a quiet suffix, a sticky head, one row height, a hover tone, the key column in the primary ink. Truncate long values with the full text a hover or tap away. Sort and filter where a list has more than a screen of rows.
8. **Every state is designed.** Empty says what will be here and offers the first action. Loading keeps the layout (a skeleton shaped like the content, inside `aria-busy`), never a spinner on a blank page. Errors say what happened, what was kept, and the next step. Optimistic changes undo rather than ask.
9. **Status is a word and the signature,** never a glowing pill: `Firing` with the slumping cone, `Down` with the flat trace. Live things say they are live (`data-live`), and only they move.
10. **Forms read top to bottom.** Labels above fields, help under them, errors on leaving a field and again on submit, one primary action at the end, destructive actions apart and confirmed with their consequence named ("Delete 3 firings and their logs").
11. **Keyboard first-class.** A search or command menu (`⌘K`) on any app with more than a few screens, shortcuts shown as keycaps, visible focus everywhere, arrow keys in lists, tables and charts.
12. **Motion is fast and earned.** Feedback in 120 to 160ms, panels and menus in 200 to 240ms, no entrance choreography after the first load, figures tween only when they change while you watch. Loops only for live things. A product moment on a marketing page is a picture of the product at work, so it may play as it scrolls in (below, "Moments on a landing page"); inside the app itself this rule holds. The first load's order, the curves and the feedback notes are in `references/patterns.md`, "Motion in the app" and "Feedback".
13. **Phones get their own app.** The sidebar becomes a top bar and a menu, or a bottom bar for the three to five places people go most. Tables become lists of records with the two fields that matter, or scroll sideways with the key column fixed. Charts lose gridlines before they lose meaning.

`references/patterns.md` has the shell sizes, the chart chooser with examples, table and form details, and the state checklist.

## The kit

`kit/app.css` and `kit/chart.js`, no dependencies, coloured and set entirely by the page's tokens, so the same screen takes any Sauce style. Every chart option is in [kit/README.md](kit/README.md).

```html
<link rel="stylesheet" href="styles/datasheet/tokens.css">
<link rel="stylesheet" href="kit/app.css">
<body class="sa">
  <section class="sa-figs">
    <div class="sa-fig"><div class="sa-fig__label">Energy cost</div><div class="sa-fig__value">$1,204</div>
      <div class="sa-fig__vs"><span class="sa-delta" data-good="true">−3%</span> vs September</div></div>
  </section>
  <div id="curve" class="sa-chart"></div>
  <script type="module">
    import { chart } from './kit/chart.js';
    chart(document.getElementById('curve'), { type: 'line', x: [...], series: [{ name: 'Load', values: [...], lead: true }], label: 'Load over the day' });
  </script>
</body>
```

- `app.css`: figures and deltas, panels, tables (`.sa-table`, `.is-num`, sticky head, density), status (`.sa-state` with the signature's SVG), keycaps, empty states and skeletons, chart styling, legends.
- `chart.js`: line, area and bar charts in SVG. The lead series takes the accent (or the style's `--trace-1`), the others stay quiet unless given a trace; reference lines, a live point with a ring, a highlighted bar; it redraws to its box, reads out under the pointer and with the arrow keys, draws in once (not with reduced motion), and carries a hidden data table for screen readers.

Demo: serve the repository root and open `/skills/sauce-app/examples/console.html`; add `?style=datasheet`, `?style=ledger` or any style id, and `&theme=dark`, to see the same app in another world.

## Moments on a landing page

When the site sells software (house rule 24 in `sauce`), the product is the picture: the hero and every feature show a moment of it working, built with `kit/moments.css` and `kit/moments.js` from the product's own content. Every option is in [kit/README.md](kit/README.md); the demo is `/skills/sauce-app/examples/moments.html`.

1. **List the moments.** One per feature, each a real task from start to finish: the call answered, the slot booked, the price found, the text that lands, the rule switched on. Pick the piece that shows it (window and list, call, thread, notes, diary, toggles, search, checks, phone).
2. **The hero is the whole product once:** a window with its list beside the open item, rich enough to run past its frame (six or more rows), on a lit stage (`data-size="hero"`), looping while it is on screen (`data-loop`).
3. **Each feature is a card** (`sm-card`): a heading, one line, and a stage holding its moment. Vary the placement across a row (`fit`, `rise`, `corner`) and the stage's light (`data-tone`), and never let a cut fall on the moment's point.
4. **Make it read as a real screen:** true sizes (13 to 15px), real names, times, prices and numbers from the brief, coloured faces and marks (`data-tone`), status chips, window controls, one accent touch per moment. Nothing generic: no grey bars, no lorem, no blank phone.
5. **Lead into each section** with `sauce-motion`'s reveals (`data-reveal`, `data-stagger`), so headings and cards rise in as the page scrolls.
6. **Check** at 1440 and 390: on a phone a window shows its open item, and nothing overflows. Read a screenshot taken mid-play and one at rest.

## Check

- Say each screen's job in one line, and point at the one thing that leads.
- Hold the screenshots to the quality bar (`sauce/references/quality.md`, "For an app or a dashboard" and the nine questions).
- `sauce-reduce` `check`: zero FAIL, no `rainbow`, `glow`, `emoji-ui` or `proportional-figures`.
- Render empty, loading, error, one row and a thousand rows; a long name in every column.
- The main task from start to finish with the keyboard alone; focus always visible.
- Every action answers where it happened, a change the person cannot see gets a note that says what changed, and nothing on screen jumps when a control changes what is shown.
- Both themes at 1440 and 390 with `sauce-responsive`; the phone layout is designed, not shrunk.
