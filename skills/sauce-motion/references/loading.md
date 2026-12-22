# Loading screens

Only where there is a real wait or a brand moment worth a second: a 3D stage or large assets loading, a first visit to a site whose concept starts with a ritual (the press inking up). Never to hide a fast page.

- Appear only if loading takes longer than about 350ms; once shown, stay at least 900ms (no strobe); never longer than 4s; skip on later visits in the session.
- Show progress honestly (an ink bar filling while assets load), in the style's world, and leave with a move that hands over to the first screen (a wipe up, a sheet feeding out).
- Never block reading: the page underneath is ready to scroll the moment the screen leaves.
- A loader worth its second tells a short story with a turn: the waiting shape becomes the brand mark (the ink spot becomes the logo, the eye closes into the star), and that same mark is the favicon. Its phases are scored and overlap (each starts partway into the last), it skips on any key or tap, and the first screen starts arriving partway through its exit, not after it.
- No flash of the wrong colour: a cover in the page's ground is in the HTML before first paint and leaves only when the loader has drawn its first frame. Its clock runs on frame time capped at 0.1s, so a tab in the background never skips the show.

`loader()` implements all of it.
