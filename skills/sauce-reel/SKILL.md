---
name: sauce-reel
description: Use when a finished website needs a showcase reel, launch video, portfolio clip or case-study film made from the real page - smooth 60 fps footage of the live site, a camera that pushes into the signature interaction, the phone layout in a phone frame, captions in the site's own type, music, an end card with the URL. Also use when a screen recording of a site looks choppy, soft or flat, or a client asks for "a video of the site" for socials, a pitch or Awwwards.
---

# Sauce reel

A Sauce site deserves a film that shows it the way a studio would: the real page, recorded so every frame of its
motion is captured, then edited with a virtual camera. Never a mock-up and never a screen recording with a jittery
cursor. Build the site first (`sauce`), verify it (`sauce-responsive`), then make the reel.

## The rig (`assets/rig`)

| File | Job |
|---|---|
| `launch.sh` | Headless Chrome for Testing at device scale 2, real GPU, muted, throwaway profile, CDP port (`CHROME`, `CDP_PORT`, default 9447, and `PROFILE`). Never the owner's own browser or profile; delete the profile folder when the film is done |
| `take.mjs` | Drives one take with trusted mouse, wheel and touch input; records a JPEG screencast and `take.json` (pointer path, marks). `VIEW=phone` records a 390 x 844 touch viewport |
| `cdp.mjs` | `open`, `eval`, `shot`, `close` for setup and checks |
| `frames2cfr.py` | Turns a capture into a constant 60 fps clip, frame i = the page at i/60 s; it keeps only the majority frame size, since a screencast can deliver a stale frame from before the viewport changed |

Write the takes in a `takes.mjs` beside `take.mjs` (`TAKES = { name: { setup(a), run(a) } }`; `setup` loads the
page and is not recorded, `run` is). The api: `sleep`, `mark`, `eval`, `rect(selector, textRegex)`, `move`,
`trace(fn, ms)`, `click`, `wheel(total, ms)`, `setMouse`.

**Why it is smooth:** `take.mjs` slows the page's clocks, timers, `requestAnimationFrame` and Web Animations by
`SLOW` (default 4) while it records and divides the timestamps back, so a screencast that delivers 10 to 20 frames
a second yields 60 fps of film time. Scroll-linked motion (`sauce-motion`, `sauce-stage` camera shots) plays at its
true speed because the wheel is driven slowly too. Device scale 2 keeps a 2x push sharp.

```bash
CHROME=/path/to/chrome bash assets/rig/launch.sh &
node assets/rig/cdp.mjs open "http://127.0.0.1:8770/" > out/target.txt
node assets/rig/take.mjs hero              # --dry rehearses without recording
VIEW=phone node assets/rig/take.mjs phone
python assets/rig/frames2cfr.py out/rec/hero public/scenes/hero.mp4
```

## The takes a site reel needs

1. **The hero load.** Fresh load with cache cleared, the full load sequence, the pointer still. This is the first
   shot; hold it.
2. **The signature interaction**, done by a person: the drag, the scrub, the tap that flies in. Two or three slow
   passes; the camera pushes into it.
3. **One scroll through the sections** with the wheel in eased bursts (`wheel(620, 2400)`, pause, again), so each
   section's entrance plays.
4. **The theme transition** if the site ships two themes.
5. **The phone** (`VIEW=phone`): the hero and the phone menu opening. The film stands it in a phone-shaped frame.

## The film (`assets/film/Reel.tsx`, `tl.json`)

Remotion 4. Everything is a pure function of the frame and every time lives in `tl.json` (seconds).

- **Takes** sit in `public/scenes/<take>.mp4` with their `<take>.json`. Footage is 2560 x 1440 (1280 x 720 at device scale 2), or 780 x 1688 for a phone take. Import each take's pointer path into `TAKES` at the top of `Reel.tsx` (`import hero from '../public/scenes/hero.json'`), and the film redraws the pointer crisp on top.

- **Camera keys** `{T, s, fx, fy, sx, sy}`: zoom (1 fills the frame with the 1280 x 720 page), the page point in
  footage pixels, and where it sits on screen. Eased, zoom in log space, one job per shot: push to what changes, hold,
  land. A shot with `"phone": true` shows a phone take upright in a phone-shaped frame, rising a little as it lands.
- **Captions** in the site's own display face (load it in `look.fonts`), 2 to 6 plain words, one per shot, rotating
  three voices (rise, track as the letter-spacing settles, wipe). Same copy rules as the site: no filler, no invented numbers.
- **Cuts** hide in a short blur and bloom tinted with the site's accent (`look.glow`).
- **End card**: the site's name in its own type, the URL, one true line. It creeps in about its centre while the
  music rings out.
- **Sound**: every reel gets its own music and recorded effects on the clicks and pushes. Never a track from
  another film; licensed effects stay out of the repo.
- **Render** `npx remotion render src/index.ts Reel out/reel.mp4 --crf=16`, then a 720p preview for phones and,
  for socials, a 1:1 or 9:16 crop of the same timeline (move the `sx, sy` targets, never squash).

## Rules

- The site is recorded as built: real content, real art, real scrollbars. Never stage a part of it in the film.
- No drop shadows on the frame or the cards (house rule 15); depth from scale, blur and light.
- Record against a local build or the client's staging URL, never someone's logged-in account.
- Test browsers are headless and muted; delete the recording profile afterwards.
- Check a contact sheet of the render, at the timings of each caption, before calling it done.
