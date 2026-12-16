# ledger

**The bound ledger.** Before spreadsheets, a firm's truth lived in a bound book of pale green columnar paper: ruled columns, entries in a careful hand, red ink for what is owed, a double rule under every total. This style builds the page from that book. Trust comes from the format itself: columns that add up, a running total that prints as you read, nothing decorative that could hide anything.

![sample](sample.webp)

## Fits

Accountants and bookkeepers, tax advisers, wealth managers, small banks and credit unions, law firms, notaries, insurance brokers, consultancies, any professional service that sells care and accuracy.

Does not fit: consumer lifestyle, entertainment, anything that should feel spontaneous.

## What it replaces

The professional-services template: a stock photo of a handshake or a glass skyline, navy and gold, a gavel or a pillar icon, "Your trusted partner in financial success", three service cards with icons, a testimonial carousel. Here the page is a ledger: services are accounts, fees are figures in columns, and the proof is in the totals.

## Palette

| Role | Light (ledger paper) | Dark (banker's green) | Use |
|---|---|---|---|
| `--bg` | #E8EFE3 | #10201A | pale green ledger paper / green baize at night |
| `--bg-2`, `--bg-3` | #DCE6D6, #CBD9C4 | #172A22, #20372D | tone steps for column bands and panels |
| `--ink` | #1E2A24 | #E7EFE6 | text and the heavy rules |
| `--rule-col` | #9DBB9A | #2E5240 | the faint green column rules |
| `--accent` | #B3261E | #D6B25E | red ink by day; the brass of the banker's lamp by night |
| `--red-ink` | #B3261E | #E0574F | the one red signal: an amount owed, a deadline, the active tab |

Red ink is a signal, never a block of text. Ink black on green paper carries everything else.

## Type

- **Display and text:** Spectral, an old-style serif drawn for the screen, at moderate sizes. Headlines are statements, not shouts.
- **Figures:** Courier Prime, the typewriter face of adding machines and statements, always tabular and right-aligned. Every number is real: fees, years, hours, response times.
- Section heads may carry a small-capitals account name ("Tax, personal"), which is real structure in a ledger, not an eyebrow.

## Layout

- **Hero:** the first page of the book. The firm's name set like a ledger's title page, one sentence of what it does, and a short "opening balance": three real figures in a ruled column (years in practice, clients served, the response time) with a double rule under them. The action: "Book a consultation".
- **Services are accounts:** each is a ledger page: a title, what it covers as entries, the fee as a figure in the right-hand column, a double-underlined total where a package sums.
- **Proof:** a register of results in columns (client type, matter, outcome), not a carousel.
- **People:** partners as signatures and short bios, photographed plainly.
- Columns and rules do the structure: faint green column rules on the paper, heavier ink rules for heads and totals.

## Components

- Buttons: square, ink fill with paper text; the main action may be red ink on paper with a 2px rule.
- Tables are the main component: generous rows, figures right-aligned, totals double-underlined (`border-bottom: 3px double`).
- Inputs: ruled lines like a form, labels in small capitals.

## Motion language

Measured and exact, like an adding machine: short, mechanical steps, nothing floaty.

| Move | What it does |
|---|---|
| Entries post | Rows arrive line by line, top to bottom, 60ms apart, like entries being written. |
| Figures tally | Real figures count up in Courier Prime and stop with a small typewriter "strike" (a 1px drop). |
| Total rules | The double rule under a total draws from right to left as the column completes. |
| Tab turn | Changing account (filtering services) slides the page like turning to a tabbed section. |

Reduced motion: entries and figures are shown, rules drawn.

## Signature interaction

**The tape.** An adding-machine tape runs alongside the page: as the visitor scrolls, each section's real figure prints onto the tape and the running total updates at its foot. On a pricing page the visitor ticks services and the tape adds them up, with the total double-underlined. On phones the tape becomes a slim strip above the bottom edge showing the running total.

## Art direction

Intaglio engravings like the vignettes on share certificates and bank notes (`art-style.txt`): fine line work in ledger green, one red detail. Subjects: the instruments of the trade and the client's world, never money clichés (an open ledger and a fountain pen, a desk lamp, a key and a seal, the client's building drawn as a certificate vignette). Commission: a hero vignette, one per service area, a 404 (an empty ledger page with a blotted entry), a footer bookend (the book closed with its ribbon). Post-process with `sauce_art.py print --paper "#E8EFE3"`.

## Navigation

- **Header:** index tabs. The firm's name on the left; the services as tabs along the top edge of the page (Tax, Accounts, Advisory, About), the current tab joined to the page below it with no rule between them, like a real index tab; "Book a consultation" on the right. Thin, on the paper, with the column rule visible under it.
- **Theme control** (two-theme sites only): the banker's lamp: a small lamp drawn in line whose shade lights in brass for the evening theme.
- **Phone:** name, "Book", "Menu". The menu is the book's index: the tabs stacked as large ruled rows with their page numbers removed, the phone number and the office hours.

## Footer

The closing balance. A heavy rule, then the firm's details set as a final ledger page: offices and hours in columns, phone and email, the professional registration numbers (licence, bar or CPA numbers, regulator), the privacy notice and terms; a double rule closes the page. On phones: contact first, then registrations.

## Scrollbar

The page rail is the adding-machine tape running down a ruled column (`skin: 'ledger'`), its torn edge at the foot of the paper; totals at each section are double rules that turn red-ink as you pass them, and the end is a final double rule. Statement tables and the register use the thin ink bar on green. Second type: `segments`, for a services page: each account closed with a double rule that turns red ink once read. See `sauce-scrollbar`.

## Rules of this style

- Allowed here: tables and rules everywhere, typewriter figures, small-capitals account names, a centred title page.
- Banned here: handshake and skyline stock photos, gavels, pillars, scales of justice, gold gradients, invented statistics, a figure that does not add up.
