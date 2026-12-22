#!/usr/bin/env python3
"""Prepare generated images for the web: real transparency, dark twins, sizes, dimensions.

  python3 sauce_art.py print  SRC... --out DIR [--paper auto|#hex] [--dark FILTER|same|none] [--widths 800,1600]
  python3 sauce_art.py cutout SRC... --out DIR [--bg auto|#hex] [--dark FILTER|same|none] [--trim] [--pad 24]
  python3 sauce_art.py photo  SRC... --out DIR [--widths 800,1600] [--quality 80] [--ground #hex]
  python3 sauce_art.py share  SRC... --out DIR [--size 1200x630] [--focus 0.5,0.5]
  python3 sauce_art.py cells  SRC... --out DIR --grid 2x2 [--paper auto|#hex] [--search .12]
  python3 sauce_art.py check  DIR

print   Art printed on a paper colour (riso plates, engravings, any illustration on a ground).
        The paper is taken out of the file with "colour to alpha", so the art sits on the page's
        own stock with no box around it and no mix-blend-mode. iPhone Safari skips blend modes,
        which is why a white-backed print shows as a white rectangle there.
        <name>.webp       light stock: ink with real alpha
        <name>-dark.webp  dark stock: the print run through FILTER (a CSS filter string, default
                          "invert(1) hue-rotate(180deg) contrast(1.15) brightness(.92)", which keeps
                          hues and flips light for dark), then colour to alpha against black.
                          "same" reuses the light file's colours; "none" makes no twin.
cutout  Logos, icons, objects. Keeps native alpha when the PNG has it (Codex often returns it),
        otherwise takes the background colour out. --mode alpha (default) suits flat marks and
        ink; --mode flood suits solid objects (a product, a 3D part, a packet) whose light parts
        must stay opaque: only ground connected to the image edges is removed. --trim crops.
photo   Opaque images (photographs, direction comps). WebP at each width. --ground reports how much of
        the picture's edge already matches the page ground, so a hero meant to melt in does not sit in a box.
share   Cover-crops to a social card size and saves JPEG.
cells   Cuts a sheet generated as a planned grid of cells (four paints of one object, nine prints) into
        one PNG per cell, read left to right and top to bottom, cut at the quietest line near each
        planned gutter. The cells go to the next command (print, cutout, photo) like any source.
check   Verifies a folder: every file listed in dimensions.json exists with the right size, no
        image is missing from it, and no transparent file still has opaque paper at its edges.

Every command writes or updates DIR/dimensions.json ({file: [width, height]}) so markup can
declare width and height on every image, and prints a ready <img> snippet.
"""
import argparse, json, math, os, re, sys
from pathlib import Path
import numpy as np
from PIL import Image

CUT = 10 / 255
DEFAULT_DARK = 'invert(1) hue-rotate(180deg) contrast(1.15) brightness(.92)'


def hex_rgb(h):
    h = h.strip().lstrip('#')
    if len(h) == 3:
        h = ''.join(c * 2 for c in h)
    return np.array([int(h[i:i + 2], 16) for i in (0, 2, 4)], dtype=np.float64) / 255


def load(path):
    """Returns (rgb float 0..1, alpha float 0..1 or None)."""
    im = Image.open(path)
    if im.mode in ('RGBA', 'LA', 'P', 'PA'):
        rgba = np.asarray(im.convert('RGBA'), dtype=np.float64) / 255
        a = rgba[..., 3]
        if a.min() < 0.98:
            return rgba[..., :3], a
        return rgba[..., :3], None
    return np.asarray(im.convert('RGB'), dtype=np.float64) / 255, None


def border(a, frac=0.04):
    h, w = a.shape[:2]
    k = max(4, int(min(h, w) * frac))
    return np.concatenate([a[:k].reshape(-1, 3), a[-k:].reshape(-1, 3),
                           a[:, :k].reshape(-1, 3), a[:, -k:].reshape(-1, 3)])


def estimate_paper(a):
    """The paper is the bright, common colour around the edges."""
    b = border(a)
    lum = b @ np.array([.2126, .7152, .0722])
    top = b[lum >= np.quantile(lum, .5)]
    return np.median(top, axis=0)


def to_alpha(p, ground):
    """Colour to alpha against white (1) or black (0): least opacity that rebuilds p over the ground."""
    a = (1 - p).max(axis=2) if ground == 1 else p.max(axis=2)
    a = np.where(a < CUT, 0, a)
    safe = np.where(a > 0, a, 1)[..., None]
    c = np.clip(1 - (1 - p) / safe, 0, 1) if ground == 1 else np.clip(p / safe, 0, 1)
    c[a == 0] = ground
    return np.dstack([c, a])


def flood_cut(p, bg, tol=.12, soft=.035):
    """Take out only the background that is connected to the image edges.

    For solid objects on a plain ground (a product, a 3D part, a packet): colour to alpha would
    make every light part of the object see-through, so instead the ground is found by flooding
    in from the border, and only its anti-aliased fringe gets partial alpha."""
    from PIL import ImageDraw
    d = np.abs(p - bg).max(axis=2)
    cand = (d < tol).astype(np.uint8) * 255
    h, w = cand.shape
    m = Image.fromarray(np.pad(cand, 1, constant_values=255), 'L').copy()
    ImageDraw.floodfill(m, (0, 0), 128, thresh=0)
    ground = (np.array(m)[1:-1, 1:-1] == 128)
    a = np.ones((h, w))
    a[ground] = np.clip((d[ground] - soft) / (tol - soft), 0, 1)
    safe = np.where(a > 0, a, 1)[..., None]
    c = np.clip(bg + (p - bg) / safe, 0, 1)
    c[a == 0] = bg
    return np.dstack([c, a])


def css_filter(p, spec):
    """Apply a CSS filter chain (invert, hue-rotate, contrast, brightness, saturate, grayscale)."""
    for fn, arg in re.findall(r'([a-z-]+)\(([^)]*)\)', spec):
        v = arg.strip()
        num = float(re.sub(r'(deg|%)$', '', v)) / (100 if v.endswith('%') else 1) if v else 1.0
        if fn == 'invert':
            p = p * (1 - num) + (1 - p) * num
        elif fn == 'hue-rotate':
            t = math.radians(num); c, s = math.cos(t), math.sin(t)
            m = np.array([[.213 + c * .787 - s * .213, .715 - c * .715 - s * .715, .072 - c * .072 + s * .928],
                          [.213 - c * .213 + s * .143, .715 + c * .285 + s * .140, .072 - c * .072 - s * .283],
                          [.213 - c * .213 - s * .787, .715 - c * .715 + s * .715, .072 + c * .928 + s * .072]])
            p = p @ m.T
        elif fn == 'contrast':
            p = (p - .5) * num + .5
        elif fn == 'brightness':
            p = p * num
        elif fn == 'saturate':
            s = num
            m = np.array([[.213 + .787 * s, .715 - .715 * s, .072 - .072 * s],
                          [.213 - .213 * s, .715 + .285 * s, .072 - .072 * s],
                          [.213 - .213 * s, .715 - .715 * s, .072 + .928 * s]])
            p = p @ m.T
        elif fn == 'grayscale':
            g = (p @ np.array([.2126, .7152, .0722]))[..., None]
            p = p * (1 - num) + g * num
        else:
            sys.exit(f'unsupported filter function: {fn}')
        p = np.clip(p, 0, 1)
    return p


def to_image(arr):
    mode = 'RGBA' if arr.shape[2] == 4 else 'RGB'
    return Image.fromarray(np.round(np.clip(arr, 0, 1) * 255).astype(np.uint8), mode)


def shrink(im, w):
    if im.width <= w:
        return im
    h = round(im.height * w / im.width)
    if im.mode == 'RGBA':
        return im.convert('RGBa').resize((w, h), Image.LANCZOS).convert('RGBA')
    return im.resize((w, h), Image.LANCZOS)


def save(im, path, quality):
    if im.mode == 'RGBA':
        im.save(path, 'WEBP', quality=quality, alpha_quality=70, method=6)
    else:
        im.save(path, 'WEBP', quality=quality, method=6)


def trim_box(alpha, pad):
    ys, xs = np.where(alpha > 8 / 255)
    if not len(xs):
        return None
    h, w = alpha.shape
    return (max(0, xs.min() - pad), max(0, ys.min() - pad), min(w, xs.max() + 1 + pad), min(h, ys.max() + 1 + pad))


class Dims:
    def __init__(self, out):
        self.path = out / 'dimensions.json'
        self.d = json.loads(self.path.read_text(encoding='utf-8')) if self.path.exists() else {}

    def add(self, path, im):
        self.d[path.name] = [im.width, im.height]

    def write(self):
        self.path.write_text(json.dumps(dict(sorted(self.d.items())), indent=1), encoding='utf-8')


def write_set(im, out, stem, widths, quality, dims, max_w):
    """Full size (capped at max_w) plus each smaller width. Returns [(file, w, h)]."""
    made = []
    full = shrink(im, max_w)
    p = out / f'{stem}.webp'
    save(full, p, quality); dims.add(p, full); made.append((p.name, full.width, full.height))
    for w in sorted(widths):
        if w < full.width:
            s = shrink(full, w)
            p = out / f'{stem}-{w}.webp'
            save(s, p, quality); dims.add(p, s); made.append((p.name, s.width, s.height))
    return made


def snippet(made, alt='', dark=None):
    full = made[0]
    srcset = ', '.join(f'{f} {w}w' for f, w, _ in sorted(made, key=lambda m: m[1]))
    tag = lambda m, s, cls: (f'<img class="{cls}" src="{m[0]}" srcset="{s}" sizes="(max-width: 760px) 92vw, 50vw" '
                             f'width="{m[1]}" height="{m[2]}" alt="{alt}" loading="lazy" decoding="async">')
    if not dark:
        return tag(full, srcset, 'art')
    dset = ', '.join(f'{f} {w}w' for f, w, _ in sorted(dark, key=lambda m: m[1]))
    return tag(full, srcset, 'art art-light') + '\n' + tag(dark[0], dset, 'art art-dark')


def edge_report(rgba, dark=False):
    """(paper_left, edge_ink): paper still opaque at the border, and how much of the border is ink.
    Paper is near white on a light-stock file and near black on a dark twin."""
    a = rgba[..., 3]
    k = max(2, int(min(a.shape) * .01))
    ring = np.concatenate([rgba[:k].reshape(-1, 4), rgba[-k:].reshape(-1, 4), rgba[:, :k].reshape(-1, 4), rgba[:, -k:].reshape(-1, 4)])
    opaque = ring[ring[:, 3] > .5]
    lum = opaque[:, :3] @ np.array([.2126, .7152, .0722]) if len(opaque) else np.array([])
    paper_left = float(((lum < .08) if dark else (lum > .9)).sum()) / len(ring)
    return paper_left, len(opaque) / len(ring)


def report_alpha(name, arr):
    clear = float((arr[..., 3] == 0).mean())
    paper_left, edge_ink = edge_report(arr, dark='-dark' in name)
    note = ''
    if paper_left > .02:
        note = '  FAIL: light paper is still opaque at the edges (wrong --paper/--bg?)'
    elif edge_ink > .15:
        note = f'  note: the art runs off the edge on {edge_ink:.0%} of the border; place it full-bleed or regenerate it floating'
    print(f'  {name}: {clear:.0%} fully clear{note}')


def cmd_print(a):
    out = Path(a.out); out.mkdir(parents=True, exist_ok=True); dims = Dims(out)
    for src in a.src:
        rgb, alpha = load(src)
        if alpha is not None:
            rgb = rgb * alpha[..., None] + (1 - alpha[..., None])
        paper = estimate_paper(rgb) if a.paper == 'auto' else hex_rgb(a.paper)
        white = np.clip(rgb / np.maximum(paper, 1e-3) * 1.015, 0, 1)
        stem = Path(src).stem
        light = to_alpha(white, 1)
        print(f'{stem}: paper #{"".join(f"{round(c * 255):02X}" for c in paper)}')
        report_alpha(stem + '.webp', light)
        made = write_set(to_image(light), out, stem, a.widths, a.quality, dims, a.max)
        dark_made = None
        if a.dark != 'none':
            if a.dark == 'same':
                darr = light
            else:
                darr = to_alpha(css_filter(white, a.dark or DEFAULT_DARK), 0)
            report_alpha(stem + '-dark.webp', darr)
            dark_made = write_set(to_image(darr), out, stem + '-dark', a.widths, a.quality, dims, a.max)
        print(snippet(made, dark=dark_made), '\n')
    dims.write()


def cmd_cutout(a):
    out = Path(a.out); out.mkdir(parents=True, exist_ok=True); dims = Dims(out)
    for src in a.src:
        rgb, alpha = load(src)
        stem = Path(src).stem
        if alpha is not None:
            arr = np.dstack([rgb, alpha]); how = 'native alpha'
        else:
            bg = estimate_paper(rgb) if a.bg == 'auto' else hex_rgb(a.bg)
            hexbg = '#' + ''.join(f'{round(c * 255):02X}' for c in bg)
            if a.mode == 'flood':
                arr = flood_cut(rgb, bg, a.tol); how = f'ground {hexbg} flooded in from the edges'
            else:
                white = np.clip(rgb / np.maximum(bg, 1e-3) * 1.01, 0, 1)
                arr = to_alpha(white, 1); how = f'background {hexbg}, colour to alpha'
        if a.trim:
            box = trim_box(arr[..., 3], a.pad)
            if box:
                l, t, r, b = box; arr = arr[t:b, l:r]
        print(f'{stem}: {how}')
        report_alpha(stem, arr)
        im = to_image(arr)
        png = out / f'{stem}.png'; shrink(im, a.max).save(png, optimize=True); dims.add(png, shrink(im, a.max))
        made = write_set(im, out, stem, a.widths, a.quality, dims, a.max)
        dark_made = None
        if a.dark not in ('none', 'same'):
            d = np.dstack([css_filter(arr[..., :3], a.dark), arr[..., 3]])
            dark_made = write_set(to_image(d), out, stem + '-dark', a.widths, a.quality, dims, a.max)
        print(snippet(made, dark=dark_made), '\n')
    dims.write()


def ground_report(name, rgb, ground):
    gap = np.abs(border(rgb, .02) - hex_rgb(ground)).max(axis=1)
    near = float((gap < .06).mean())
    if near < .5:
        print(f'  note: {name} meets the page in a box: only {near:.0%} of its edge is within reach of {ground}; brief its edges in the ground colour and regenerate, or frame it on purpose')
    else:
        print(f'  {name}: {near:.0%} of its edge melts into {ground}')


def cmd_photo(a):
    out = Path(a.out); out.mkdir(parents=True, exist_ok=True); dims = Dims(out)
    for src in a.src:
        im = Image.open(src).convert('RGB')
        if a.ground:
            ground_report(Path(src).name, np.asarray(im, dtype=np.float64) / 255, a.ground)
        made = write_set(im, out, Path(src).stem, a.widths, a.quality, dims, a.max)
        print(snippet(made), '\n')
    dims.write()


def cmd_share(a):
    out = Path(a.out); out.mkdir(parents=True, exist_ok=True); dims = Dims(out)
    W, H = (int(x) for x in a.size.lower().split('x'))
    fx, fy = (float(x) for x in a.focus.split(','))
    for src in a.src:
        im = Image.open(src).convert('RGB')
        s = max(W / im.width, H / im.height)
        im = im.resize((math.ceil(im.width * s), math.ceil(im.height * s)), Image.LANCZOS)
        l = round((im.width - W) * fx); t = round((im.height - H) * fy)
        im = im.crop((l, t, l + W, t + H))
        p = out / f'{Path(src).stem}.jpg'
        im.save(p, 'JPEG', quality=86, optimize=True, progressive=True); dims.add(p, im)
        print(f'{p.name} {W}x{H}')
    dims.write()


def cut_lines(ink, parts, search):
    n = len(ink)
    cuts = [0]
    for k in range(1, parts):
        aim = round(n * k / parts)
        lo, hi = max(cuts[-1] + 1, aim - round(n * search)), min(n - 1, aim + round(n * search))
        window = ink[lo:hi + 1]
        quiet = np.flatnonzero(window <= window.min() + 1e-3) + lo
        runs = np.split(quiet, np.flatnonzero(np.diff(quiet) > 1) + 1)
        middles = np.array([(run[0] + run[-1]) // 2 for run in runs])
        cuts.append(int(middles[np.argmin(np.abs(middles - aim))]))
    cuts.append(n)
    return cuts


def cmd_cells(a):
    out = Path(a.out); out.mkdir(parents=True, exist_ok=True)
    cols, rows = (int(x) for x in a.grid.lower().split('x'))
    for src in a.src:
        rgb, _ = load(src)
        paper = estimate_paper(rgb) if a.paper == 'auto' else hex_rgb(a.paper)
        ink = np.abs(rgb - paper).max(axis=2) > .08
        xs = cut_lines(ink.mean(axis=0), cols, a.search)
        ys = cut_lines(ink.mean(axis=1), rows, a.search)
        full = Image.open(src)
        n = 0
        for r in range(rows):
            for c in range(cols):
                n += 1
                cell = full.crop((xs[c], ys[r], xs[c + 1], ys[r + 1]))
                p = out / f'{Path(src).stem}-{n}.png'
                cell.save(p)
                print(f'{p.name} {cell.width}x{cell.height}')
        sizes = [xs[i + 1] - xs[i] for i in range(cols)] + [ys[i + 1] - ys[i] for i in range(rows)]
        if max(sizes[:cols]) > 1.25 * min(sizes[:cols]) or max(sizes[cols:]) > 1.25 * min(sizes[cols:]):
            print(f'  note: the cells of {Path(src).name} are uneven; look at them, and regenerate the sheet if a subject was cut')


def cmd_check(a):
    out = Path(a.dir); bad = 0
    dp = out / 'dimensions.json'
    d = json.loads(dp.read_text(encoding='utf-8')) if dp.exists() else {}
    files = [f for f in sorted(out.iterdir()) if f.suffix.lower() in ('.webp', '.png', '.jpg', '.jpeg', '.avif')]
    for f in files:
        im = Image.open(f)
        if f.name not in d:
            print(f'MISSING from dimensions.json: {f.name}'); bad += 1
        elif d[f.name] != [im.width, im.height]:
            print(f'WRONG size in dimensions.json: {f.name} is {im.width}x{im.height}'); bad += 1
        if im.mode in ('RGBA', 'LA') or 'transparency' in im.info:
            rgba = np.asarray(im.convert('RGBA'), dtype=np.float64) / 255
            paper_left, edge_ink = edge_report(rgba, dark='-dark' in f.stem)
            if paper_left > .02:
                print(f'PAPER LEFT IN (shows as a box where blend modes are skipped): {f.name}'); bad += 1
            elif edge_ink > .15:
                print(f'note: runs off the edge ({edge_ink:.0%} of the border is ink): {f.name}')
    for name in d:
        if not (out / name).exists():
            print(f'LISTED but missing: {name}'); bad += 1
    print(f'{len(files)} files checked, {bad} problem(s)')
    return 1 if bad else 0


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    sub = ap.add_subparsers(dest='cmd', required=True)
    widths = lambda s: [int(x) for x in s.split(',') if x]
    for name, fn in (('print', cmd_print), ('cutout', cmd_cutout), ('logo', cmd_cutout), ('photo', cmd_photo), ('share', cmd_share)):
        p = sub.add_parser(name); p.set_defaults(fn=fn)
        p.add_argument('src', nargs='+'); p.add_argument('--out', required=True)
        p.add_argument('--quality', type=int, default=82)
        p.add_argument('--max', type=int, default=2400, help='cap on the full-size width')
        p.add_argument('--widths', type=widths, default=[800, 1600] if name in ('print', 'photo') else [256, 512])
        if name == 'print':
            p.add_argument('--paper', default='auto')
            p.add_argument('--dark', default=DEFAULT_DARK)
        if name in ('cutout', 'logo'):
            p.add_argument('--bg', default='auto')
            p.add_argument('--dark', default='none')
            p.add_argument('--trim', action='store_true', default=(name == 'logo'))
            p.add_argument('--mode', choices=('alpha', 'flood'), default='alpha',
                           help='alpha: colour to alpha (flat marks, ink). flood: solid objects; light parts stay opaque')
            p.add_argument('--tol', type=float, default=.12, help='flood: how far from the ground colour still counts as ground')
            p.add_argument('--pad', type=int, default=24)
        if name == 'photo':
            p.add_argument('--ground', help='the page ground as #hex: reports whether the picture\'s edges melt into it')
        if name == 'share':
            p.add_argument('--size', default='1200x630')
            p.add_argument('--focus', default='0.5,0.5', help='x,y from 0 to 1: where to keep when cropping')
    g = sub.add_parser('cells'); g.set_defaults(fn=cmd_cells)
    g.add_argument('src', nargs='+'); g.add_argument('--out', required=True)
    g.add_argument('--grid', required=True, help='columns x rows, as planned in the prompt: 2x2, 3x3, 4x1')
    g.add_argument('--paper', default='auto', help='the gutter colour; auto reads it from the edges')
    g.add_argument('--search', type=float, default=.12, help='how far either side of a planned gutter to look for the cut, as a share of the sheet')
    c = sub.add_parser('check'); c.add_argument('dir'); c.set_defaults(fn=cmd_check)
    a = ap.parse_args()
    return a.fn(a)


if __name__ == '__main__':
    import signal
    if hasattr(signal, 'SIGPIPE'):
        signal.signal(signal.SIGPIPE, signal.SIG_DFL)
    sys.exit(main() or 0)
