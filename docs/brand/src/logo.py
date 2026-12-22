"""Draw the Sauce logo: the wordmark (light, dark, still and animated), the mark (the S with sauce
running off its tail, on black in a frame of ASCII dither) and the social card (the README header,
sauce-readme-ascii-still.svg, carried to 1280 x 640). The letters are Bricolage Grotesque ExtraBold
outlined to paths, so the SVGs need no font.

    pip install fonttools brotli uharfbuzz
    python3 docs/brand/src/logo.py skills/sauce-reduce/examples/fonts/bricolage-grotesque.woff2 docs/brand
"""
import json, math, os, re, sys
from outline import outline

FONT = sys.argv[1]
OUT = sys.argv[2]
os.makedirs(OUT, exist_ok=True)

AMBER, INK, PAPER = '#F2A541', '#1D1D1F', '#F3EFE7'
AXES = {'wght': 800, 'wdth': 100, 'opsz': 96}
K = 0.5523


def f(*v):
    return ' '.join(f'{x:.1f}'.rstrip('0').rstrip('.') for x in v)


def drip(cx, skirt=70, n=24, neckY=130, R=56, cy=246, top=-40, c1=.5, c2=.55, c3=1.0):
    """skirt clinging to whatever it hangs from -> a concave neck -> a round bulb"""
    L1, L2, L3 = (neckY - top) * c1, (cy - neckY) * c2, R * c3
    def side(s):
        return [(cx + s * skirt, top), (cx + s * skirt, top + L1 * .9), (cx + s * n, neckY - L1), (cx + s * n, neckY),
                (cx + s * n, neckY + L2), (cx + s * R, cy - L3), (cx + s * R, cy)]
    l, r = side(-1), side(1)
    return (f'M{f(*l[0])}C{f(*l[1])} {f(*l[2])} {f(*l[3])}C{f(*l[4])} {f(*l[5])} {f(*l[6])}'
            f'C{f(cx - R, cy + K * R)} {f(cx - K * R, cy + R)} {f(cx, cy + R)}C{f(cx + K * R, cy + R)} {f(cx + R, cy + K * R)} {f(*r[6])}'
            f'C{f(*r[5])} {f(*r[4])} {f(*r[3])}C{f(*r[2])} {f(*r[1])} {f(*r[0])}Z')


def points(d):
    """sampled points along an absolute SVG path"""
    import re
    toks = re.findall(r'[MLHVQCZ]|-?\d*\.?\d+(?:e-?\d+)?', d)
    i, cur, start, cmd, out = 0, (0.0, 0.0), (0.0, 0.0), None, []
    def bez(ps, n=48):
        for s_ in range(1, n + 1):
            t = s_ / n
            if len(ps) == 3:
                out.append(((1-t)**2*ps[0][0] + 2*(1-t)*t*ps[1][0] + t*t*ps[2][0], (1-t)**2*ps[0][1] + 2*(1-t)*t*ps[1][1] + t*t*ps[2][1]))
            else:
                out.append(((1-t)**3*ps[0][0] + 3*(1-t)**2*t*ps[1][0] + 3*(1-t)*t*t*ps[2][0] + t**3*ps[3][0],
                            (1-t)**3*ps[0][1] + 3*(1-t)**2*t*ps[1][1] + 3*(1-t)*t*t*ps[2][1] + t**3*ps[3][1]))
    while i < len(toks):
        if toks[i] in 'MLHVQCZ':
            cmd = toks[i]; i += 1
            if cmd == 'Z':
                cur = start; continue
        if cmd in 'ML':
            cur = (float(toks[i]), float(toks[i + 1])); i += 2
            if cmd == 'M': start = cur; cmd = 'L'
            out.append(cur)
        elif cmd == 'H': cur = (float(toks[i]), cur[1]); i += 1; out.append(cur)
        elif cmd == 'V': cur = (cur[0], float(toks[i])); i += 1; out.append(cur)
        elif cmd == 'Q':
            c = (float(toks[i]), float(toks[i + 1])); e_ = (float(toks[i + 2]), float(toks[i + 3])); i += 4; bez([cur, c, e_]); cur = e_
        elif cmd == 'C':
            c1 = (float(toks[i]), float(toks[i + 1])); c2 = (float(toks[i + 2]), float(toks[i + 3])); e_ = (float(toks[i + 4]), float(toks[i + 5])); i += 6; bez([cur, c1, c2, e_]); cur = e_
        else: i += 1
    return out


def lowest_x(d):
    """x of the lowest point of an absolute SVG path (M L H V Q C Z, as fontTools' SVGPathPen writes it)"""
    import re
    toks = re.findall(r'[MLHVQCZ]|-?\d*\.?\d+(?:e-?\d+)?', d)
    i, cur, start, best, cmd = 0, (0.0, 0.0), (0.0, 0.0), (-1e9, 0.0), None
    num = lambda: float(toks[i])
    def see(p):
        nonlocal best
        if p[1] > best[0]: best = (p[1], p[0])
    def bez(ps, n=48):
        for s in range(1, n + 1):
            t = s / n
            if len(ps) == 3:
                x = (1-t)**2*ps[0][0] + 2*(1-t)*t*ps[1][0] + t*t*ps[2][0]; y = (1-t)**2*ps[0][1] + 2*(1-t)*t*ps[1][1] + t*t*ps[2][1]
            else:
                x = (1-t)**3*ps[0][0] + 3*(1-t)**2*t*ps[1][0] + 3*(1-t)*t*t*ps[2][0] + t**3*ps[3][0]
                y = (1-t)**3*ps[0][1] + 3*(1-t)**2*t*ps[1][1] + 3*(1-t)*t*t*ps[2][1] + t**3*ps[3][1]
            see((x, y))
    while i < len(toks):
        if toks[i] in 'MLHVQCZ':
            cmd = toks[i]; i += 1
            if cmd == 'Z':
                cur = start; continue
        if cmd in 'ML':
            cur = (float(toks[i]), float(toks[i + 1])); i += 2
            if cmd == 'M': start = cur; cmd = 'L'
            see(cur)
        elif cmd == 'H':
            cur = (float(toks[i]), cur[1]); i += 1; see(cur)
        elif cmd == 'V':
            cur = (cur[0], float(toks[i])); i += 1; see(cur)
        elif cmd == 'Q':
            c = (float(toks[i]), float(toks[i + 1])); e_ = (float(toks[i + 2]), float(toks[i + 3])); i += 4
            bez([cur, c, e_]); cur = e_
        elif cmd == 'C':
            c1 = (float(toks[i]), float(toks[i + 1])); c2 = (float(toks[i + 2]), float(toks[i + 3])); e_ = (float(toks[i + 4]), float(toks[i + 5])); i += 6
            bez([cur, c1, c2, e_]); cur = e_
        else:
            i += 1
    return best[1]


word = outline(FONT, 'Sauce', AXES, tracking=-0.012)
S = word['glyphs'][0]
x0, y0, x1, y1 = S['box']
pts_S = points(S['d'])


def edge(x):
    """the S's bottom edge at x (the lowest outline point near x)"""
    ys = [p[1] for p in pts_S if abs(p[0] - x) < 3 and p[1] > -200]
    return max(ys)


def drip_on(cx, skirt=74, n=26, neck=116, R=55, foot=216):
    """a drip whose sides leave the S along its own edge, so the join is a fillet, not a corner;
    then a concave neck and a round bulb"""
    base = edge(cx)
    neckY, cy = base + neck, base + foot
    def start(sgn):
        x = cx + sgn * skirt
        y = edge(x) - 1.5
        y2 = edge(x - sgn * 6) - 1.5
        tx, ty = (x - sgn * 6) - x, y2 - y
        m = (tx * tx + ty * ty) ** .5
        return (x, y), (tx / m, ty / m)
    (lx, ly), (ltx, lty) = start(-1)
    (rx, ry), (rtx, rty) = start(1)
    L1l, L1r = (skirt - n) * .62, (skirt - n) * .62
    inside = min(ly, ry) - 60
    p = lambda *v: f(*v)
    return (f'M{p(lx, ly)}'
            f'C{p(lx + ltx * L1l, ly + lty * L1l)} {p(cx - n, ly + (neckY - ly) * .42)} {p(cx - n, neckY)}'
            f'C{p(cx - n, neckY + (cy - neckY) * .5)} {p(cx - R, cy - R * .72)} {p(cx - R, cy)}'
            f'C{p(cx - R, cy + K * R)} {p(cx - K * R, cy + R)} {p(cx, cy + R)}C{p(cx + K * R, cy + R)} {p(cx + R, cy + K * R)} {p(cx + R, cy)}'
            f'C{p(cx + R, cy - R * .72)} {p(cx + n, neckY + (cy - neckY) * .5)} {p(cx + n, neckY)}'
            f'C{p(cx + n, ry + (neckY - ry) * .42)} {p(rx + rtx * L1r, ry + rty * L1r)} {p(rx, ry)}'
            f'L{p(rx - 10, inside)}L{p(lx + 10, inside)}Z'), cy


TX = 232
S_DRIP, DRIP_CY = drip_on(TX)
DRIP = dict(R=55, cy=DRIP_CY)
FIT = ((1.0927691, 1.2374078, -54.7336, -3.3237), (1.1027223, 1.2693703, -70.5748, -3.7712),
       (1.0837021, 1.2374078, -43.5189, -3.3237), (1.0811188, 1.2374078, -39.8278, -3.3237))
rest = ''.join(f'<path transform="matrix({sx} 0 0 {sy} {tx} {ty})" d="{g["d"]}"/>' for (sx, sy, tx, ty), g in zip(FIT, word['glyphs'][1:]))
W = FIT[-1][0] * word['width'] + FIT[-1][2]
PAD = 24
TOP = y0 - 24
TOP_ANIM = TOP - 280
BOTTOM_STILL = DRIP['cy'] + DRIP['R'] + 20

LOOP = 5.2
REST = dict(n=26, neck=116, R=55, foot=216)
GATHER = dict(n=24, neck=150, R=60, foot=266)
PINCH = dict(n=9, neck=196, R=57, foot=306)
RECOIL = dict(n=24, neck=94, R=44, foot=160)
OVERSHOOT = dict(n=27, neck=124, R=56, foot=226)
DROP_R = PINCH['R']
DROP_CY = drip_on(TX, **PINCH)[1]
FLOOR = DROP_CY + DROP_R + 250
BOTTOM_ANIM = FLOOR + 34


def smil(attr, values, times, splines=None, **extra):
    """one SMIL animation on the shared loop; splines ease each interval, discrete holds each value"""
    timing = f' calcMode="spline" keySplines="{";".join(splines)}"' if splines else ' calcMode="discrete"'
    more = ''.join(f' {k}="{v}"' for k, v in extra.items())
    return (f'<animate attributeName="{attr}" dur="{LOOP}s" repeatCount="indefinite" '
            f'values="{";".join(str(v) for v in values)}" keyTimes="{";".join(str(t) for t in times)}"{timing}{more}/>')


def the_s_live(sauce=AMBER):
    """the S whose drip gathers, pinches and lets a drop go; the drop falls, stretches, lands and splashes.
    SMIL rather than CSS, because the drip changes shape; it runs inside an <img>, as on GitHub."""
    shapes = [drip_on(TX, **k)[0] for k in (REST, GATHER, PINCH, RECOIL, OVERSHOOT, REST, REST)]
    t_go, t_land = .64, .80
    drip = (f'<path d="{shapes[0]}" fill="{sauce}">'
            + smil('d', shapes, [0, .52, t_go, .642, .72, .84, 1],
                   ['.45 0 .55 1', '.5 0 .9 .6', '0 0 1 1', '.2 .8 .3 1', '.4 0 .4 1', '0 0 1 1'])
            + '</path>')
    end_cy = FLOOR - DROP_R * 1.12
    fall = (f'<g transform="translate({TX} {DROP_CY:.1f})">'
            f'<animateTransform attributeName="transform" type="translate" dur="{LOOP}s" repeatCount="indefinite" '
            f'values="{TX} {DROP_CY:.1f};{TX} {DROP_CY:.1f};{TX} {end_cy:.1f};{TX} {end_cy:.1f}" keyTimes="0;{t_go};{t_land};1" '
            f'calcMode="spline" keySplines="0 0 1 1;.3 .12 .7 .45;0 0 1 1"/>'
            f'<g><animateTransform attributeName="transform" type="scale" dur="{LOOP}s" repeatCount="indefinite" '
            f'values="1 1;1 1;.9 1.14;.9 1.14" keyTimes="0;{t_go};.75;1" calcMode="spline" keySplines="0 0 1 1;.3 0 .6 1;0 0 1 1"/>'
            f'<circle r="{DROP_R}" fill="{sauce}" opacity="0">{smil("opacity", [0, 1, 0], [0, t_go, t_land])}</circle></g></g>')
    R = DROP_R
    hit = [0, t_land - .0005, t_land, .95, 1]
    puddle = (f'<ellipse cx="{TX}" cy="{FLOOR - 4}" rx="0" ry="0" fill="{sauce}">'
              + smil('rx', [0, 0, R * 1.5, R * 2.1, 0], hit, ['0 0 1 1', '0 0 1 1', '.2 .7 .3 1', '0 0 1 1'])
              + smil('ry', [0, 0, R * .42, R * .1, 0], hit, ['0 0 1 1', '0 0 1 1', '.2 .7 .3 1', '0 0 1 1'])
              + smil('opacity', [0, 0, 1, 0, 0], hit, ['0 0 1 1', '0 0 1 1', '.5 0 .8 1', '0 0 1 1'])
              + '</ellipse>')
    ring = (f'<ellipse cx="{TX}" cy="{FLOOR - 4}" rx="0" ry="0" fill="none" stroke="{sauce}" stroke-width="8">'
            + smil('rx', [0, 0, R * .9, R * 3.4, 0], hit, ['0 0 1 1', '0 0 1 1', '.15 .6 .3 1', '0 0 1 1'])
            + smil('ry', [0, 0, R * .25, R * .6, 0], hit, ['0 0 1 1', '0 0 1 1', '.15 .6 .3 1', '0 0 1 1'])
            + smil('opacity', [0, 0, .85, 0, 0], hit, ['0 0 1 1', '0 0 1 1', '.3 0 .7 1', '0 0 1 1'])
            + smil('stroke-width', [8, 8, 8, 1.5, 8], hit, ['0 0 1 1', '0 0 1 1', '.3 0 .7 1', '0 0 1 1'])
            + '</ellipse>')
    beads = ''
    for side, lift, reach, r in ((-1, 150, 135, 19), (1, 115, 105, 15)):
        arc = f'M{TX + side * 18} {FLOOR - 10}Q{TX + side * reach * .55:.0f} {FLOOR - lift * 2:.0f} {TX + side * reach} {FLOOR - 6}'
        beads += (f'<circle r="{r}" fill="{sauce}" opacity="0">'
                  f'<animateMotion dur="{LOOP}s" repeatCount="indefinite" path="{arc}" keyPoints="0;0;1;1" '
                  f'keyTimes="0;{t_land};.9;1" calcMode="spline" keySplines="0 0 1 1;.25 .5 .6 1;0 0 1 1"/>'
                  + smil('opacity', [0, 1, 0], [0, t_land, .9]) + '</circle>')
    return drip + fall + puddle + ring + beads


def the_s(animated, sauce=AMBER):
    """the S and its drip; animated, the drip lets a drop go every few seconds (still under reduced motion)"""
    if not animated:
        return f'<path class="bulb" d="{S_DRIP}" fill="{sauce}"/><path d="{S["d"]}" fill="{sauce}"/>'
    return (f'<style>.still{{display:none}}@media (prefers-reduced-motion: reduce){{.live{{display:none}}.still{{display:inline}}}}</style>'
            f'<g class="live">{the_s_live(sauce)}</g><path class="still" d="{S_DRIP}" fill="{sauce}"/><path d="{S["d"]}" fill="{sauce}"/>')


def wordmark(ink, animated, title='Sauce'):
    bottom = BOTTOM_ANIM if animated else BOTTOM_STILL
    top = TOP_ANIM if animated else TOP
    vb = f'{x0 - PAD:.0f} {top:.0f} {W - x0 + PAD * 2:.0f} {bottom - top:.0f}'
    w = round((W - x0 + PAD * 2) / 5.6)
    h = round((bottom - top) / 5.6)
    return f'''<svg xmlns="http://www.w3.org/2000/svg" width="{w}" height="{h}" viewBox="{vb}" role="img" aria-label="{title}">
  <title>{title}</title>
  {the_s(animated)}
  <g fill="{ink}">{rest}</g>
</svg>
'''


GROUND = '#000'


def clearance(t):
    """the header's radial mask: clear in the middle, the dither showing toward the edges"""
    stops = [(0, 0), (.5, 0), (.71, .16), (.89, .85), (1, 1)]
    if t >= 1:
        return 1.0
    for (a, va), (b, vb) in zip(stops, stops[1:]):
        if t <= b:
            return va + (vb - va) * (t - a) / (b - a)
    return 1.0


DITHER = [('#bf4827', '.:'), ('#ff793b', '-+x:'), ('#ffb764', '%@*#')]


def noise(i, j, seed):
    h = (i * 374761393 + j * 668265263 + seed * 2147483647) & 0xFFFFFFFF
    h = ((h ^ (h >> 13)) * 1274126177) & 0xFFFFFFFF
    return (h ^ (h >> 16)) / 0xFFFFFFFF


def dither(size, cell, keep, seed=21):
    """the README header's ASCII dither in its three inks: dense toward the tile's edges, clear round the
    middle, and never over the boxes in keep (the S and the drip), so the letter stands clean"""
    groups = {}
    n = int(size // cell)
    off = (size - n * cell) / 2
    for j in range(n):
        for i in range(n):
            x, y = off + (i + .5) * cell, off + (j + .78) * cell
            if any(l - cell * .7 < x < r + cell * .7 and t - cell * .9 < y < b + cell * .5 for l, t, r, b in keep):
                continue
            v = clearance(math.hypot(x / size - .5, y / size - .5) / .58) * (.3 + .7 * noise(i, j, seed))
            if v < .14:
                continue
            ink, chars = DITHER[0 if v < .32 else 1 if v < .62 else 2]
            op = round(.14 + .6 * v, 2)
            groups.setdefault((ink, op), []).append(f'<text x="{x:.0f}" y="{y:.0f}">{chars[int(noise(j, i, seed + 7) * len(chars))]}</text>')
    body = ''.join(f'<g fill="{ink}" opacity="{op}">{"".join(ts)}</g>' for (ink, op), ts in sorted(groups.items()))
    return (f'<g font-family="ui-monospace,Menlo,Consolas,monospace" font-size="{cell * 1.2:.0f}" text-anchor="middle" '
            f'aria-hidden="true">{body}</g>')


def mark(rounded=True, size=1000, field=True):
    """the S and its drip, amber on black, as it sits in the README header. The letter is centred on the tile
    and the drip hangs below it, sized so the drop clears the bottom edge. The tile carries the header's ASCII
    dither round the edges; the favicon (field=False) is plain so it reads at 16 pixels."""
    scale = size * .46 / (y1 - y0)
    cx, cy = (x0 + x1) / 2, (y0 + y1) / 2
    scale = min(scale, size * .43 / (DRIP['cy'] + DRIP['R'] - cy))
    tx, ty = size / 2 - cx * scale, size / 2 - cy * scale
    rx = 224 if rounded else 0
    keep = [(tx + x0 * scale, ty + y0 * scale, tx + x1 * scale, ty + y1 * scale),
            (tx + (TX - DRIP['R'] - 20) * scale, ty + y1 * scale, tx + (TX + DRIP['R'] + 20) * scale, ty + (DRIP['cy'] + DRIP['R']) * scale)]
    ground = dither(size, size * .045, keep) if field else ''
    return f'''<svg xmlns="http://www.w3.org/2000/svg" width="{size}" height="{size}" viewBox="0 0 {size} {size}" role="img" aria-label="Sauce">
  <title>Sauce</title>
  <defs><clipPath id="tile"><rect width="{size}" height="{size}" rx="{rx}"/></clipPath></defs>
  <g clip-path="url(#tile)">
    <rect width="{size}" height="{size}" fill="{GROUND}"/>
    {ground}
    <g transform="translate({tx:.1f} {ty:.1f}) scale({scale:.4f})">{the_s(False)}</g>
  </g>
</svg>
'''


def social(Wc=1280, Hc=640):
    """the link preview: the README header (sauce-readme-ascii-still.svg) carried to 1280 x 640. The header
    sits in the middle; the rows next to its top and bottom edges are mirrored outward, dimmed by the same
    mask, so the dither runs on to the card's edges; the corner frame and ticks are redrawn for the card."""
    src = open(os.path.join(OUT, 'sauce-readme-ascii-still.svg'), encoding='utf8').read()
    hw, hh = 1280, 480
    dy = (Hc - hh) / 2
    inner = re.sub(r'^.*?<svg[^>]*>|</svg>\s*$', '', src, flags=re.S)
    inner = re.sub(r'<title.*?</title>|<desc.*?</desc>', '', inner, flags=re.S)
    inner = re.sub(r'<path d="M22 44V22H44[^>]*/>|<path d="M22 240h39[^>]*/>', '', inner)
    rows = sorted({int(y) for y in re.findall(r'<text x="\d+" y="(\d+)"', inner)})
    step = rows[1] - rows[0]
    n = int(dy // step) + 1
    top = {rows[k]: rows[0] - k * step for k in range(1, n + 1)}
    bottom = {rows[-1 - k]: rows[-1] + k * step for k in range(1, n + 1)}
    extra = {}
    for g in re.finditer(r'<g fill="(#[0-9a-f]+)" opacity="([\d.]+)">(.*?)</g>', inner):
        ink, op = g.group(1), float(g.group(2))
        for x, y, c in re.findall(r'<text x="(\d+)" y="(\d+)">(.)</text>', g.group(3)):
            x, y = int(x), int(y)
            for ny in (top.get(y), bottom.get(y)):
                if ny is None or not -6 < ny + dy < Hc + 6:
                    continue
                t = math.hypot((x + 4 - hw / 2) / (hw * .49), (y - 5 - hh / 2) / (hh * .49))
                o = round(op * clearance(t), 3)
                if o > .02:
                    extra.setdefault((ink, o), []).append(f'<text x="{x}" y="{ny}">{c}</text>')
    mirrored = ''.join(f'<g fill="{ink}" opacity="{o}">{"".join(ts)}</g>' for (ink, o), ts in sorted(extra.items()))
    f, e, m = 22, 22, Hc / 2
    frame = (f'<path d="M{f} {f + 22}V{f}H{f + 22} M{Wc - f - 22} {f}h22v22 M{f} {Hc - f - 22}v22h22 M{Wc - f - 22} {Hc - f}h22v-22" fill="none" stroke="#382319"/>'
             f'<path d="M{f} {m}h39m{Wc - 2 * f - 78} 0h39M{Wc / 2} {f}v8m0 {Hc - 2 * f - 16}v8" stroke="#a05431" opacity=".55"/>')
    return f'''<svg xmlns="http://www.w3.org/2000/svg" width="{Wc}" height="{Hc}" viewBox="0 0 {Wc} {Hc}" role="img" aria-label="Sauce. Design skills that pop, not slop.">
  <title>Sauce. Design skills that pop, not slop.</title>
  <rect width="{Wc}" height="{Hc}" fill="{GROUND}"/>
  <g transform="translate(0 {dy:.0f})"><g font-family="ui-monospace,Menlo,Consolas,monospace" font-size="16" aria-hidden="true">{mirrored}</g>{inner}</g>
  {frame}
</svg>
'''


files = {
    'sauce-logo.svg': wordmark(INK, True),
    'sauce-logo-dark.svg': wordmark(PAPER, True),
    'sauce-logo-still.svg': wordmark(INK, False),
    'sauce-logo-still-dark.svg': wordmark(PAPER, False),
    'sauce-mark.svg': mark(),
    'sauce-mark-square.svg': mark(rounded=False),
    'favicon.svg': mark(field=False),
    'social-preview.svg': social(),
}
for name, svg in files.items():
    open(os.path.join(OUT, name), 'w').write(svg)
print(json.dumps({'width': W, 'drip': [TX, DRIP_CY], 'files': list(files)}))
