#!/usr/bin/env python3
"""Contact sheets for reviewing generated images.

  python3 sheet.py DIR [DIR...] --png sheet.png [--light #ECE7F1] [--dark #140530] [--cell 360]
  python3 sheet.py DIR --html review.html [--light ...] [--dark ...] [--group]

--png   One image you (or an agent's Read tool) can look at. Each image is laid on the light
        stock, and its -dark twin (or the same image, if there is none) on the dark stock, so a
        leftover paper box or a muddy dark twin is obvious.
--html  A review page for the person choosing: every image at a useful size on both stocks,
        names under each, a light/dark toggle and a click-to-zoom. With --group, files named
        <direction>-<section>[-a|-b|-c] are grouped into rows, one row per direction, which is how
        direction boards are compared.
Skips -NNN size copies (sample-800.webp) so each image appears once.
"""
import argparse, html, re, sys
from pathlib import Path
from PIL import Image, ImageDraw

EXTS = ('.png', '.webp', '.jpg', '.jpeg')
SIZE_COPY = re.compile(r'-\d{2,4}$')


def collect(dirs):
    files = []
    for d in dirs:
        for f in sorted(Path(d).iterdir()):
            if f.suffix.lower() in EXTS and not SIZE_COPY.search(f.stem) and not f.stem.endswith('-dark'):
                files.append(f)
    return files


def twin(f):
    for ext in EXTS:
        t = f.with_name(f.stem + '-dark' + ext)
        if t.exists():
            return t
    return None


def hexc(h):
    h = h.lstrip('#'); return tuple(int(h[i:i + 2], 16) for i in (0, 2, 4))


def fit(im, w, h):
    s = min(w / im.width, h / im.height)
    return im.resize((max(1, round(im.width * s)), max(1, round(im.height * s))), Image.LANCZOS)


def png_sheet(files, out, light, dark, cell):
    pad, label = 16, 22
    cols = 2
    rows = len(files)
    W = cols * cell + (cols + 1) * pad
    H = rows * (cell * 2 // 3 + label + pad) + pad
    sheet = Image.new('RGB', (W, H), (40, 40, 40))
    draw = ImageDraw.Draw(sheet)
    y = pad
    for f in files:
        ch = cell * 2 // 3
        for col, (stock, src) in enumerate(((light, f), (dark, twin(f) or f))):
            x = pad + col * (cell + pad)
            bg = Image.new('RGBA', (cell, ch), hexc(stock) + (255,))
            im = fit(Image.open(src).convert('RGBA'), cell - 16, ch - 16)
            bg.alpha_composite(im, ((cell - im.width) // 2, (ch - im.height) // 2))
            sheet.paste(bg.convert('RGB'), (x, y))
        draw.text((pad, y + ch + 4), f'{f.name}   {Image.open(f).size[0]}x{Image.open(f).size[1]}', fill=(230, 230, 230))
        y += ch + label + pad
    sheet.save(out)
    print('wrote', out, sheet.size)


def html_sheet(files, out, light, dark, group):
    outp = Path(out).resolve()
    rel = lambda p: Path(p).resolve().relative_to(outp.parent).as_posix() if Path(p).resolve().is_relative_to(outp.parent) else Path(p).resolve().as_uri()
    rows = {}
    for f in files:
        key = f.stem.split('-')[0] if group else ''
        rows.setdefault(key, []).append(f)
    body = []
    for key, fs in rows.items():
        cards = []
        for f in fs:
            t = twin(f)
            w, h = Image.open(f).size
            cards.append(f'<figure><button type="button" class="pic" data-full="{html.escape(rel(f))}">'
                         f'<img class="l" src="{html.escape(rel(f))}" width="{w}" height="{h}" alt="{html.escape(f.stem)}" loading="lazy">'
                         f'<img class="d" src="{html.escape(rel(t or f))}" width="{w}" height="{h}" alt="" loading="lazy"></button>'
                         f'<figcaption>{html.escape(f.name)} <span>{w}x{h}</span></figcaption></figure>')
        head = f'<h2>{html.escape(key)}</h2>' if key else ''
        body.append(f'<section>{head}<div class="row">{"".join(cards)}</div></section>')
    page = f'''<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Review sheet</title><style>
:root{{--stock:{light};--ink:#111}}
html.dark{{--stock:{dark};--ink:#eee}}
body{{margin:0;background:var(--stock);color:var(--ink);font:14px/1.4 system-ui,sans-serif;transition:background .3s}}
header{{position:sticky;top:0;display:flex;gap:16px;align-items:center;padding:12px 16px;background:var(--stock);z-index:2}}
button.t{{font:inherit;padding:8px 14px;border:1px solid currentColor;background:none;color:inherit;cursor:pointer;min-height:44px}}
section{{padding:8px 16px 24px}}h2{{font-size:15px;margin:8px 0}}
.row{{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,420px),1fr));gap:16px}}
figure{{margin:0}}.pic{{all:unset;display:block;cursor:zoom-in}}
.pic img{{display:block;width:100%;height:auto}}.pic .d{{display:none}}
html.dark .pic .l{{display:none}}html.dark .pic .d{{display:block}}
figcaption{{padding-top:6px;opacity:.8}}figcaption span{{opacity:.6}}
dialog{{border:0;padding:0;background:var(--stock);max-width:96vw;max-height:96vh}}dialog img{{display:block;max-width:96vw;max-height:96vh}}
</style></head><body><header><strong>{len(files)} images</strong><button class="t" type="button" onclick="document.documentElement.classList.toggle('dark')">Light / dark stock</button></header>
{''.join(body)}<dialog id="z"><img alt=""></dialog><script>
const z=document.getElementById('z');document.addEventListener('click',e=>{{const b=e.target.closest('.pic');if(b){{const v=[...b.querySelectorAll('img')].find(i=>getComputedStyle(i).display!=='none');z.querySelector('img').src=v.src;z.showModal()}}else if(e.target.closest('dialog'))z.close()}});
</script></body></html>'''
    outp.write_text(page, encoding='utf-8')
    print('wrote', outp)


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('dirs', nargs='+')
    ap.add_argument('--png'); ap.add_argument('--html')
    ap.add_argument('--light', default='#EEEEEA'); ap.add_argument('--dark', default='#161616')
    ap.add_argument('--cell', type=int, default=420)
    ap.add_argument('--group', action='store_true')
    a = ap.parse_args()
    files = collect(a.dirs)
    if not files:
        sys.exit('no images found')
    if not (a.png or a.html):
        a.png = 'sheet.png'
    if a.png:
        png_sheet(files, a.png, a.light, a.dark, a.cell)
    if a.html:
        html_sheet(files, a.html, a.light, a.dark, a.group)


if __name__ == '__main__':
    import signal
    if hasattr(signal, 'SIGPIPE'):
        signal.signal(signal.SIGPIPE, signal.SIG_DFL)
    main()
