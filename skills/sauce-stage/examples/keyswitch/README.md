# Keyswitch

Three keys of a hot-swap keyboard; the middle switch comes apart as you scroll. Serve the repository root and open `/skills/sauce-stage/examples/keyswitch/index.html`.

## switch.js

`buildKeyboard(kit)` builds the model in millimetres, y up, with proportions from a common MX-style switch on a 19.05 mm key pitch (`KEY_PITCH`).

- **The frame that stays put:** the plate with one 14 mm square cut-out per switch and a screw at each corner, the PCB under it, and the two neighbouring switches assembled (bottom housing, top housing, keycap).
- **The switch that comes apart:** the bottom housing with its locating post and two pins; the contact leaves (a long leaf with a contact point and a short springy one); the spring; the stem (body, slider rails, and the cross the keycap sits on); the top housing with its light window; and the sculpted keycap with its stem socket underneath.

`SHOTS` is the camera script: where the camera is at each point of the scroll track (`at` from 0 to 1), how far the switch has come apart (`explode`), and which side the chapter text sits on.

## index.html

- **Header:** a machined nameplate bar. Its readout reports the real state of the stage, only when it changes. The theme control is a keycap with a per-key LED, off in light and lit in dark.
- **Phone menu:** a parts tray that slides up.
- **Scrollbar:** a carriage on its rail.
- **Footer:** the nameplate and what is in the box.
- **Poster mode** (`?poster` in the address): only the object, on a transparent page, for capturing the fallback images (`poster-light.webp`, `poster-dark.webp`).
