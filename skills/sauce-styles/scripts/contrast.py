#!/usr/bin/env python3
"""Check a style's colour pairs against WCAG 2 contrast, in both themes.

  python3 contrast.py styles/riso-broadsheet/tokens.css [more tokens.css ...]
  python3 contrast.py styles/*/tokens.css

Reads the light block (the first `:root{` that sets --bg) and the dark block
(`:root[data-theme="dark"]{`); for a dark-by-default style, the plain `:root{` is dark and
`:root[data-theme="light"]{` is light. A palette recolor.py pinned to one theme
(`:root, :root[data-theme]{`) is checked as that one theme. Every other block that sets --bg
(a section's own ground, like `.g-paper{` or `[data-ground="ink"]{`) is checked too, under its
own selector. It checks the pairs every Sauce style promises:

  text 4.5:1   --ink, --ink-2, --ink-3 on --bg; --ink on --bg-2 and --bg-3;
               --accent-ink on --bg; --on-accent on --accent
  non-text 3:1 --focus on --bg; --rule on --bg

It also reports --accent on --bg as information: an accent under 3:1 is fine for large
fills next to ink, never for text or a lone outline. Exits 1 if any required pair fails.
"""
import argparse, re, sys
from pathlib import Path


def block(css, selector_re):
    m = re.search(selector_re + r'\s*\{([^}]*)\}', css)
    return dict(re.findall(r'(--[\w-]+)\s*:\s*([^;]+);', m.group(1))) if m else {}


THEMES = {':root', ':root[data-theme="dark"]', ':root[data-theme="light"]'}


def role_blocks(css):
    css = re.sub(r'/\*.*?\*/', '', css, flags=re.S)
    out = []
    for sel, body in re.findall(r'([^{};]+)\{([^{}]*)\}', css):
        sel = ' '.join(sel.split())
        if '--bg' in body and ':not(' not in sel and sel not in THEMES and not re.fullmatch(r':root\s*,\s*:root\[data-theme\]', sel):
            out.append((sel, dict(re.findall(r'(--[\w-]+)\s*:\s*([^;]+);', body))))
    return out


def resolve(v, vars_, depth=0):
    v = v.strip()
    m = re.fullmatch(r'var\((--[\w-]+)\)', v)
    if m and depth < 8:
        return resolve(vars_.get(m.group(1), ''), vars_, depth + 1)
    return v


def rgb(v):
    v = v.strip()
    m = re.fullmatch(r'#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})', v)
    if not m:
        return None
    h = m.group(1)
    if len(h) == 3:
        h = ''.join(c * 2 for c in h)
    return tuple(int(h[i:i + 2], 16) / 255 for i in (0, 2, 4))


def lum(c):
    f = lambda x: x / 12.92 if x <= .04045 else ((x + .055) / 1.055) ** 2.4
    r, g, b = (f(x) for x in c)
    return .2126 * r + .7152 * g + .0722 * b


def ratio(a, b):
    la, lb = sorted((lum(a), lum(b)), reverse=True)
    return (la + .05) / (lb + .05)


PAIRS = [('--ink', '--bg', 4.5), ('--ink-2', '--bg', 4.5), ('--ink-3', '--bg', 4.5),
         ('--ink', '--bg-2', 4.5), ('--ink', '--bg-3', 4.5), ('--accent-ink', '--bg', 4.5),
         ('--on-accent', '--accent', 4.5), ('--focus', '--bg', 3), ('--rule', '--bg', 3)]


def check(path):
    css = Path(path).read_text(encoding='utf-8')
    pin = re.search(r':root\s*,\s*:root\[data-theme\]\s*\{([^}]*)\}', css)
    if pin:
        scheme = re.search(r'color-scheme\s*:\s*(light|dark)', pin.group(1))
        return pairs(path, [(scheme.group(1) if scheme else 'pinned', dict(re.findall(r'(--[\w-]+)\s*:\s*([^;]+);', pin.group(1))))])
    light = block(css, r':root(?![\[:])')
    for m in re.finditer(r':root(?![\[:])\s*\{([^}]*)\}', css):
        d = dict(re.findall(r'(--[\w-]+)\s*:\s*([^;]+);', m.group(1)))
        if '--bg' in d:
            light = d
            break
    dark = block(css, r':root\[data-theme="dark"\]')
    lit = block(css, r':root\[data-theme="light"\]')
    if lit:
        light, dark = lit, light
    themes = [t for t in (('light', light), ('dark', dark)) if t[1]] or [('light', light)]
    sections = role_blocks(css)
    if sections:
        themes = [t for t in themes if t[1]] + sections
    return pairs(path, themes)


def pairs(path, themes):
    fails = 0
    print(f'\n{path}')
    for name, vars_ in themes:
        if not vars_:
            print(f'  {name}: no block found'); fails += 1; continue
        for fg, bg, need in PAIRS:
            a, b = rgb(resolve(vars_.get(fg, ''), vars_)), rgb(resolve(vars_.get(bg, ''), vars_))
            if not a or not b:
                if fg in vars_ and bg in vars_:
                    print(f'  {name:5s} {fg:13s} on {bg:9s}  (not a hex colour, skipped)')
                continue
            r = ratio(a, b)
            ok = r >= need
            fails += not ok
            print(f'  {name:5s} {fg:13s} on {bg:9s} {r:5.2f}  {"ok" if ok else "FAIL (needs " + str(need) + ")"}')
        a, b = rgb(resolve(vars_.get('--accent', ''), vars_)), rgb(resolve(vars_.get('--bg', ''), vars_))
        if a and b:
            r = ratio(a, b)
            print(f'  {name:5s} --accent      on --bg       {r:5.2f}  info: {"usable as text" if r >= 4.5 else "fills and marks only" if r < 3 else "large type and marks only"}')
    return fails


if __name__ == '__main__':
    import signal
    if hasattr(signal, 'SIGPIPE'):
        signal.signal(signal.SIGPIPE, signal.SIG_DFL)
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument('files', nargs='+', help='tokens.css files, or a palette that recolor.py pinned to one theme')
    total = sum(check(p) for p in parser.parse_args().files)
    print(f'\n{total} failing pair(s)')
    sys.exit(1 if total else 0)
