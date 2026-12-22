#!/usr/bin/env python3
"""Generate images with whatever image tool is set up: the Codex CLI's built-in tool, or an
OpenAI, Gemini, Replicate or fal key (providers.py). With none, it writes the prompts for the
agent's own image tool and says what to do instead.

  python3 sauce_gen.py run MANIFEST.json [--jobs 2] [--only a,b] [--force] [--dry-run]
  python3 sauce_gen.py one NAME --subject "..." [--kind spot] [--aspect square]
                          [--style riso-broadsheet] [--ref shot.png] [--out art/_source]
  python3 sauce_gen.py check            # which providers are set up, and which one runs
  --provider auto|codex|openai|gemini|replicate|fal|prompt   (or SAUCE_IMAGE_PROVIDER)
  python3 sauce_gen.py styles           # list the styles the generator can find

Why it works this way (each point fixed a real failure):
  - Codex never saves anything. Its sandbox refuses to copy out of
    ~/.codex/generated_images, so we read the thread id from --json events and
    copy the image from ~/.codex/generated_images/<thread-id>/ ourselves. That
    also makes parallel jobs safe.
  - The prompt goes in on stdin and stdin is then closed. Codex waits forever on
    an open piped stdin, and a prompt passed through a Windows .cmd shim gets
    mangled by cmd.exe quoting.
  - --ignore-user-config with an explicit model: a user config can pin a model a
    ChatGPT login rejects, and skipping it also skips slow MCP startup.
  - Low reasoning effort: the chat model only has to call the image tool.

Manifest:
  {
    "style": "riso-broadsheet",        # a style id from sauce-styles, or a path to a style folder
    "out": "art/_source",              # relative to the manifest
    "jobs": [
      {"name": "hero", "kind": "plate", "aspect": "landscape", "subject": "..."},
      {"name": "home-desktop", "kind": "direction", "viewport": "desktop",
       "subject": "...", "refs": ["shots/current-home.png"], "variants": 3}
    ]
  }
Job fields: name, subject (required); kind, aspect, viewport, refs, ref_note,
variants, style_block (overrides the style's prompt block for this job).
"""
import argparse, concurrent.futures as cf, datetime as dt, json, os, re, shutil, subprocess, sys, threading, time
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))
import providers
CODEX_HOME = Path(os.environ.get('CODEX_HOME') or Path.home() / '.codex')
GEN_DIR = CODEX_HOME / 'generated_images'
MODEL = os.environ.get('SAUCE_CODEX_MODEL', 'gpt-5.6-sol')
EFFORT = os.environ.get('SAUCE_CODEX_EFFORT', 'low')
TIMEOUT = int(os.environ.get('SAUCE_CODEX_TIMEOUT', '600'))

ASPECTS = {
    'landscape': 'wide landscape, 3:2',
    'portrait': 'tall portrait, 2:3',
    'square': 'square, 1:1',
}

KINDS = {
    'plate': 'One complete scene with a single clear focal point, floating on the empty background: the scene ends or fades out before it reaches the edges, with plain empty background on all four sides, so it can sit on a page with no rectangle around it.',
    'spot': 'A single object or small group, centered, with generous empty background on every side. Nothing touches or crosses the edges of the image.',
    'icon': 'A single simple pictogram, centered, built from a few bold flat shapes that stay legible at 32 pixels. No fine detail, no scene, no ground shadow. Put it on a fully transparent background.',
    'texture': 'A seamless, tileable surface that fills the entire image edge to edge with even density: no focal point, no objects, no vignette, no border. The left edge must continue into the right edge and the top into the bottom.',
    'share': 'Artwork for a 1200x630 social share card. Keep the subject in the right half and leave the left half calm and quiet so a title can be set over it later. Nothing important within 6 percent of any edge.',
    'logo': 'A logo mark in flat vector style: solid shapes, crisp edges, no texture, no gradient, no shadow, no glow, no mockup or background scene. Center it with generous empty space around it, on a perfectly flat pure white #FFFFFF background.',
    'photo': 'A photograph with natural light, real materials and believable detail. No text, no watermark, no borders.',
    'turnaround': 'A design turnaround sheet for one object, on a plain flat light background: the same object drawn four times in a two by two grid at exactly the same scale, proportions and colors: front view, side view, top view, and a three-quarter view from above. Every part of the object is visible and consistent between views. No text, no labels, no arrows, no dimension lines.',
    'exploded': 'An exploded view of one object: its parts pulled apart along the axes they assemble on, aligned and evenly spaced so every part is visible and the order of assembly reads at a glance, seen from three-quarters above. No text, no labels, no arrows, no leader lines.',
    'direction': 'A high-fidelity website design comp of exactly one section, shown flat and straight-on like a screenshot and filling the whole image: no browser chrome, no device frame, no perspective, no hands, no desk. Real, legible text at real sizes, a real navigation bar where the section has one, and believable content for this client. Not a mood board and not several sections squeezed together.',
}
VIEWPORTS = {
    'desktop': 'The canvas is a desktop browser viewport 1440 pixels wide, shown at that scale.',
    'tablet': 'The canvas is a tablet viewport 834 pixels wide, portrait, shown at that scale.',
    'mobile': 'The canvas is a phone screen 390 pixels wide, the whole screen from status bar to bottom, shown at that scale with thumb-sized tap targets.',
}
DEFAULT_ASPECT = {'plate': 'landscape', 'spot': 'square', 'icon': 'square', 'texture': 'square',
                  'share': 'landscape', 'logo': 'square', 'photo': 'landscape', 'direction': 'landscape',
                  'turnaround': 'square', 'exploded': 'portrait'}

print_lock = threading.Lock()


def say(*a):
    with print_lock:
        print(*a, flush=True)


def codex_cmd():
    """argv prefix that runs Codex without going through a Windows .cmd shim."""
    exe = shutil.which('codex')
    if not exe:
        sys.exit('codex not found on PATH. Install it with: npm i -g @openai/codex, then run: codex login')
    p = Path(exe)
    if os.name == 'nt' and p.suffix.lower() in ('.cmd', '.bat', '.ps1', ''):
        js = p.parent / 'node_modules' / '@openai' / 'codex' / 'bin' / 'codex.js'
        node = shutil.which('node')
        if js.exists() and node:
            return [node, str(js)]
        cmd = p.with_suffix('.cmd') if p.suffix == '' else p
        return [str(cmd)]
    return [str(p)]


def aspect_of(job):
    kind = job.get('kind', 'plate')
    if kind == 'direction' and not job.get('aspect'):
        return 'portrait' if job.get('viewport') == 'mobile' else 'landscape'
    return job.get('aspect') or DEFAULT_ASPECT.get(kind, 'landscape')


def build_prompt(job, style_block, comp_block, agent=True):
    kind = job.get('kind', 'plate')
    aspect = aspect_of(job)
    parts = [
        'Use your built-in image generation tool to generate exactly one image.' if agent else '',
        'Do not write code, do not run shell commands, and do not try to save, move or copy the file anywhere.' if agent else '',
        f'Composition: {ASPECTS.get(aspect, aspect)}.',
        f'KIND: {KINDS.get(kind, "")}',
    ]
    if kind == 'direction':
        parts.append(VIEWPORTS.get(job.get('viewport', 'desktop'), ''))
    parts.append(f'SUBJECT: {job["subject"].strip()}')
    block = job.get('style_block') or (comp_block if kind == 'direction' else style_block)
    if block:
        parts.append(f'STYLE: {block.strip()}')
    if job.get('refs'):
        parts.append('REFERENCE: ' + (job.get('ref_note') or
                     'Images are attached. Treat them as the reference for style, palette, type and level of finish; do not copy their layout unless the subject says so.'))
    if agent:
        parts.append('When the image is generated, reply only with the word done.')
    return '\n'.join(p for p in parts if p)


def find_style(style, base):
    """Return (art_block, comp_block, folder) for a style id or folder path."""
    if not style:
        return '', '', None
    cands = [Path(style), base / style]
    roots = [os.environ.get('SAUCE_STYLES'), HERE.parent.parent / 'sauce-styles' / 'styles',
             HERE.resolve().parent.parent / 'sauce-styles' / 'styles']
    cands += [Path(r) / style for r in roots if r]
    for c in cands:
        if c.is_dir() and (c / 'art-style.txt').exists():
            read = lambda n: (c / n).read_text(encoding='utf-8').strip() if (c / n).exists() else ''
            return read('art-style.txt'), read('comp-style.txt'), c
    sys.exit(f'style "{style}" not found. Run: python3 sauce_gen.py styles')


def run_codex(prompt, refs, log_path):
    """One Codex run. Returns (image_path or None, info dict)."""
    argv = codex_cmd() + ['exec']
    for r in refs:
        argv += ['--image', str(r)]
    argv += ['--json', '--ignore-user-config', '--skip-git-repo-check', '-s', 'read-only',
             '-m', MODEL, '-c', f'model_reasoning_effort="{EFFORT}"', '-C', str(log_path.parent), '-']
    started = time.time()
    try:
        cp = subprocess.run(argv, input=prompt, capture_output=True, text=True, encoding='utf-8',
                            errors='replace', timeout=TIMEOUT)
        out, err, code = cp.stdout, cp.stderr, cp.returncode
    except subprocess.TimeoutExpired as e:
        out, err, code = (e.stdout or ''), (e.stderr or ''), 'timeout'
        out = out.decode('utf-8', 'replace') if isinstance(out, bytes) else out
        err = err.decode('utf-8', 'replace') if isinstance(err, bytes) else err
    log_path.write_text(out + '\n--- stderr ---\n' + err, encoding='utf-8')
    thread = None
    for line in out.splitlines():
        try:
            ev = json.loads(line)
        except ValueError:
            continue
        thread = thread or ev.get('thread_id') or (ev.get('thread') or {}).get('id') or ev.get('session_id')
    info = {'thread': thread, 'exit': code, 'seconds': round(time.time() - started)}
    blob = out + err
    m = re.search(r'usage limit[^\n]*?try again at ([^\n."]+)', blob, re.I)
    if m or re.search(r'usage limit|rate limit|quota', blob, re.I) and not thread:
        info['quota'] = (m.group(1).strip() if m else 'unknown')
    img = None
    if thread and (GEN_DIR / thread).is_dir():
        pngs = sorted((GEN_DIR / thread).glob('*.png'), key=lambda p: p.stat().st_mtime)
        img = pngs[-1] if pngs else None
    if not img:
        for m2 in re.finditer(r'([A-Za-z]:\\[^\s"]+?\.png|/[^\s"]+?\.png)', blob):
            p = Path(m2.group(1).replace('\\\\', '\\'))
            if p.exists() and p.stat().st_mtime >= started - 2:
                img = p
    return img, info


def expand(jobs):
    out = []
    for j in jobs:
        n = int(j.get('variants', 1) or 1)
        if n <= 1:
            out.append(dict(j))
        else:
            for k in range(n):
                v = dict(j, name=f'{j["name"]}-{chr(97 + k)}')
                out.append(v)
    return out


def do_job(job, ctx):
    name = job['name']
    dest = ctx['out'] / f'{name}.png'
    if dest.exists() and not ctx['force']:
        say(f'skip   {name} (exists)')
        return name, 'skipped', None
    if ctx['stop'].is_set():
        return name, 'not run (quota)', None
    refs = [(ctx['base'] / r).resolve() for r in job.get('refs', [])]
    missing = [str(r) for r in refs if not r.exists()]
    if missing:
        say(f'FAIL   {name}: missing reference {missing}')
        return name, 'missing ref', None
    provider = ctx['provider']
    prompt = build_prompt(job, ctx['art'], ctx['comp'], agent=provider == 'codex')
    if provider == 'prompt' and not ctx['dry']:
        folder = ctx['out'] / '_prompts'
        folder.mkdir(parents=True, exist_ok=True)
        (folder / f'{name}.txt').write_text(prompt + '\n', encoding='utf-8')
        say(f'prompt {name} -> {folder / (name + ".txt")}  (save the image as {dest})')
        return name, 'prompt', None
    if ctx['dry']:
        say(f'--- {name}\n{prompt}\n')
        return name, 'dry', None
    logs = ctx['out'] / '_logs'
    logs.mkdir(parents=True, exist_ok=True)
    for attempt in (1, 2):
        say(f'gen    {name} (attempt {attempt}) {dt.datetime.now():%H:%M:%S}')
        if provider == 'codex':
            img, info = run_codex(prompt, refs, logs / f'{name}.jsonl')
        else:
            img, info = providers.generate(provider, prompt, refs, aspect_of(job), logs)
            (logs / f'{name}.jsonl').write_text(json.dumps(info), encoding='utf-8')
            if info.get('refs_dropped'):
                say(f'note   {name}: {provider} takes no reference images; the refs were left out')
        if info.get('quota'):
            ctx['stop'].set()
            say(f'QUOTA  {name}: usage limit, try again at {info["quota"]}. Stopping the batch.')
            return name, 'quota', info
        if img:
            shutil.copy2(img, dest)
            rec = {'name': name, 'kind': job.get('kind', 'plate'), 'file': dest.name, 'source': str(img),
                   'thread': info['thread'], 'provider': provider, 'model': info.get('model') or MODEL, 'seconds': info['seconds'],
                   'made': dt.datetime.now().isoformat(timespec='seconds'), 'prompt': prompt,
                   'refs': [str(r) for r in refs], 'style': ctx['style_name']}
            (logs / f'{name}.json').write_text(json.dumps(rec, indent=1), encoding='utf-8')
            say(f'ok     {name} -> {dest} ({info["seconds"]}s)')
            return name, 'ok', rec
        say(f'miss   {name}: no image (exit {info["exit"]}); see {logs / (name + ".jsonl")}')
    return name, 'failed', None


def run(manifest_path, args):
    mp = Path(manifest_path).resolve()
    m = json.loads(mp.read_text(encoding='utf-8'))
    base = mp.parent
    art, comp, folder = find_style(m.get('style'), base)
    if m.get('style_block'):
        art = m['style_block']
    out = (base / (args.out or m.get('out') or 'art/_source')).resolve()
    out.mkdir(parents=True, exist_ok=True)
    jobs = expand(m['jobs'])
    if args.only:
        keep = set(args.only.split(','))
        jobs = [j for j in jobs if j['name'] in keep or j['name'].rsplit('-', 1)[0] in keep]
    for j in jobs:
        if not j.get('name') or not j.get('subject'):
            sys.exit(f'every job needs a name and a subject: {j}')
        if j['subject'].lstrip().upper().startswith('WRITE:'):
            sys.exit(f'job "{j["name"]}" still has a template subject ("WRITE: ..."). '
                     'Replace it with a real subject from the client\'s world first.')
    provider = providers.choose(getattr(args, 'provider', None))
    ctx = {'out': out, 'base': base, 'art': art, 'comp': comp, 'force': args.force, 'dry': args.dry_run,
           'stop': threading.Event(), 'style_name': m.get('style', ''), 'provider': provider}
    model = f'{MODEL}, effort {EFFORT}' if provider == 'codex' else providers.MODELS.get(provider, 'none')
    say(f'{len(jobs)} job(s) -> {out}  provider {provider} ({model}), {args.jobs} at a time'
        + (f'\nstyle {folder}' if folder else ''))
    with cf.ThreadPoolExecutor(max_workers=max(1, args.jobs)) as ex:
        results = list(ex.map(lambda j: do_job(j, ctx), jobs))
    done = [r for r in results if r[1] == 'ok']
    lock = out / 'generated.json'
    old = json.loads(lock.read_text(encoding='utf-8')) if lock.exists() else {}
    for _, _, rec in done:
        old[rec['name']] = {k: rec[k] for k in ('kind', 'file', 'thread', 'provider', 'model', 'made', 'style')}
    if done:
        lock.write_text(json.dumps(old, indent=1), encoding='utf-8')
    bad = [f'{n}: {s}' for n, s, _ in results if s not in ('ok', 'skipped', 'dry', 'prompt')]
    say(f'\n{len(done)} made, {sum(r[1] == "skipped" for r in results)} skipped, {len(bad)} not made')
    for b in bad:
        say('  ' + b)
    if any(r[1] == 'prompt' for r in results):
        say(NO_PROVIDER)
        return 4
    return 3 if any('quota' in b for b in bad) else (1 if bad else 0)


NO_PROVIDER = '''
No image generator is set up, so nothing was generated. In this order:
  1. If you, the agent, have an image tool of your own, give it each prompt in _prompts/ and save
     the result under the name printed above, then run sauce_art.py as usual.
  2. Otherwise use real pictures: the client's own, then public-domain pictures of the subject's
     world (references/sourcing.md), and tell the person that is what you used.
  3. Draw what no picture exists of, in the style (references/drawn.md). Tell the person too.
To generate, set up one of: codex (npm i -g @openai/codex, codex login), OPENAI_API_KEY,
GEMINI_API_KEY, REPLICATE_API_TOKEN or FAL_KEY.'''


def check():
    have = providers.available()
    print('providers set up:', ', '.join(have) or 'none')
    print('would run:', providers.choose(None))
    for name in have:
        if name != 'codex':
            print(f'  {name}: model {providers.MODELS[name]}')
    if 'codex' not in have:
        return
    print('codex:', ' '.join(codex_cmd()))
    v = subprocess.run(codex_cmd() + ['--version'], capture_output=True, text=True)
    print('version:', (v.stdout or v.stderr).strip())
    f = subprocess.run(codex_cmd() + ['features', 'list'], capture_output=True, text=True)
    line = next((l for l in f.stdout.splitlines() if l.startswith('image_generation')), 'image_generation: not listed')
    print('feature:', ' '.join(line.split()))
    s = subprocess.run(codex_cmd() + ['login', 'status'], capture_output=True, text=True)
    print('login:', (s.stdout or s.stderr).strip().splitlines()[-1] if (s.stdout or s.stderr).strip() else 'unknown')
    print('images land in:', GEN_DIR)
    print('model:', MODEL, '| effort:', EFFORT, '| timeout:', TIMEOUT, 's')


def list_styles():
    seen = set()
    for root in [os.environ.get('SAUCE_STYLES'), HERE.parent.parent / 'sauce-styles' / 'styles',
                 HERE.resolve().parent.parent / 'sauce-styles' / 'styles']:
        if root and Path(root).is_dir():
            for d in sorted(Path(root).iterdir()):
                if (d / 'art-style.txt').exists() and d.name not in seen and not d.name.startswith('_'):
                    seen.add(d.name)
                    print(f'{d.name:20s} {d}')
    if not seen:
        print('no styles found; set SAUCE_STYLES to a folder of style folders')


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    sub = ap.add_subparsers(dest='cmd', required=True)
    r = sub.add_parser('run', help='run every job in a manifest')
    r.add_argument('manifest')
    o = sub.add_parser('one', help='generate a single image')
    o.add_argument('name')
    o.add_argument('--subject', required=True)
    o.add_argument('--kind', default='plate', choices=sorted(KINDS))
    o.add_argument('--aspect', choices=sorted(ASPECTS))
    o.add_argument('--viewport', choices=sorted(VIEWPORTS))
    o.add_argument('--style')
    o.add_argument('--ref', action='append', default=[])
    o.add_argument('--variants', type=int, default=1)
    for p in (r, o):
        p.add_argument('--out')
        p.add_argument('--jobs', type=int, default=int(os.environ.get('SAUCE_JOBS', '2')))
        p.add_argument('--only')
        p.add_argument('--force', action='store_true')
        p.add_argument('--dry-run', action='store_true', help='print the prompts, generate nothing')
        p.add_argument('--provider', help='auto (default), codex, openai, gemini, replicate, fal, or prompt')
    sub.add_parser('check', help='which image providers are set up, and which one runs')
    sub.add_parser('styles', help='list styles the generator can find')
    a = ap.parse_args()
    if a.cmd == 'check':
        return check()
    if a.cmd == 'styles':
        return list_styles()
    if a.cmd == 'one':
        job = {'name': a.name, 'subject': a.subject, 'kind': a.kind, 'variants': a.variants,
               'refs': [str(Path(x).resolve()) for x in a.ref]}
        if a.aspect: job['aspect'] = a.aspect
        if a.viewport: job['viewport'] = a.viewport
        tmp = Path(a.out or 'art/_source').resolve()
        tmp.mkdir(parents=True, exist_ok=True)
        mf = tmp / f'_one-{a.name}.json'
        mf.write_text(json.dumps({'style': a.style, 'out': '.', 'jobs': [job]}), encoding='utf-8')
        a.out = None
        try:
            return run(mf, a)
        finally:
            mf.unlink(missing_ok=True)
    return run(a.manifest, a)


if __name__ == '__main__':
    import signal
    if hasattr(signal, 'SIGPIPE'):
        signal.signal(signal.SIGPIPE, signal.SIG_DFL)
    sys.exit(main() or 0)
