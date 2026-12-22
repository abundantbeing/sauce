# Film a reduction

`reduce.mjs film` shows the reduction as it happens, on the page itself, from any before and after:

```bash
node scripts/reduce.mjs film work/original.html src/new.html --name "Kiln Log"
node scripts/reduce.mjs film http://localhost:3000/old http://localhost:3000/ --format square
```

1. **Tasting.** The tells are outlined in red on the before, one rule at a time, while the count climbs.
2. **Boiling off.** The marks and every word that does not survive rise and fade, and the colour drains from the page.
3. **Reducing.** An ember line sweeps down the screen. Behind it the new surfaces appear, every word that survives glides and resizes to its new place, and the count falls to the after's.
4. **After.** The new screen holds, with its count.

It works by capturing each page three ways (as it is, as text alone, and with its text taken out) and matching the words the two pages share, so nothing has to be authored by hand and the page underneath never changes. It writes to `<out>/plate/`:

- `<format>-film.mp4`: about 8 seconds at 30 frames a second (needs ffmpeg).
- `<format>-plate.png`: the still. Wide puts the two whole screens side by side, with the count under each and a line naming what boiled off. Square and tall meet at an ember seam.
- `<format>-tells.png` and `<format>-after.png`: the marked before and the finished after, for a thread.

Formats: `wide` (1920x1080, the count and the steps beside the screen; for a README, a site or a talk), `square` (1080, cropped from the left edge so a sidebar stays whole) and `tall` (1080x1350, cropped on the centre of the page; for phones). `--crop-x` moves the crop across the page. `--no-video` makes only the stills.

`reduce.mjs plate` does the same from the checks in `log.json` (its first and last), and adds `strip.png`: every pass in order with its count, so the reduction reads as a process. Label passes so they read: `--as 3-colour` shows as "Colour".
