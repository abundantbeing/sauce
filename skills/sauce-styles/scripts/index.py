#!/usr/bin/env python3
"""Rebuild styles/index.json, the machine-readable catalogue of the style library.

  python3 scripts/index.py

For each folder in styles/ (except _template) it records the id, the first line of the
concept, the "Fits" paragraph, the fonts URL ("fonts" in kit.json), the ground (paper, light,
dark, colour or photo: read from the default --bg in tokens.css in OKLCH, or set with "ground" in
kit.json), the accent hues a generated palette must avoid ("banHues": [[100, 155]] in kit.json),
the style's own accent hues ("accentHues": [22, 34]), and the sample image with its size and
whether it has a dark twin. specimen.html, deal.mjs and agents read this file.
"""
import json, math, re, signal
from pathlib import Path
from PIL import Image

if hasattr(signal, 'SIGPIPE'):
    signal.signal(signal.SIGPIPE, signal.SIG_DFL)

ROOT = Path(__file__).resolve().parent.parent / 'styles'


def oklch(hex_):
    r, g, b = (int(hex_[i:i + 2], 16) / 255 for i in (1, 3, 5))
    r, g, b = ((c / 12.92) if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4 for c in (r, g, b))
    l = (0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b) ** (1 / 3)
    m = (0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b) ** (1 / 3)
    s = (0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b) ** (1 / 3)
    L = 0.2104542553 * l + 0.7936177850 * m - 0.0040720468 * s
    a = 1.9779984951 * l - 2.4285922050 * m + 0.4505937099 * s
    bb = 0.0259040371 * l + 0.7827717662 * m - 0.8086757660 * s
    return L, math.hypot(a, bb), (math.degrees(math.atan2(bb, a)) + 360) % 360


def ground(tokens, kit):
    if kit.get('ground') in ('paper', 'light', 'dark', 'colour', 'photo'):
        return kit['ground']
    bg = re.search(r'--bg:\s*(#[0-9A-Fa-f]{6})', tokens)
    if not bg:
        return 'light'
    L, C, h = oklch(bg.group(1))
    if L < 0.35:
        return 'dark'
    if C >= 0.06:
        return 'colour'
    if C >= 0.008 and 45 <= h <= 120:
        return 'paper'
    return 'light'


def section(md, name):
    m = re.search(rf'^## {name}\s*\n+(.+?)(?=\n## |\Z)', md, re.S | re.M)
    return re.sub(r'\s+', ' ', m.group(1)).strip() if m else ''


out = []
for d in sorted(p for p in ROOT.iterdir() if p.is_dir() and not p.name.startswith('_')):
    md = (d / 'STYLE.md').read_text(encoding='utf-8') if (d / 'STYLE.md').exists() else ''
    tokens = (d / 'tokens.css').read_text(encoding='utf-8')
    kit = json.loads((d / 'kit.json').read_text(encoding='utf-8')) if (d / 'kit.json').exists() else {}
    concept = re.search(r'^\*\*(.+?)\*\*', md, re.M)
    s = d / 'sample.webp'
    entry = {
        'id': d.name,
        'concept': concept.group(1) if concept else '',
        'fits': section(md, 'Fits').split('Does not fit')[0].strip(),
        'fonts': kit.get('fonts', ''),
        'darkDefault': ':root[data-theme="light"]' in tokens,
        'ground': ground(tokens, kit),
    }
    if s.exists():
        w, h = Image.open(s).size
        entry['sample'] = {'src': f'styles/{d.name}/sample.webp', 'width': w, 'height': h,
                           'dark': f'styles/{d.name}/sample-dark.webp' if (d / 'sample-dark.webp').exists() else None}
    if kit.get('banHues'):
        entry['banHues'] = kit['banHues']
    if kit.get('accentHues'):
        entry['accentHues'] = kit['accentHues']
    out.append(entry)

(ROOT / 'index.json').write_text(json.dumps(out, indent=1), encoding='utf-8')
print(f'{len(out)} styles -> {ROOT / "index.json"}')
for e in out:
    print(f'  {e["id"]:16s} {e["ground"]:7s} {e["concept"][:62]}')
