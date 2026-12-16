# Recipe: Kiln Log

Tasted skills/sauce-reduce/examples/after.html on 2026-12-10 at 1440 x 900 and 390 x 844.

## Grounds by area

| Share | Ground |
|---|---|
| 43.5% | #F7F7F4 |
| 19.6% | #EEEFEB |
| 16.8% | #E3E5DF |
| 11.4% | #1F1B18 |
| 7.5% | picture |
| 0.8% | gradient |
| 0.3% | #2E2823 |
| 0.2% | #3D7768 |

## Inks by text set

| Share | Ink | On the main ground |
|---|---|---|
| 39.4% | #5D544C | 6.9:1 |
| 17.7% | #2A211B | 14.7:1 |
| 16.9% | #6C645C | 5.4:1 |
| 13.1% | #B6AA9C | 2.1:1 |
| 5.8% | #EFE6DA | 1.2:1 |
| 4.3% | #336557 | 6.2:1 |
| 1.6% | #F7F7F4 | 1.0:1 |
| 1.3% | #B6440F | 5.1:1 |

## Type by text set

| Share | Face | Size | Leading | Tracking | Weight | Case |
|---|---|---|---|---|---|---|
| 22.7% | Bricolage Grotesque | 15px | 1.5 | 0em | 400 | none |
| 12.2% | Bricolage Grotesque | 15px | 1.55 | 0em | 400 | none |
| 11% | Bricolage Grotesque | 14px | 1.5 | 0em | 400 | none |
| 8.9% | Bricolage Grotesque | 13px | 1.5 | 0em | 400 | none |
| 8.6% | Bricolage Grotesque | 15px | 1.5 | 0em | 500 | none |
| 6% | Bricolage Grotesque | 14px | normal | 0em | 400 | none |
| 5.1% | Bricolage Grotesque | 14px | 1.5 | 0em | 500 | none |
| 4.8% | Bricolage Grotesque | 18px | 1.2 | -0.01em | 600 | none |

Largest type: 20px at 1440, 30px on a phone; text sets at 16px on a phone.

Web fonts that loaded: Bricolage Grotesque.

## Corners, lines and depth

| Share of boxes | Corner |
|---|---|
| 21.4% | 0px |
| 21.4% | 12px |
| 14.3% | 9px |
| 14.3% | 50px |
| 14.3% | round |
| 7.1% | 7px |

| Share of line length | Line |
|---|---|
| 92.3% | 1px #3D7768 |
| 3.9% | 2px #FF8A2A |
| 3.9% | 2px #B6AA9C |

Shadows: none.

## Spacing

Most used: 12px, 8px, 10px, 20px, 22px, 18px, 6px, 16px, 4px, 28px.

## Motion

| Share | Transition |
|---|---|
| 100% | 140ms ease |

Running on load: breathe 3200ms linear, forever.

It answers prefers-reduced-motion.

## Proposed roles

A first reading, not the style. Keep the relationships; change any value the idea needs.

| Role | Value |
|---|---|
| `--bg` | #F7F7F4 |
| `--bg-2` | #EEEFEB |
| `--bg-3` | #E3E5DF |
| `--ink` | #2A211B |
| `--ink-2` | #5D544C |
| `--ink-3` | #6C645C |
| `--rule` | #3D7768 |
| `--rule-w` | 1px |
| `--accent` | #3D7768 |
| `--on-accent` | #F7F7F4 |
| `--accent-ink` | #3D7768 |
| `--f-display` | Bricolage Grotesque |
| `--f-text` | Bricolage Grotesque |
| `--display-weight` | 560 |
| `--display-case` | none |
| `--display-track` | -0.01em |
| `--lh-tight` | 1.2 |
| `--lh-text` | 1.5 |
| `--radius` | 0px |
| `--dur-2` | 140ms |
| `--ease-out` | ease |

- Bricolage Grotesque is one of the tasteful defaults the critique scan flags. Keep it only if it is the brand's real face; otherwise take type from the subject's world.
- --f-data was not measured; write it from the rest of the recipe.

## Write the style

Copy `sauce-styles/styles/_template/` to `styles/<name>/` and follow "Making a new style" in sauce-styles with this recipe open. Then:

```bash
node recipe.mjs check styles/<name>
node recipe.mjs board styles/<name> --taste skills/sauce-recipe/examples/kiln-log
```
