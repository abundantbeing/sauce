# Real pictures: sourcing, licences and credits

A true picture of the client's world beats a drawing of it, and beats a generated picture wherever one honestly exists. Look for those first. Make what is missing. Draw only what no picture exists of.

## The order

1. **The client's own pictures**: the product, the place, the people, the work. An ordinary photograph of the real thing beats a beautiful photograph of something else. Ask for them, and look in the project before anything else.
2. **Real pictures from open collections**, when the subject itself is there (this harbour, that machine, the very plant), found through the inventory (`sauce/references/idea.md`), never through the category.
3. **Generated pictures** in the style (`scripts/sauce_gen.py`), briefed like a photographer's note, for everything the first two do not have.
4. **Drawn pictures of the subject itself**, in one flat graphic language and the palette's own colours.
5. **The style's own photographs**, only where a generic picture honestly fits, such as the sea for a house on the sea. They never stand in for a specific product, room, dish, person or screen.
6. **Type and colour alone**, done on purpose.

## Where to look

- **Museum and archive collections with open licences**: the Metropolitan Museum of Art's open access collection, the Art Institute of Chicago's public-domain images, the Smithsonian's open access images, the Library of Congress digital collections, and national archives.
- **Wikimedia Commons**: archival photographs, old maps, scans of prints and books, and places as they look now.
- **Openverse**: one search across openly licensed works from many sources. Filter for commercial use, then check each licence on the file's own page.

Search the inventory, not the category. A bakery does not search for "bakery", which finds other people's bakeries. It searches for its street in an old postcard, the map of its neighbourhood, the stone of its quay, the bread oven in an engraving, or a museum object of its kind. Use the pictures large and with intent: one archival photograph as the hero, an engraving enlarged into the page's motif, the real map of the street as the contact section.

## Licences

- **Public domain** (CC0 and the public-domain marks): no credit is required. Record the source anyway.
- **CC BY and CC BY-SA**: commercial use is allowed, with a credit that names the creator, the title, the licence and a link to the source. Share-alike means a derivative keeps the licence. A crop is fine; a heavy edit needs checking.
- **NC (non-commercial) and ND (no derivatives)**: not for a client site. Skip them. A collection's default licence is not the file's licence, so check the file.
- Keep a record for every picture used: title, creator, licence, source page and the date retrieved. The report lists them, and the credit line is generated from the record, never typed from memory.

## Honest use

A found picture shows the world around the client. It is never presented as the client's own product, room, dish, person or team. The test is plain: could a visitor take this picture for the client's own? If yes, change it or drop it.

Captions say what the picture is ("Harbour at Rotterdam, about 1920"). They do not say where it came from or what it is not.

## Credits

A credit that a licence requires sits small, in the footer's legal line, with its licence. Sauce adds no credit of its own (house rule 12). If the client or the designer wants a credit line, it goes where the licence needs it and nowhere louder.

## The set and its treatment

- Every picture fits the brief and its neighbours. The people in it are the client's people (a children's swim school shows children and the adults who teach them, never an adult swimming alone), the set shares a place, a light and a grade, and each picture has a job in its section. A picture with nothing to do with the ones around it, or one standing beside a section for no reason, goes, even when that leaves fewer.
- There is no number to reach. A page led by its type, a live board, a plan or a 3D object may need one picture or none. A page led by pictures needs one wherever a claim has to be seen to be believed: the thing, the detail that sets it apart, the people or the place. Icons are not pictures.
- Crop each row to one ratio. Treat the set one way: all in colour, or all in one grade. Do not wash a photograph with the brand colour.
- Every picture declares its width and height (`dimensions.json` from `sauce_art.py`) and an alt text.
- A photograph used as a plate gets the same post-processing as generated art, for sizes and WebP. It does not need transparency unless it sits on a coloured stock.

## When there is nothing

If no generator is set up, say so to the person before you build, and say what you will use instead: their own pictures, public-domain pictures of the subject's world, and drawings for the rest. If no honest picture exists, draw the subject (`drawn.md`). The report lists every found picture with its record and every drawn stand-in. Never pad a page with generic stock.
