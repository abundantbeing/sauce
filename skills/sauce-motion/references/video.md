# Moving pictures

A clip earns its place when the subject is a place or an object and a camera move says more than a still: a push into the product, an arc through a room, weather moving over a roof. It is never stock footage, a crowd, a drone over a beach or a clip that could sit on any page in the category; each style's banned list still holds. A clip made for this page, from this page's own picture, is the opposite of stock.

## The clip is made from the still

- **It starts on the still.** The first frame is the hero picture, exactly. The still is the poster, the phone's picture and the reduced-motion picture, so nothing ever cuts.
- **It ends somewhere useful.** On the next state (the room the next section is about, the product turned to its other face), or back on its first frame for a loop.
- **One camera move per clip.** A push, an arc, a rise or a slow pan, five to ten seconds, eased at both ends. Nothing in the frame reads as text, and nothing new appears that the still did not show.
- **Where it comes from.** A video generator when one is connected (`sauce-imagegen`, "Motion plates"), a render of the 3D stage (`sauce-stage`), or the client's own camera.

## Encoding

```bash
ffmpeg -i plate.mov -an -c:v libx264 -preset slow -crf 22 -pix_fmt yuv420p -movflags +faststart -vf scale=1920:-2 hero-1920.mp4
ffmpeg -i plate.mov -an -c:v libx264 -preset slow -crf 24 -pix_fmt yuv420p -movflags +faststart -vf scale=960:-2 hero-960.mp4
ffmpeg -i hero-1920.mp4 -frames:v 1 -q:v 3 hero-poster.jpg
```

- No audio track, `+faststart` so it plays while it loads, 6 to 12 seconds, 5 to 8MB at 1920 wide and 2 to 3MB at 960.
- The poster comes from the encoded file's own first frame, so the colours match when the clip takes over.
- A replaced clip gets a new file name; browsers keep the old one.

## Playing it

```html
<video class="plate" muted playsinline loop preload="none" poster="hero-poster.jpg" aria-hidden="true"></video>
```

- **Phones get the small file or the still.** Pick the source in script from the width before loading, and never let a phone fetch the 1920 file.
- **It loads when near and plays when seen.** Set `src` within about a screen of view, `play()` in view, `pause()` off screen and in a hidden tab (`sauce-speed`). iOS plays only a clip that is `muted` and `playsinline`.
- **It shows on its first presented frame.** Keep the still on top until `requestVideoFrameCallback` (or `playing`) reports a frame, then fade the still out over 200ms. A clip that shows before it has a frame flashes black.
- **The loop has no seam.** Use a clip whose last frame is its first, or fade the still back in over the last 300ms and out again after the restart. A camera move that ends and jumps back reads as a fault.
- **Reduced motion and data saving (`navigator.connection.saveData`) get the still**, and the video element never loads anything.

## Driven by scroll

- **Never set `currentTime` on scroll.** Seeking stalls and stutters, worst in Safari.
- **Up to about 120 frames: an image sequence.** Export the clip to stills (`ffmpeg -i hero-1920.mp4 -vf fps=24,scale=1280:-2 frames/%03d.avif`), load them as the stage nears, and draw the frame for the progress on a canvas. Each frame is 30 to 60KB; the first frame is the poster.
- **Longer clips: a frame cache.** Decode once with `VideoDecoder` (or play through muted and catch each frame with `requestVideoFrameCallback`) into `ImageBitmap`s, and keep only a window of 30 to 60 frames around the current one, fetched ahead in the direction of travel. Every frame held at 1280 by 720 is about 3.7MB, so a whole clip never sits in memory.
- **Draw only on change.** Smooth the progress with `damp` (tau 0.12), round it to a frame index, and draw only when the index changes; the canvas is the box's size at a pixel density of 1.5 at most, cover-fit on the picture's focus point (`sauce/references/hero-craft.md`, "One frame, one unit").
- **The last frame is held** as the pin lets go, read from the raw progress (recipes, "Pinned stage").

## Checking it

- A screenshot at load and one after the clip has started show the same picture where the still was.
- A phone run fetches only the small file, and a reduced-motion run fetches no video at all (the browser's network log).
- The frame rate holds while scrubbing on the slowed phone run (`sauce-speed/scripts/frames.mjs --phone`).
