#!/usr/bin/env python3
"""Capture a stage's poster frames (the no-WebGL and first-paint fallback) from the real render.

  python3 poster.py http://127.0.0.1:8770/path/to/page.html --out path/to/folder
         [--at 0] [--size 1600x1000] [--themes light,dark] [--chrome PATH]

Opens the page in headless Chrome with ?poster=<at>&theme=<theme>, which the page turns into
"poster mode" (only the stage, on a transparent page, at that point of the camera script),
screenshots it with a transparent background, and saves poster-<theme>.webp with real alpha.
The page must support poster mode: see references/build.md, "Poster frames".
"""
import argparse, os, shutil, subprocess, sys, tempfile
from pathlib import Path
from PIL import Image

CANDIDATES = [
    r'C:\Program Files\Google\Chrome\Application\chrome.exe',
    r'C:\Program Files (x86)\Google\Chrome\Application\chrome.exe',
    r'C:\Program Files\Microsoft\Edge\Application\msedge.exe',
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    'google-chrome', 'chromium', 'chromium-browser', 'microsoft-edge',
]


def inside_container():
    is_root = hasattr(os, 'getuid') and os.getuid() == 0
    return is_root or Path('/.dockerenv').exists() or Path('/run/.containerenv').exists() or bool(os.environ.get('CI'))


def chrome_flags(extra):
    sandbox = ['--no-sandbox'] if inside_container() or os.environ.get('SAUCE_NO_SANDBOX') else []
    return [*sandbox, *os.environ.get('SAUCE_CHROME_ARGS', '').split(), *extra]


def find_chrome(given):
    for c in ([given] if given else []) + [os.environ.get('CHROME_PATH')] + CANDIDATES:
        if c and (Path(c).exists() or shutil.which(c)):
            return shutil.which(c) or c
    sys.exit('Chrome or Edge not found; pass --chrome PATH or set CHROME_PATH')


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('url'); ap.add_argument('--out', required=True)
    ap.add_argument('--at', default='0'); ap.add_argument('--size', default='1600x1000')
    ap.add_argument('--themes', default='light,dark'); ap.add_argument('--chrome')
    ap.add_argument('--chrome-arg', action='append', default=[])
    ap.add_argument('--quality', type=int, default=86)
    a = ap.parse_args()
    chrome = find_chrome(a.chrome)
    w, h = a.size.lower().split('x')
    out = Path(a.out); out.mkdir(parents=True, exist_ok=True)
    sep = '&' if '?' in a.url else '?'
    for theme in [t for t in a.themes.split(',') if t]:
        with tempfile.TemporaryDirectory() as td:
            shot = Path(td) / 'shot.png'
            cmd = [chrome, *chrome_flags(a.chrome_arg), '--headless=new', '--hide-scrollbars', '--disable-gpu-sandbox',
                   '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist',
                   f'--user-data-dir={Path(td) / "profile"}', f'--window-size={w},{h}',
                   '--default-background-color=00000000', '--virtual-time-budget=12000',
                   f'--screenshot={shot}', f'{a.url}{sep}poster={a.at}&theme={theme}']
            subprocess.run(cmd, capture_output=True, timeout=120)
            if not shot.exists():
                sys.exit(f'no screenshot for {theme}; try running the command by hand:\n' + ' '.join(cmd))
            im = Image.open(shot).convert('RGBA')
            alpha = im.getchannel('A')
            if alpha.getextrema()[0] == 255:
                print(f'warning: {theme} poster is fully opaque; is the page background transparent in poster mode?')
            dest = out / f'poster-{theme}.webp'
            im.save(dest, 'WEBP', quality=a.quality, alpha_quality=80, method=6)
            print(f'{dest}  {im.width}x{im.height}')


if __name__ == '__main__':
    import signal
    if hasattr(signal, 'SIGPIPE'):
        signal.signal(signal.SIGPIPE, signal.SIG_DFL)
    main()
