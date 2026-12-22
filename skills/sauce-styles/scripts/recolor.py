#!/usr/bin/env python3
"""Put any style in any colours. A style is its idea, material, type, layout and motion; its
palette is only a starting point.

  python3 recolor.py <style> --paper "#F6F1E8" --ink "#1B2A4A" --accent "#E4572E" --out brand.css [--art-dir art]
  python3 recolor.py <style> --brand "#1B2A4A" --out brand.css            # one brand colour: the ink, paper and accent are derived
  python3 recolor.py <style> --theme light --out brand.css                # no colours: the style's own palette, light only
  python3 recolor.py <style> --brand "#1B2A4A" --theme both --out brand.css
  python3 recolor.py flyer-wall --brand "#1B2A4A" --set stock-2="#0F6B5C" --out brand.css
  python3 recolor.py flyer-wall --roles                    # the style's own extra colours, by name
  python3 recolor.py darkroom --generate --mood ocean --ground colour --seed 7f3a --out brand.css
  python3 recolor.py ledger --generate --out brand.css    # mood, ground and seed rolled: run it again for another

--theme: most sites ship one theme. The default is the style's own (light, or dark for a
dark-first style), pinned so the page stays in it whatever the visitor's system setting. Give
--theme both only when the site has a reason for two (and then it gets a theme control).

Writes a brand override (load it after the style's tokens.css) with every colour role: tone
steps mixed in OKLab, secondary inks, rules, the accent with a text-safe twin, and, for two
themes, the dark theme derived from the same three colours. Every text pair is pushed until it passes
WCAG contrast (4.5:1), and the result is checked and printed. With --art-dir it also writes the
style's art-style.txt and comp-style.txt with the style's inks replaced by the brand's, so
generated art and comps come out in the new colours.

--generate makes the three colours instead: a mood (listed in moods.json, from rouge round the
wheel to candy, some vivid and some muted) picks the hue family, how saturated the paper and ink
are, and the accent's relation to it, a ground (paper,
light, dark, or a saturated colour field) picks the lightness and chroma, and the seed picks the
exact values in OKLCH, eased into sRGB. The same seed gives the same palette. The contrast
solving that follows is the same as for given colours, so a generated palette always passes.

--set name=#hex changes one of the style's own extra colours (a flavour, a stock, a trace, a map
line): --roles lists them. A style whose accent is one of those colours (flyer-wall's
stock) keeps it that way, so the page can still switch it; --accent then sets the
first one. Each --set colour gets a dark twin lifted until it reads at 3:1 on the dark ground.
"""
import argparse, json, math, random, re, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent / 'styles'


def hex_to_rgb(h):
    h = h.strip().lstrip('#')
    if len(h) == 3: h = ''.join(c * 2 for c in h)
    return tuple(int(h[i:i + 2], 16) / 255 for i in (0, 2, 4))

def rgb_to_hex(c):
    return '#' + ''.join(f'{round(min(1, max(0, v)) * 255):02X}' for v in c)

def lin(v): return v / 12.92 if v <= .04045 else ((v + .055) / 1.055) ** 2.4
def delin(v): return 12.92 * v if v <= .0031308 else 1.055 * v ** (1 / 2.4) - .055

def to_oklab(c):
    r, g, b = (lin(v) for v in c)
    l = .4122214708 * r + .5363325363 * g + .0514459929 * b
    m = .2119034982 * r + .6806995451 * g + .1073969566 * b
    s = .0883024619 * r + .2817188376 * g + .6299787005 * b
    l, m, s = (x ** (1 / 3) if x > 0 else 0 for x in (l, m, s))
    return (.2104542553 * l + .7936177850 * m - .0040720468 * s,
            1.9779984951 * l - 2.4285922050 * m + .4505937099 * s,
            .0259040371 * l + .7827717662 * m - .8086757660 * s)

def from_oklab(o):
    L, a, b = o
    l = (L + .3963377774 * a + .2158037573 * b) ** 3
    m = (L - .1055613458 * a - .0638541728 * b) ** 3
    s = (L - .0894841775 * a - 1.2914855480 * b) ** 3
    r = 4.0767416621 * l - 3.3077115913 * m + .2309699292 * s
    g = -1.2684380046 * l + 2.6097574011 * m - .3413193965 * s
    bb = -.0041960863 * l - .7034186147 * m + 1.7076147010 * s
    return tuple(min(1, max(0, delin(min(1, max(0, v))))) for v in (r, g, bb))

def mix(c1, c2, t):
    """t of c2 into c1, in OKLab."""
    a, b = to_oklab(c1), to_oklab(c2)
    return from_oklab(tuple(x + (y - x) * t for x, y in zip(a, b)))

def with_l(c, L, chroma=1.0):
    o = to_oklab(c)
    return from_oklab((L, o[1] * chroma, o[2] * chroma))

def lum(c):
    r, g, b = (lin(v) for v in c)
    return .2126 * r + .7152 * g + .0722 * b

def contrast(a, b):
    x, y = sorted((lum(a), lum(b)), reverse=True)
    return (x + .05) / (y + .05)

def push(c, ground, need=4.5, toward=None):
    """Move c's lightness away from the ground until the pair passes (with a margin for hex rounding)."""
    need += .06
    o = to_oklab(c)
    darker = lum(ground) > .35 if toward is None else toward == 'dark'
    ends = contrast((0, 0, 0), ground), contrast((1, 1, 1), ground)
    if toward is None and ends[0 if darker else 1] < need and ends[1 if darker else 0] > ends[0 if darker else 1]: darker = not darker
    L = o[0]
    for _ in range(200):
        cand = from_oklab((L, o[1], o[2]))
        if contrast(cand, ground) >= need: return cand
        L += -.005 if darker else .005
        if L <= 0 or L >= 1: break
    return (0, 0, 0) if darker else (1, 1, 1)


MOOD_FILE = json.loads((Path(__file__).resolve().parent / 'moods.json').read_text(encoding='utf-8'))
MOODS = {name: (*m['hues'], m['accent']) for name, m in MOOD_FILE['moods'].items()}
CHROMA = {name: m.get('chroma', 1) for name, m in MOOD_FILE['moods'].items()}
ACCENT_HUES = {name: tuple(r) for name, r in MOOD_FILE['accents'].items()}
GROUNDS = ('paper', 'light', 'dark', 'colour')


def oklch_rgb(L, C, h):
    for _ in range(80):
        a, b = C * math.cos(math.radians(h)), C * math.sin(math.radians(h))
        l = (L + .3963377774 * a + .2158037573 * b) ** 3
        m = (L - .1055613458 * a - .0638541728 * b) ** 3
        s = (L - .0894841775 * a - 1.2914855480 * b) ** 3
        rgb = (4.0767416621 * l - 3.3077115913 * m + .2309699292 * s,
               -1.2684380046 * l + 2.6097574011 * m - .3413193965 * s,
               -.0041960863 * l - .7034186147 * m + 1.7076147010 * s)
        if all(-1e-4 <= v <= 1 + 1e-4 for v in rgb): break
        C *= .94
    return from_oklab((L, C * math.cos(math.radians(h)), C * math.sin(math.radians(h))))


def banned_hues(style):
    for entry in json.loads((ROOT / 'index.json').read_text(encoding='utf-8')):
        if entry['id'] == style:
            return [tuple(r) for r in entry.get('banHues', [])]
    return []


def accent_family(kind, ban):
    clear = lambda k: not any(lo <= b_hi and b_lo <= hi for lo, hi in [ACCENT_HUES[k]] for b_lo, b_hi in ban)
    if clear(kind):
        return kind
    mid = sum(ACCENT_HUES[kind]) / 2
    return min((k for k in ACCENT_HUES if clear(k)), key=lambda k: abs(sum(ACCENT_HUES[k]) / 2 - mid))


def own_accent(style):
    for entry in json.loads((ROOT / 'index.json').read_text(encoding='utf-8')):
        if entry['id'] == style:
            return tuple(entry['accentHues']) if entry.get('accentHues') else None
    return None


def own_ground(style):
    try:
        return next((s.get('ground') for s in json.loads((ROOT / 'index.json').read_text(encoding='utf-8')) if s['id'] == style), None)
    except (OSError, ValueError):
        return None


def generate(mood, ground, seed, ban=(), own=None, accent=None):
    rnd = random.Random(f'{seed}:{mood}:{ground}')
    lo, hi, kind = MOODS[mood]
    h = rnd.uniform(lo, hi) % 360
    ah = rnd.uniform(*(accent or ACCENT_HUES[accent_family(kind, ban)])) % 360
    u = rnd.uniform
    if ground == 'paper':
        paper, ink, accent, theme = (u(.95, .97), u(.018, .032), h), (u(.2, .26), u(.03, .05), h), (u(.56, .64), u(.15, .2), ah), 'light'
    elif ground == 'light' and own == 'colour':
        paper, ink, accent, theme = (u(.9, .94), u(.035, .06), h), (u(.17, .22), u(.02, .035), h), (u(.55, .62), u(.17, .22), ah), 'light'
    elif ground == 'light':
        paper, ink, accent, theme = (u(.975, .99), u(.003, .008), h), (u(.17, .22), u(.01, .025), h), (u(.55, .62), u(.17, .22), ah), 'light'
    elif ground == 'colour':
        paper, ink, accent, theme = (u(.64, .8), u(.13, .19), h), (u(.15, .2), u(.02, .04), h), (u(.3, .4), u(.1, .16), ah), 'light'
    else:
        paper, ink, accent, theme = (u(.93, .96), u(.012, .025), h), (u(.32, .4), u(.06, .1), h), (u(.7, .78), u(.15, .19), ah), 'dark'
    paper, ink = ((L, C * CHROMA[mood], hue) for L, C, hue in (paper, ink))
    out = tuple(rgb_to_hex(oklch_rgb(*c)) for c in (paper, ink, accent))
    return (*out, theme, {'paper': paper, 'ink': ink, 'accent': accent})


def shade(ground, ink, share):
    """A step from the ground toward the ink that still carries the ink at 4.5:1; a mid-tone ground steps away from it."""
    if contrast(ground, ink) < 6: return mix(ground, (1, 1, 1) if lum(ink) < lum(ground) else (0, 0, 0), share)
    while share > .02 and contrast(mix(ground, ink, share), ink) < 4.6: share -= .01
    return mix(ground, ink, share)


def derive(paper, ink, accent):
    P, I, A = hex_to_rgb(paper), hex_to_rgb(ink), hex_to_rgb(accent)
    if lum(I) > lum(P): P, I = I, P
    I = push(I, P, 7)
    light = {
        'bg': P, 'bg-2': shade(P, I, .07), 'bg-3': shade(P, I, .15),
        'ink': I, 'ink-2': push(mix(I, P, .18), P), 'ink-3': push(mix(I, P, .34), P),
        'rule': I, 'rule-soft': mix(P, I, .28),
        'accent': A, 'accent-ink': push(A, P), 'focus': I,
    }
    light['on-accent'] = max((I, P, (0, 0, 0), (1, 1, 1)), key=lambda c: contrast(c, A))
    D = with_l(I, .17, .55)
    dink = with_l(P, max(.93, to_oklab(P)[0]), .6)
    dacc = A if contrast(A, D) >= 3 else push(A, D, 3, 'light')
    dark = {
        'bg': D, 'bg-2': mix(D, dink, .06), 'bg-3': mix(D, dink, .13),
        'ink': dink, 'ink-2': push(mix(dink, D, .18), D), 'ink-3': push(mix(dink, D, .36), D),
        'rule': dink, 'rule-soft': mix(D, dink, .22),
        'accent': dacc, 'accent-ink': push(dacc, D), 'focus': dink,
    }
    dark['on-accent'] = max((D, dink, (0, 0, 0), (1, 1, 1)), key=lambda c: contrast(c, dacc))
    for t in (light, dark):
        t['mat-1'] = t['accent']; t['mat-2'] = t['ink']; t['mat-3'] = t['bg-3']
    return light, dark


def css_value(v):
    return v if isinstance(v, str) else rgb_to_hex(v)


def block(t):
    return '\n'.join(f'  --{k}:{css_value(v)};' for k, v in t.items())


def style_hexes(style):
    css = (ROOT / style / 'tokens.css').read_text(encoding='utf-8')
    m = re.search(r':root(?![\[:])\s*\{([^}]*)\}', css)
    d = dict(re.findall(r'--([\w-]+)\s*:\s*(#[0-9a-fA-F]{6})', m.group(1)))
    dark_default = ':root[data-theme="light"]' in css
    if dark_default:
        m2 = re.search(r':root\[data-theme="light"\]\s*\{([^}]*)\}', css)
        d = dict(re.findall(r'--([\w-]+)\s*:\s*(#[0-9a-fA-F]{6})', m2.group(1)))
    return d, dark_default


STANDARD = {'bg', 'bg-2', 'bg-3', 'ink', 'ink-2', 'ink-3', 'rule', 'rule-soft', 'accent', 'on-accent', 'accent-ink', 'focus'}


def own_roles(style):
    """The style's extra colours (flavours, stocks, traces, map lines) and what its accent points at."""
    css = (ROOT / style / 'tokens.css').read_text(encoding='utf-8')
    base = re.search(r':root(?![\[:])\s*\{([^}]*)\}', css).group(1)
    decl = {k: v.strip() for k, v in re.findall(r'--([\w-]+)\s*:\s*([^;]+);', base)}
    extras = {k: v for k, v in decl.items() if k not in STANDARD and not k.startswith('mat-') and (v.startswith('#') or v.startswith('var('))}
    chain, key = [], 'accent'
    while (m := re.fullmatch(r'var\(--([\w-]+)\)', decl.get(key, ''))):
        key = m.group(1); chain.append(key)
    return extras, chain


def parse_sets(pairs, extras):
    out = {}
    for pair in pairs:
        name, _, value = pair.partition('=')
        name = name.strip().lstrip('-')
        if name not in extras:
            sys.exit(f'--set {name}: the style has no colour by that name; --roles lists them')
        if not re.fullmatch(r'#[0-9a-fA-F]{6}|#[0-9a-fA-F]{3}', value.strip()):
            sys.exit(f'--set {name}: give a hex colour, like {name}="#FF2E88"')
        out[name] = hex_to_rgb(value.strip())
    return out


def own_block(style, which):
    """The style's own colour roles for one theme, as written in its tokens.css."""
    css = (ROOT / style / 'tokens.css').read_text(encoding='utf-8')
    dark_default = ':root[data-theme="light"]' in css
    base = re.search(r':root(?![\[:])\s*\{([^}]*)\}', css).group(1)
    other = re.search(r':root\[data-theme="(?:light|dark)"\]\s*\{([^}]*)\}', css).group(1)
    light, dark = (other, base) if dark_default else (base, other)
    keys = [k for k, _ in re.findall(r'--([\w-]+)\s*:\s*([^;]+);', other)]
    src = dict(re.findall(r'--([\w-]+)\s*:\s*([^;]+);', light if which == 'light' else dark))
    return {k: src[k].strip() for k in keys if k in src}


def pinned(theme, props):
    """One theme only: wins over the style's other theme, data-theme and the system setting."""
    body = '\n'.join(f'  --{k}:{v};' for k, v in props.items())
    return (f':root, :root[data-theme]{{\n  color-scheme:{theme};\n{body}\n}}\n'
            f'@media (prefers-color-scheme:dark){{\n  :root:not([data-theme="light"]){{\n    color-scheme:{theme};\n'
            + '\n'.join('  ' + l for l in body.splitlines()) + '\n  }\n}\n')


def recolour_text(text, old, new):
    """Replace each hex in text that is close to one of the style's own bg/ink/accent."""
    def near(h):
        o = to_oklab(hex_to_rgb(h))
        best, bd = None, 1e9
        for k, v in old.items():
            ov = to_oklab(hex_to_rgb(v))
            d = math.dist(o, ov)
            if d < bd: best, bd = k, d
        return best if bd < .12 else None
    return re.sub(r'#[0-9a-fA-F]{6}\b', lambda m: (new[near(m.group(0))] if near(m.group(0)) else m.group(0)), text)


def dark_ground(style):
    css = (ROOT / style / 'tokens.css').read_text(encoding='utf-8')
    dark_default = ':root[data-theme="light"]' in css
    block_text = re.search(r':root(?![\[:])\s*\{([^}]*)\}' if dark_default else r':root\[data-theme="dark"\]\s*\{([^}]*)\}', css).group(1)
    return hex_to_rgb(re.search(r'--bg\s*:\s*(#[0-9a-fA-F]{6})', block_text).group(1))


def twin(colour, ground):
    return colour if contrast(colour, ground) >= 3 else push(colour, ground, 3, 'light')


def write_sets_only(a, sets):
    """Only the style's own extra colours change; everything else stays the style's."""
    night = dark_ground(a.style)
    light = {k: rgb_to_hex(v) for k, v in sets.items()}
    dark = {k: rgb_to_hex(twin(v, night)) for k, v in sets.items()}
    if a.theme == 'both':
        css = (f':root{{\n{block(sets)}\n}}\n:root[data-theme="dark"]{{\n' + '\n'.join(f'  --{k}:{v};' for k, v in dark.items()) + '\n}\n'
               '@media (prefers-color-scheme:dark){\n  :root:not([data-theme="light"]){\n' + '\n'.join(f'    --{k}:{v};' for k, v in dark.items()) + '\n  }\n}\n')
    else:
        css = pinned(a.theme, {**own_block(a.style, a.theme), **(light if a.theme == 'light' else dark)})
    Path(a.out).write_text(css, encoding='utf-8')
    print(f'wrote {a.out}: load it after the {a.style} tokens.css' + ('' if a.theme == 'both' else f', {a.theme} only, whatever the visitor\'s system setting'))
    for k in sets:
        print(f'  {k}: {light[k]} on light, {dark[k]} on dark')


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('style')
    ap.add_argument('--paper'); ap.add_argument('--ink'); ap.add_argument('--accent'); ap.add_argument('--brand')
    ap.add_argument('--out', help='the CSS file to write (required, so a run never drops a file in whatever folder it is in)'); ap.add_argument('--art-dir')
    ap.add_argument('--theme', choices=('light', 'dark', 'both'), help="default: the style's own theme, alone")
    ap.add_argument('--set', action='append', default=[], metavar='NAME=#HEX', help="one of the style's own extra colours")
    ap.add_argument('--roles', action='store_true', help="list the style's own extra colours and stop")
    ap.add_argument('--generate', action='store_true', help='make a palette from a mood and a ground instead of giving colours')
    ap.add_argument('--mood', choices=sorted(MOODS), help='with --generate: the colour world (default: rolled from the seed)')
    ap.add_argument('--ground', choices=GROUNDS, help='with --generate: paper, light, dark or a colour field (default: rolled)')
    ap.add_argument('--seed', default=None, help='with --generate: the same seed gives the same palette')
    a = ap.parse_args()
    if not a.out and not a.roles:
        ap.error('give --out: the CSS file to write, for example --out site/brand.css')
    if a.generate:
        a.seed = a.seed or f'{random.randrange(16 ** 6):06x}'
        rnd = random.Random(a.seed)
        a.mood = a.mood or rnd.choice(sorted(MOODS))
        a.ground = a.ground or rnd.choice(GROUNDS)
        a.paper, a.ink, a.accent, theme, lch = generate(a.mood, a.ground, a.seed, banned_hues(a.style), own_ground(a.style), own_accent(a.style))
        a.theme = a.theme or theme
        print(f'generated {a.mood} on {a.ground} (seed {a.seed}): paper {a.paper}, ink {a.ink}, accent {a.accent}')
        for name, (L, C, h) in lch.items():
            print(f'  {name:7} oklch({L:.3f} {C:.3f} {h:.0f})')
    if not (ROOT / a.style / 'tokens.css').exists():
        sys.exit(f'no style "{a.style}" in {ROOT}')
    extras, accent_chain = own_roles(a.style)
    if a.roles:
        for name, value in extras.items():
            print(f'{name:16} {value}' + ('   (the accent)' if name in accent_chain else ''))
        return
    sets = parse_sets(a.set, extras)
    if not a.theme:
        a.theme = 'dark' if style_hexes(a.style)[1] else 'light'
    if not (a.brand or a.paper or a.ink or a.accent) and sets:
        write_sets_only(a, sets)
        return
    if not (a.brand or a.paper or a.ink or a.accent):
        if a.theme == 'both':
            sys.exit('the style already has both themes: give colours, or pick --theme light or dark')
        Path(a.out).write_text(pinned(a.theme, own_block(a.style, a.theme)), encoding='utf-8')
        print(f'wrote {a.out} ({a.style}, {a.theme} only)')
        return
    if a.brand and not (a.paper and a.ink and a.accent):
        B = hex_to_rgb(a.brand)
        a.ink = a.ink or rgb_to_hex(with_l(B, .24, .9))
        a.paper = a.paper or rgb_to_hex(with_l(B, .965, .12))
        a.accent = a.accent or a.brand
    if not (a.paper and a.ink and a.accent):
        sys.exit('give --paper, --ink and --accent, or --brand')
    light, dark = derive(a.paper, a.ink, a.accent)
    own, dark_default = style_hexes(a.style)
    if accent_chain:
        sets = {accent_chain[-1]: hex_to_rgb(a.accent), **sets}
    for name, colour in sets.items():
        light[name] = colour
        dark[name] = twin(colour, dark['bg'])
    if accent_chain:
        for t, ground_ink in ((light, (light['ink'], light['bg'])), (dark, (dark['ink'], dark['bg']))):
            fills = [t.get(n, hex_to_rgb(extras[n])) for n in extras if extras[n].startswith('#') or n in sets]
            t['on-accent'] = max((*ground_ink, (0, 0, 0), (1, 1, 1)), key=lambda c: min(contrast(c, f) for f in fills))
            t['accent'] = f'var(--{accent_chain[0]})'
            t['mat-1'] = t['accent']
    if a.theme != 'both':
        css = pinned(a.theme, {k: css_value(v) for k, v in (light if a.theme == 'light' else dark).items()})
    elif dark_default:
        css = (f':root{{\n  color-scheme:dark;\n{block(dark)}\n}}\n'
               f':root[data-theme="light"]{{\n  color-scheme:light;\n{block(light)}\n}}\n')
    else:
        css = (f':root{{\n  color-scheme:light;\n{block(light)}\n}}\n'
               f':root[data-theme="dark"]{{\n  color-scheme:dark;\n{block(dark)}\n}}\n'
               f'@media (prefers-color-scheme:dark){{\n  :root:not([data-theme="light"]){{\n    color-scheme:dark;\n'
               + '\n'.join('  ' + l for l in block(dark).splitlines()) + '\n  }\n}\n')
    Path(a.out).write_text(css, encoding='utf-8')
    print(f'wrote {a.out}: load it after the {a.style} tokens.css' + ('' if a.theme == 'both' else f', {a.theme} only, whatever the visitor\'s system setting'))
    for name, t in (('light', light), ('dark', dark)):
        if a.theme not in ('both', name): continue
        pairs = [('ink', 'bg'), ('ink-2', 'bg'), ('ink-3', 'bg'), ('ink', 'bg-3'), ('accent-ink', 'bg')]
        pairs += [('on-accent', n) for n in sets] if accent_chain else [('on-accent', 'accent')]
        report = ', '.join(f'{f}/{b} {contrast(t[f], t[b]):.1f}' for f, b in pairs)
        print(f'  {name}: {report}')
        weak = [b for f, b in pairs if f == 'on-accent' and contrast(t[f], t[b]) < 4.5]
        faint = [f'{f} on {b} {contrast(t[f], t[b]):.1f}' for f, b in pairs if f != 'on-accent' and contrast(t[f], t[b]) < 4.5]
        if faint: print(f'  warning: under 4.5:1 in {name}: {", ".join(faint)}. Take another seed or a lighter or darker ground.')
        if weak:
            print(f'  warning: no one text colour reads on every accent ({", ".join(weak)} under 4.5:1 in {name}). '
                  'Keep the accent colours at one lightness, or give the dark ones their own text colour.')
    if a.art_dir:
        out = Path(a.art_dir); out.mkdir(parents=True, exist_ok=True)
        old = {'bg': own.get('bg'), 'ink': own.get('ink'), 'accent': own.get('accent')}
        old = {k: v for k, v in old.items() if v}
        new = {'bg': rgb_to_hex(light['bg']), 'ink': rgb_to_hex(light['ink']), 'accent': rgb_to_hex(hex_to_rgb(a.accent))}
        for fn in ('art-style.txt', 'comp-style.txt'):
            src = ROOT / a.style / fn
            if src.exists():
                note = 'Colour override: where a colour is named below, use the hex value given with it, not the name. '
                (out / fn).write_text(note + recolour_text(src.read_text(encoding='utf-8'), old, new), encoding='utf-8')
                print(f'wrote {out / fn}')


if __name__ == '__main__':
    import signal
    if hasattr(signal, 'SIGPIPE'):
        signal.signal(signal.SIGPIPE, signal.SIG_DFL)
    main()
