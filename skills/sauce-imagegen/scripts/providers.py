import base64, json, mimetypes, os, shutil, time, urllib.request, uuid
from pathlib import Path

ORDER = ['codex', 'openai', 'gemini', 'replicate', 'fal']
KEYS = {
    'openai': ['OPENAI_API_KEY'],
    'gemini': ['GEMINI_API_KEY', 'GOOGLE_API_KEY'],
    'replicate': ['REPLICATE_API_TOKEN'],
    'fal': ['FAL_KEY'],
}
MODELS = {
    'openai': os.environ.get('SAUCE_OPENAI_MODEL', 'gpt-image-1'),
    'gemini': os.environ.get('SAUCE_GEMINI_MODEL', 'gemini-2.5-flash-image'),
    'replicate': os.environ.get('SAUCE_REPLICATE_MODEL', 'black-forest-labs/flux-1.1-pro'),
    'fal': os.environ.get('SAUCE_FAL_MODEL', 'fal-ai/flux/dev'),
}
REFS = {'codex', 'openai', 'gemini'}
OPENAI_SIZE = {'landscape': '1536x1024', 'portrait': '1024x1536', 'square': '1024x1024'}
RATIO = {'landscape': '3:2', 'portrait': '2:3', 'square': '1:1'}
FAL_SIZE = {'landscape': 'landscape_4_3', 'portrait': 'portrait_4_3', 'square': 'square_hd'}
TIMEOUT = int(os.environ.get('SAUCE_API_TIMEOUT', '300'))


def key(name):
    return next((os.environ[k] for k in KEYS.get(name, []) if os.environ.get(k)), None)


def available():
    found = []
    if shutil.which('codex'):
        found.append('codex')
    found += [p for p in ORDER[1:] if key(p)]
    return found


def choose(wanted=None):
    wanted = (wanted or os.environ.get('SAUCE_IMAGE_PROVIDER') or 'auto').lower()
    if wanted == 'prompt':
        return 'prompt'
    have = available()
    if wanted == 'auto':
        return have[0] if have else 'prompt'
    if wanted not in ORDER:
        raise SystemExit(f'unknown provider "{wanted}". One of: auto, prompt, {", ".join(ORDER)}')
    if wanted not in have:
        need = 'codex on PATH' if wanted == 'codex' else ' or '.join(KEYS[wanted])
        raise SystemExit(f'provider "{wanted}" is not set up here: it needs {need}')
    return wanted


def _post(url, body, headers, raw=False):
    data = body if raw else json.dumps(body).encode()
    req = urllib.request.Request(url, data=data, headers=headers, method='POST')
    with urllib.request.urlopen(req, timeout=TIMEOUT) as r:
        return json.loads(r.read().decode())


def _get(url, headers=None):
    with urllib.request.urlopen(urllib.request.Request(url, headers=headers or {}), timeout=TIMEOUT) as r:
        return r.read()


def _multipart(fields, files):
    edge = uuid.uuid4().hex
    out = bytearray()
    for k, v in fields.items():
        out += f'--{edge}\r\nContent-Disposition: form-data; name="{k}"\r\n\r\n{v}\r\n'.encode()
    for k, p in files:
        mime = mimetypes.guess_type(str(p))[0] or 'image/png'
        out += f'--{edge}\r\nContent-Disposition: form-data; name="{k}"; filename="{Path(p).name}"\r\nContent-Type: {mime}\r\n\r\n'.encode()
        out += Path(p).read_bytes() + b'\r\n'
    out += f'--{edge}--\r\n'.encode()
    return bytes(out), f'multipart/form-data; boundary={edge}'


def openai(prompt, refs, aspect):
    auth = {'Authorization': f'Bearer {key("openai")}'}
    size = OPENAI_SIZE.get(aspect, '1024x1024')
    if refs:
        body, ctype = _multipart({'model': MODELS['openai'], 'prompt': prompt, 'size': size}, [('image[]', r) for r in refs])
        res = _post('https://api.openai.com/v1/images/edits', body, {**auth, 'Content-Type': ctype}, raw=True)
    else:
        res = _post('https://api.openai.com/v1/images/generations', {'model': MODELS['openai'], 'prompt': prompt, 'size': size, 'n': 1}, {**auth, 'Content-Type': 'application/json'})
    item = res['data'][0]
    return base64.b64decode(item['b64_json']) if item.get('b64_json') else _get(item['url'])


def gemini(prompt, refs, aspect):
    parts = [{'text': prompt}]
    for r in refs:
        parts.append({'inline_data': {'mime_type': mimetypes.guess_type(str(r))[0] or 'image/png', 'data': base64.b64encode(Path(r).read_bytes()).decode()}})
    body = {'contents': [{'parts': parts}], 'generationConfig': {'responseModalities': ['IMAGE'], 'imageConfig': {'aspectRatio': RATIO.get(aspect, '1:1')}}}
    url = f'https://generativelanguage.googleapis.com/v1beta/models/{MODELS["gemini"]}:generateContent'
    res = _post(url, body, {'x-goog-api-key': key('gemini'), 'Content-Type': 'application/json'})
    for part in res['candidates'][0]['content']['parts']:
        blob = part.get('inlineData') or part.get('inline_data')
        if blob:
            return base64.b64decode(blob['data'])
    raise RuntimeError('no image in the reply')


def replicate(prompt, refs, aspect):
    auth = {'Authorization': f'Bearer {key("replicate")}', 'Content-Type': 'application/json', 'Prefer': 'wait'}
    res = _post(f'https://api.replicate.com/v1/models/{MODELS["replicate"]}/predictions', {'input': {'prompt': prompt, 'aspect_ratio': RATIO.get(aspect, '1:1'), 'output_format': 'png'}}, auth)
    deadline = time.time() + TIMEOUT
    while res.get('status') not in ('succeeded', 'failed', 'canceled') and time.time() < deadline:
        time.sleep(2)
        res = json.loads(_get(res['urls']['get'], {'Authorization': auth['Authorization']}).decode())
    if res.get('status') != 'succeeded':
        raise RuntimeError(f'prediction {res.get("status")}: {res.get("error")}')
    out = res['output']
    return _get(out[0] if isinstance(out, list) else out)


def fal(prompt, refs, aspect):
    res = _post(f'https://fal.run/{MODELS["fal"]}', {'prompt': prompt, 'image_size': FAL_SIZE.get(aspect, 'square_hd'), 'num_images': 1}, {'Authorization': f'Key {key("fal")}', 'Content-Type': 'application/json'})
    return _get(res['images'][0]['url'])


API = {'openai': openai, 'gemini': gemini, 'replicate': replicate, 'fal': fal}


def generate(provider, prompt, refs, aspect, dest_dir):
    started = time.time()
    info = {'provider': provider, 'model': MODELS.get(provider), 'thread': None, 'exit': 0}
    try:
        data = API[provider](prompt, refs if provider in REFS else [], aspect)
    except Exception as e:
        text = str(e)
        info.update(exit='error', error=text[:300], seconds=round(time.time() - started))
        if '429' in text or 'quota' in text.lower() or 'rate limit' in text.lower():
            info['quota'] = 'unknown'
        return None, info
    path = Path(dest_dir) / f'{uuid.uuid4().hex}.png'
    path.write_bytes(data)
    info['seconds'] = round(time.time() - started)
    if refs and provider not in REFS:
        info['refs_dropped'] = True
    return path, info
