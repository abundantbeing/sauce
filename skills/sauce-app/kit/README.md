# The app kit

The quiet parts of an app and its charts, coloured and set entirely by the page's Sauce tokens, so the same screen takes any Sauce style. No dependencies.

## chart.js

Line, area and bar charts in plain SVG. The lead series carries the accent; the rest sit in quiet inks (a series with `trace: 2` gets a trace colour of its own). The chart redraws to its box, reads out under the pointer and the arrow keys, and carries a data table for screen readers.

```js
import { chart } from './kit/chart.js';
chart(document.querySelector('#curve'), {
  type: 'line',
  x: [0, 1, 2, 3, 4, 5, 6, 7], xFormat: h => h + 'h',
  series: [
    { name: 'This firing', values: [20, 124, 286, 448, 622, 772, 905, 1012], lead: true },
    { name: 'Planned', values: [...], dashed: true },
  ],
  y: { min: 0, max: 1300, step: 200, unit: '°C' },
  marks: [{ y: 1222, label: 'cone 6, 1222°C' }],
  now: 7,
  highlight: 5,
  label: 'Temperature against time',
});
```

```
type       'line' | 'area' | 'bars'
marks      reference lines across the chart
now        the index of the live point, drawn with a ring
highlight  bars: the bar that matters gets the accent
label      what the chart shows, for screen readers
```

Returns `{ update(spec), destroy() }`.

## forms.js

Eight drawings that each make one argument. `draw(host, spec)` picks one by `spec.form`; load `forms.css` beside it. Each redraws to its box, follows the page's tokens, and carries its table for screen readers.

```js
import { draw } from './kit/forms.js';
const warmth = draw(document.querySelector('#warmth'), {
  form: 'strips', label: 'Cave 4, the last six hours',
  x: times, xFormat: (t) => t,
  strips: [{ name: 'Warmth', unit: '°', band: [8, 11], values: readings }],
  events: [{ at: 40, label: 'door open' }],
});
warmth.update({ strips: next });
```

| `form` | What it needs |
|---|---|
| `strips` | `x`, `strips: [{ name, unit, band: [low, high], values, min, max }]`, `events: [{ at, label }]`. A `null` value is a silence, and the trace breaks |
| `causes` | `from`, `causes: [{ name, by }]`, `before`, `after`, `floor` |
| `cone` | `values` so far, `length` of the whole period, `target`, `low`, `likely`, `high`, and their names |
| `stream` | `steps: [{ name, count }]`. It opens the step that loses most |
| `lanes` | `from`, `to`, `now`, `step`, `lanes: [{ name, runs: [{ name, from, to, due }] }]`. What runs past `due` is drawn late |
| `days` | `days: [{ date, full, shut }]` with `full` from 0 to 1, `startsOn`, `gapUnder` |
| `ranges` | `rows: [{ name, now, usual: [low, high] }]`, `better: 'low'` when less is better |
| `cohorts` | `groups: [{ name, kept: [1, 0.8, ...] }]`, `period`, `startName` |

All take `label` (required, for screen readers), `format` for figures and `xFormat` for the axis. `strips` has a cursor for the pointer and the arrow keys; the host gets a `sauce:point` event with the reading, and `warmth.plan.at(i)` returns it. Colours come from the page's tokens; to change one drawing, set `--sf-ink`, `--sf-quiet`, `--sf-lead`, `--sf-good` or `--sf-out` on its host.

Demo: `/skills/sauce-app/examples/forms.html`, with `?style=` and any style id.

## aside.js

Set a row aside and have the whole reading follow, on both sides of the comparison.

```js
import { aside } from './kit/aside.js';
const shops = aside([{ id: 'quay', name: 'Quayside', now: 140, before: 314 }, ...], { usual: 0.02 });
shops.listen(({ by, change, direction, main, against, left, enough }) => { heading.textContent = sentence(...); });
button.addEventListener('click', () => shops.toggle('quay'));
```

`direction` is `steady` when the change is inside the usual wobble, `main` is the row that did most of it, `against` the largest one that pulled the other way, and `enough` is false when there is nothing left to compare. `compare(rows, { without })` gives the same once, with no state.

## app.css

The app shell, tables, forms, stat figures and states. Load it after a style's `tokens.css` (or on any page that defines the shared roles). Every value falls back, so it also works on a page with no style loaded.

## moments.css and moments.js

The product shown working on a landing page: one real task of the product, in its own screens, playing through as it scrolls into view. Every word is the page's own; the script only switches states on and off, so with no script, or under reduced motion, a moment is its finished picture. Load `moments.css` after a style's `tokens.css`; colour, type and corners all come from the style.

```html
<link rel="stylesheet" href="kit/moments.css">
<figure class="sm sm-window" data-moment="call" data-loop data-group="hero" aria-label="Holdline answering a call">
  <div class="sm-window__bar"><b>Holdline</b> Calls today</div>
  <div class="sm-window__body">
    <ul class="sm-list">...</ul>
    <div class="sm-call">
      <div class="sm-call__who"><span class="sm-face">CD</span><span><b>Carol Dyson</b><small>07700 900 482</small></span><span class="sm-call__time">2:14</span></div>
      <div class="sm-wave" data-bars="36" aria-hidden="true"></div>
      <ol class="sm-caps">
        <li class="sm-cap" data-who="them" data-step="1"><small>Carol</small><span>Bella just ate half a bar of dark chocolate.</span></li>
        <li class="sm-cap" data-who="us" data-step="2"><small>Holdline</small><span>Bring her in now. Dr Birtles can see her at 4:30.</span></li>
      </ol>
      <ul class="sm-did"><li data-step="3"><b>Booked</b><span>4:30, Dr Birtles</span></li></ul>
    </div>
  </div>
</figure>
<script type="module">import { initMoments } from './kit/moments.js'; initMoments();</script>
```

The pieces, each a class on or inside a `.sm` moment:

| Piece | Shows |
|---|---|
| `sm-window` (`__bar`, `__body`) and `sm-list` | the product's own window: a list pane beside the open item |
| `sm-phone` (`__screen`, `__status`) | a phone, for what lands on someone's phone |
| `sm-call` (`__who`, `__time`), `sm-wave`, `sm-caps` / `sm-cap`, `sm-did` | a call: who, a running time, a voice waveform, captions line by line, and what the product did |
| `sm-thread` / `sm-msg` | a chat or a text thread, `data-who="them"` or `"us"` |
| `sm-notes` / `sm-note` with `sm-mark` | alerts landing on a phone, newest from the top |
| `sm-day` with `sm-hour` and `sm-book` | a day's diary; `--at` and `--len` place a booking, `data-tone="new"` is the one just made |
| `sm-toggles` with `sm-switch` | rules with switches |
| `sm-search` with `sm-query` and `sm-results` | a query that types itself, and the matches (`<mark>` the match) |
| `sm-checks` | steps that tick off |
| `sm-card` with `sm-stage` | a feature card: its heading, one line, and a tinted stage holding the moment |

What the script reads:

```
data-step="n"      shows the element at step n (the same n shows together)
data-flip-at="n"   sets data-on (or the attribute named in data-flip) at step n: switches, ticks (data-done)
data-type          types the element's own text at its step
data-hold="ms"     how long a step lasts; by default its length in words
data-loop          plays again while on screen, with a pause control (data-pause-label, data-play-label)
data-start         when it starts: view (once the whole stage is in view, the default for a one-off), enter (as soon as it shows, the default for data-loop) or load (on page load, and it keeps running off screen)
data-group="name"  one moment moves at a time in a group
data-hold-end="ms" how long the finished picture holds before a loop starts again
```

A one-off moment plays once its whole stage is in view, again on hover or focus, and rests on its finished picture whenever it is off screen. A looping moment starts as soon as any of it shows, because a running component that waits looks broken. `data-start="load"` is for the rare piece that should run the whole time, like a live clock in a card. Loop one moment per screen at most (the hero), let the cards play once and replay on hover.

`sm-stage` takes `data-place`: `fit` (the whole moment framed), `rise` (it rises from the bottom edge, cut by it) or `corner` (cut by the right and bottom edges). Vary the placements across a row of cards, never one placement four times, and never let the cut fall on the point of the moment (the new booking, the price found, the switch that matters). Set `--sm-w` on a moment for its width on the stage. A `rise` or `corner` stage cuts its moment on purpose, so give it `data-bleed` and the letter audit reads the cut as chosen; the pause button moves clear of the cut by itself.

Edges close. A stage draws its rim all the way round on its own `::after` (`inset: 0`, `border-radius: inherit`), never a line that stops short of the corners, and a card's border is mixed with the ground rather than with `transparent`, so it reads the same over light and dark. A stage inside a card is concentric with it: the card's radius is the stage's plus the card's padding (`--sm-card-pad`). `slop.mjs` warns on both breaks (`edge-gap`, `edge-mix`).

`sm-card` takes `data-edge="glow"`: a border of light in the accent (or `--sm-edge-color`), drawn as a conic gradient masked to the border so it meets itself at every corner, with a soft glow outside it, and it turns a half circle when the card is hovered or focused. It burns brightest on a dark ground. Give it to one or two cards a page wants seen (the hero's, the finale's), never a row of them.

Demo: serve the repository root and open `/skills/sauce-app/examples/moments.html`; add `?style=` and any style id to see the same moments in that style.
