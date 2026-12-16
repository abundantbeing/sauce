# Proof sheet

A proof sheet is for an existing screen whose owner wants a review or a handoff, not a reskin. It shows what should survive, what needs to change and what still needs to be checked. It does not change the product or stand in for the final critique.

## Read the screen

1. Name one surface and the job the person comes there to do. Follow the real route through its components and shared styles. A demo, draft or similarly named token does not establish how the live product works.
2. Read at least the states implicated by the brief. If a concern is visual, capture it at the width and state where it happens. A static image is enough to observe spacing or order, not to prove missing keyboard support, exact token values or an absent state.
3. Put decisions in three groups: **Keep** for a product decision worth protecting, **Change** for a verified problem, and **Unverified** for an observation that still needs a check. Record the source, route or component and, where relevant, the viewport and interaction state. Name the user consequence, smallest useful next move and a check the receiving agent could run.
4. For a supplied visual reference, record the useful relationship in your own words, then show how the product could express it with its own type, colours and assets. Do not copy brand marks, code or artwork. Label visual estimates as inferred unless the person supplied the source values or you measured the live source.
5. Try to knock down every Change before it goes on the sheet. Open its source again and drop it when the evidence is not exact, when no rule or job of the screen makes it wrong, when the product says the opposite somewhere else, when it guesses at what the owner meant, or when another finding already covers it. What is left is the sheet.
6. Show the strongest decisions first. A proof sheet is not a ticket dump: three Changes at most, three Keeps at most and six Unverified, the same top three the critique fix loop works from. If no issue survives, leave Change empty. Only implement changes when the request calls for edits.

## Make it portable

Use the [Kiln Log example](../examples/kiln.proof.json) as the input shape. The manifest needs a version of 1, title, scope and one to twelve findings, no more than three of them Change and three Keep. Each finding has a unique label, a status, a basis (`Rendered`, `Source` or `Inferred`), a location, an observation, a next move, and a check. An inferred finding cannot claim a Keep or Change decision.

Before adding screenshots, review them for real names, session information, internal URLs and anything else that should not travel. Copy only the approved PNG, JPEG or WebP evidence into `captures/` beside the manifest. An optional screenshot field has a relative file path, useful alt text, and the capture's pixel width and height. The renderer refuses remote or absolute images and files that resolve outside the capture directory. It does not redact screenshots for you.

```bash
node scripts/proof-sheet.mjs examples/kiln.proof.json /tmp/kiln-proof.html
```

Run it from the `sauce-reduce` folder, or use absolute paths. Write to a new HTML filename. The sheet includes any screenshots you supplied and opens offline without the manifest, original paths or a server. Send it alone for review. For edits, hand over the manifest and its capture directory together. If no browser or captures are available, report the source evidence and the remaining visual checks separately.
