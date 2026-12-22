# App patterns

The opening comes first (`openings.md`). This file has the numbers for what stands round it.

## The shell

| Part | Desktop | Phone |
|---|---|---|
| Sidebar | 232 to 280 wide, the deepest surface step, a hairline edge | A top bar (name, one action, Menu) and a sheet; or a bottom bar for three to five places |
| Navigation row | 32 to 36 tall, 2 to 4 apart, icon box 16 to 20 in one column | 44 tall |
| Section label in the nav | 12px, muted ink, 24 above and 8 below | The same, inside the sheet |
| Page header | Title (the place, not a greeting), the period or context under it, actions on the right | Title, then actions full width |
| Content | Fluid, up to about 1440, padding 24 to 32 | Padding 16, one column |
| Panels | Radius from the style (10 to 14 for most), padding 16 to 20, hairline border | Full width, the same padding |

The shell fills the viewport and the page is as long as its content. Never a narrow centred column, never a window floating on a gradient.

**One control height.** Every button, field, segmented control and tab on a screen shares one height (32 on a desktop tool, 44 on touch), and icons inside them one size. Mixed heights in one row are the quickest way an app looks assembled.

**Colour as light on a dark screen.** A dark product screen keeps its surfaces neutral steps (each about 4 to 8 lightness levels apart) and lets the brand colour arrive as light: one soft wash from the top edge behind the chrome, at low strength, declared as the screen's atmosphere. Never a coloured panel, never a glow around a number.

**A one-screen board.** A dashboard shown as a whole (a wall screen, a showcase, a cockpit) can be composed as one picture at a set artboard size and scaled to the viewport with a single unit (`--u: min(100vw / 1440, 100dvh / 900)`), letting its edge regions stretch into spare space so there are never empty bands. Such a board fails by size, not by collision: when the unit makes text smaller than 11px or a target smaller than 32px (most tablets in portrait), it switches to an ordinary reflowing layout.

**Phones.** A phone shows one view at a time: the list, then the record, then the filters as a sheet, each with a Back or Done in the same corner, Escape doing the same, and the scroll position of each view kept when you return. The rail becomes a bottom bar (the three to five places people go most) floating above the safe area, padding takes `env(safe-area-inset-*)`, and text fields are 16px so the page does not zoom.

## Choosing a chart

| The question | Draw | Not |
|---|---|---|
| How is it moving? | A line, the current period leading, the last period or the plan as a quiet dashed line | Bars for a long time series; an area that hides a second series |
| Which is biggest? | Horizontal bars, sorted, labelled at the end | A pie, a radar, vertical bars with rotated labels |
| What share of the whole? | One stacked bar, or a ranked list with thin bars and percentages | A pie with more than three slices; a donut with the total in the hole as decoration |
| Are we on target? | One progress bar with the target marked | A gauge |
| What is it right now? | The number, set large, with its unit and when it was read | A chart with one point |
| How are two things related? | A scatter with labelled outliers | Two lines on two axes |
| Where is it? | The place itself from above, or a map when distance is the point | A map as decoration |
| Is it inside its range? | `strips`: a wide trace over its own normal band, colour only outside it | A gauge, a red and green dot |
| What made it change? | `causes`: from, each cause as a step, to | Two totals and a percentage |
| Will we land it? | `cone`: the path so far, the likely end, how wide the guess is | A straight dashed line to the target |
| Where do we lose them? | `stream`: a flow that narrows, the worst step opened | A funnel of trapezoids |
| What runs when, and what slipped? | `lanes`: runs on a time line, the late part drawn past its end | A table of times |
| When are we full? | `days`: a field of days, each as full as it is | A line of occupancy |
| Who is unlike their usual? | `ranges`: now against each one's own range, strangest first | A league table |
| Does it last? | `cohorts`: each group followed from its start | One average |

A chart has a title that says what it shows, axes in the data mono and muted ink, gridlines only across, a reference line for the number that matters (a target, a limit, last year), the lead series in the accent and the rest quiet. It works without hover: the reading you need is on the chart. Hover and the arrow keys add detail.

**Cut the chart to its argument.** When a chart makes one point (we beat last month, this one is the outlier), keep only what makes it: the bars or line, the one number on the point that matters, and a caption that rides with it. Drop the axis numbers, legend and gridlines the point does not need. Annotate one thing, in the accent, with a thin leader to the exact point; the rest stays quiet.

**Small counts are objects, not charts.** Seven of ten glasses, twenty-one of thirty days: draw the ten glasses or the thirty ticks, the done ones filled and the rest as an empty track, with the count in words for screen readers. A bar of the same proportion says less.

**The chart can be the control.** A share bar whose segments are the filter buttons, a row of months you scrub across, a legend that toggles its series: where the chart and the control answer the same question, make them one thing.

In a Sauce style, the chart can belong to the world: a datasheet's chart is a scope trace on a graticule, a ledger's totals get a double rule, a field guide's area is a contour, a kiln's curve is a chart-recorder line with the cone marked. The world shows in the marks, never in decoration around them.

## Figures

- Label (13px, secondary ink), value (24 to 32, the text family or the data mono, tabular), comparison (12px, muted, the delta in secondary or a toned status colour).
- A delta is coloured only when up or down is clearly good or bad for this figure (energy cost going down is good). Otherwise it stays neutral.
- Three to five figures in a row; joined into one strip with hairlines between them rather than five floating cards.
- **The lead figure is set like a headline.** When a figure leads, the one number a screen is about sits at 56 to 120px in a light or regular weight with tight tracking (-0.02 to -0.04em), and its unit beside it at a third to a fifth of that size, lighter and in a quieter ink (`82` large, `kg` small). The other figures stay at the row size, so the lead is unmistakable. When a sentence leads, the figure in it stays at the sentence's size: one of the two is the largest thing, never both.
- Split a ratio so the part you are reading leads: `191 / 192`, the total in a quieter ink. Thousands get a thin space or the locale's separator, never a guess.
- Round to what matters: `$1,204`, not `$1,204.37`, unless cents are the point. One format for each unit on the screen.

## Tables

- Text columns left, figure columns right, status and actions last.
- Headers 12px, muted, sentence case, sticky. The key column in the primary ink, the rest in secondary.
- One row height for the density; zebra stripes only if rows are very wide.
- Long values truncate with an ellipsis and show in full on hover, focus or tap.
- Selection is a checkbox column and a bar of actions that appears above the table; a selected row is a clear surface step with its key set bold. Never a coloured stripe on the leading edge. Hover is quieter still, a step most people only half notice.
- Empty: what will be here and the first action. Filtered to nothing: say what filter hides everything, and a way to clear it.
- On phones: a list of records (the key, two fields, the status), each opening the full record; or the table scrolls sideways with the key column fixed and an edge fade where more is hidden.

## Forms

- One column. Labels above, 13 to 14px, the field 40 to 44 tall (44 on touch), help text under the field in muted ink.
- Group related fields under a short heading; put the optional ones last or behind "More options".
- Validate on leaving a field and on submit; the error sits under the field in the bad tone with a fix, and focus moves to the first error.
- The primary action at the end, named for what it does ("Schedule firing"); cancel as a quiet link beside it.
- Destructive actions sit apart, name the consequence, and undo where they can. Type-to-confirm only when nothing can bring it back.

## Motion in the app

- **The first load is the only entrance.** The frame settles first (shell, nav, panel edges in the first 0.3s, 30 to 40ms apart), then the lead (the main figure counts up, the main chart draws left to right), then the supporting panels. All of it done within about 1.5s, cancelled the moment the person acts, and never again on that visit. Each piece has a role and the roles keep their order: structure, then the lead, then support.
- **Name the curves and keep to them.** One curve for things arriving (a strong ease-out, such as `cubic-bezier(.16,1,.3,1)`), one for things moving between two places (`.65,0,.35,1`), and a spring only for small confirmations. Colour and hover changes take 120 to 160ms, panels and menus 200 to 240ms, a figure changing in place 400 to 800ms.
- **Change from where it is.** When a value, a bar or a panel changes, the transition starts from what is painted now, not from its old target, so fast clicks stay smooth instead of jumping. Swap a caption while it is invisible: fade out, change the words, fade in.
- **Layouts never jump.** An accordion, a tab set or a filter that changes what is shown keeps the total height (or reserves it), so the rest of the page stays still under the pointer.
- **Live numbers roll.** A figure that updates while you watch rolls its digits or counts to the new value with tabular figures, so the width never twitches. Only live things move; when nothing changes, nothing moves, and no loop runs after its job is done.
- **Hover is for pointers.** Hover tones and lifts sit inside `@media (hover: hover)`, so a tap never leaves a card stuck in its hover state.
- Under reduced motion: no entrance, no rolling digits, values change at once, the live dot holds still.

## Feedback

- Every action answers within 100ms where it happened: the button presses, the row marks, the field confirms.
- A result the person cannot see from where they stand gets a short note at the edge (a toast) that says what changed and how much ("3 firings moved to Tuesday"), with Undo when the change can be undone. It leaves on its own after a few seconds and never covers the action that caused it.
- A removed item leaves visibly (it fades and shrinks, or slides out), and the items after it close the gap with a short move, so the eye sees where things went.
- Saving, sending and searching show their progress in the control that started them (the button fills, the list dims and comes back), not in a page-wide spinner.

## States checklist

Render each once before calling a screen done:

- [ ] First use: empty, with what will be here and the first action
- [ ] Loading: a skeleton shaped like the content, inside `aria-busy="true"`; a delay before it shows (about 300ms) so fast loads do not flash
- [ ] Partial: some panels loaded, one failed; the rest still work
- [ ] Error: what happened, what was kept, a retry or the next step
- [ ] Offline or stale: when the data is from, quietly, beside the title
- [ ] No permission: what the screen is and who can grant access
- [ ] One row, and a thousand rows (pagination or virtual scroll, the header still sticky)
- [ ] The longest real name, the largest real number, a zero and a negative in every figure

## The signature in an app

One small mark from the product's world, used where its meaning lives and nowhere else: the status column, the live reading, the nav item for the thing that is running, the favicon. It earns its place by carrying information (queued, firing, done) better than a word alone. If it is only decoration, it is not the signature.
