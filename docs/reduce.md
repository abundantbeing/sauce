# Reduce

To reduce a sauce is to boil it down until it tastes of what went in. `sauce-reduce` does that to a screen that already exists: it measures every tell of a page nobody decided on, the loud ones and the tasteful defaults, decides how much to change (and says so when the answer is nothing), writes a five-line note to agree before any edit, then works in nine passes, words first, until the tells are gone and the product's own things show.

See [a studio dashboard before](https://abundantbeing.github.io/sauce/skills/sauce-reduce/examples/before.html) and [after](https://abundantbeing.github.io/sauce/skills/sauce-reduce/examples/after.html), from 134 tells to none.

```bash
node skills/sauce-reduce/scripts/reduce.mjs check http://localhost:3000/ --as 0-before --inventory "kiln,cone 6,glaze"
node skills/sauce-reduce/scripts/reduce.mjs save https://example.com work/original.html    # only have a link
node skills/sauce-reduce/scripts/reduce.mjs film before.html after.html --name "Kiln Log"   # the reduction as a film and stills, to post
```

The check is relative to a style: a heavy display weight or tracked capitals pass when the style uses them on purpose, and a page can declare its own choices with `<meta name="sauce-allow">`. It outlines each tell in red on a copy of the screenshot. The film plays the reduction on the page itself, from any before and after: the tells marked, boiled off, and an ember line sweeping down the screen while every word that survives glides into its new place, in wide, square or tall. Every Sauce build runs the same check before it is called done (house rule 20).
