# darkroom

**Prints developing under the safelight.** In a darkroom the work appears slowly out of white paper in the developer tray, under red light, and the picks are circled in grease pencil on the contact sheet. This style is that room. Dark by default; "lights on" is the light theme, the finished print on white fibre paper. The photographs are everything; the type is quiet and exact.

![sample](sample.webp)

## Fits

Photographers, filmmakers, creative studios, design agencies, art directors, illustrators, architects' portfolios, galleries. Any portfolio where the work is images.

Does not fit: products, services that sell on information, anything without strong imagery.

## What it replaces

The portfolio template: a masonry grid with hover zoom and overlaid titles, a full-screen slideshow with arrows, a script signature logo, "Capturing moments that matter", film grain over the whole site. Here the work is shown at one honest size in contact-sheet strips, chosen frames are circled by hand, and an image earns its full size when the visitor asks for it.

## Palette

| Role | Dark (darkroom, default) | Light (lights on) | Use |
|---|---|---|---|
| `--bg` | #0E0B0A | #F4F1EC | the room / fibre paper |
| `--bg-2`, `--bg-3` | #171210, #221A17 | #E9E5DE, #DBD5CB | tone steps |
| `--ink` | #EFE7E1 | #141110 | text |
| `--accent` | #E5341D | #D9261C | safelight red: grease pencil, active state, marks |
| `--accent-ink` | #FF6A55 | #B81E15 | red as text, rarely |

The style ignores the system light preference on purpose: the darkroom is dark. `data-theme="light"` turns the lights on.

## Type

- **Display and text:** Familjen Grotesk. Headlines at moderate size, tight tracking; the studio name may be large once.
- **Data:** Spline Sans Mono for real file data only: frame or file number, year, client, camera and film when the photographer wants it. Never as section labels.
- Captions are small and factual: what, where, when, for whom.

## Layout

- **Hero:** one photograph, the strongest, at full width and nearly full height, with the studio name small in a corner and the discipline in one line. No headline over the photo.
- **Contact sheets:** projects are strips of frames at a consistent 3:2 crop (or the work's true ratio, one ratio per strip), tight gutters like film rebate. The picks are circled in red grease pencil (hand-drawn SVG strokes).
- **The print (project page):** one image at a time, large, with wide margins, the caption under it, the next frame beside or below. Text about the project is short and sits in a narrow column.
- **About:** a portrait, a short honest paragraph, clients as a plain list, a selected exhibitions or press list.
- Contact: an email address as a large link, and a short form.
- The footer is the darkroom door: lights-on switch, contact and social.

## Components

- Links are underlined text; the active frame or page gets a red grease-pencil circle or underline stroke.
- No buttons except the form submit and the theme switch (a pull-cord light switch drawn simply).
- No cards, no overlays on photographs, no hover darkening.

## Motion language

Chemical and patient: things develop rather than slide.

| Move | What it does |
|---|---|
| Develop in | Photographs appear from blank paper and come up through the tones, darkest first and highlights last, like a print in the tray: `sauce-motion/assets/develop.js` for the hero and the large prints (four to six seconds, the safelight red until it is done, the bath rippling under a press), about 1.6s for the frames on the contact sheet. Never a `brightness` fade on the whole picture, which brings the highlights up first. |
| Grease pencil | Circles and underlines draw on with a hand-drawn stroke, quick and slightly overshooting. |
| Enlarger | Opening a project: a brief white flash from the frame's position, then the large print develops in its place (View Transition from the frame to the print). |
| Agitation | The tiniest ripple on the developing image (optional WebGL), never on finished prints. |

Reduced motion: images appear without developing, circles are drawn, project pages switch instantly.

## Signature interaction

**The loupe.** Over a contact sheet, the cursor is a loupe that shows the frame under it at full resolution: the loupe reads its own large source (`data-zoom-src`, at least the magnification times the frame's width, times two for high-density screens), or draws the frame afresh at the zoomed size when it opens (`data-zoom-live`), never the small frame scaled up. The audit fails `zoom-res`. Clicking circles the frame in grease pencil and adds it to "your picks", which the visitor can send in the contact form ("I liked these five"). On touch: press and hold to look, tap to circle.

## Art direction

This style lives on the client's real photography. Generated images (`art-style.txt`, silver gelatin black-and-white) are only stand-ins for layout until the real work arrives, and must be labelled as such in the report. Generated art is fine for the 404 (an empty developer tray under red light) and the footer.

## Navigation

- **Header:** almost nothing, so the photographs lead. The photographer's name top left in the text face; Work, About, Contact top right; the current page underlined with a red grease-pencil stroke. No background over the hero photograph; once scrolled, a solid darkroom-black bar.
- **Theme control** (two-theme sites only): lights on and off, drawn as a pull-cord light switch: a short cord with a bead that drops when pulled.
- **Phone:** the name and "Menu". The menu is a contact strip: the projects as a horizontal strip of frames you can swipe, the text links under it, the email as a big link.

## Footer

The darkroom door. The email address as one large link, current availability in a sentence ("Booking commissions from March"), location or travel, a short client list, the active socials, the light switch again, the legal line. On phones: the email first, then availability, then the rest.

## Scrollbar

The page rail is a film strip with sprocket holes; the frame you are on is circled in red grease pencil (`skin: 'darkroom'`). Contact-sheet rows are horizontal strips with the same strip track under them, so a row of frames reads as film. Second type: `map`, for a long portfolio: the page as a contact sheet, the view circled in grease pencil. See `sauce-scrollbar`.

## Rules of this style

- Allowed here: dark by default, red as the only colour besides the work, mono for real frame data, a full-bleed hero photograph.
- Banned here: masonry grids, hover zoom with overlaid titles, slideshow arrows, script logos, fake film grain over everything, fake frame numbers, more than one hero image.
