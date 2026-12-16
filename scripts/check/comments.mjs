const KIND = { '.js': 'js', '.mjs': 'js', '.cjs': 'js', '.ts': 'js', '.tsx': 'js', '.css': 'css', '.py': 'py', '.sh': 'sh', '.html': 'html', '.ps1': 'ps', '.psm1': 'ps' };

export const kindOf = (file) => KIND[(file.match(/\.[a-z0-9]+$/i) || [''])[0].toLowerCase()];

const BEFORE_REGEX = new Set(['return', 'typeof', 'instanceof', 'in', 'of', 'new', 'delete', 'void', 'throw', 'case', 'do', 'else', 'yield', 'await']);

function scanJs(text, from = 0, to = text.length, literals = []) {
  const found = [];
  const modes = ['code'];
  const depth = [0];
  const opened = [];
  let last = '';
  let i = from;
  const slashIsRegex = () => !last || (/[^\w$)\]}]$/.test(last) && !/^\d/.test(last)) || BEFORE_REGEX.has(last);
  while (i < to) {
    const c = text[i];
    const mode = modes[modes.length - 1];
    if (mode === 'template') {
      if (c === '\\') { i += 2; continue; }
      if (c === '`') { literals.push({ start: opened.pop(), end: i }); modes.pop(); depth.pop(); last = '`'; i += 1; continue; }
      if (c === '$' && text[i + 1] === '{') { literals.push({ start: opened[opened.length - 1], end: i }); modes.push('code'); depth.push(0); last = '{'; i += 2; continue; }
      i += 1;
      continue;
    }
    if (c === '/' && text[i + 1] === '/') {
      const end = text.indexOf('\n', i);
      const stop = end === -1 || end > to ? to : end;
      found.push({ start: i, end: stop, block: false });
      i = stop;
      continue;
    }
    if (c === '/' && text[i + 1] === '*') {
      const end = text.indexOf('*/', i + 2);
      const stop = end === -1 ? to : end + 2;
      found.push({ start: i, end: stop, block: true });
      i = stop;
      continue;
    }
    if (c === '\'' || c === '"') {
      let j = i + 1;
      while (j < to && text[j] !== c && text[j] !== '\n') j += text[j] === '\\' ? 2 : 1;
      literals.push({ start: i + 1, end: Math.min(j, to) });
      i = j + 1;
      last = c;
      continue;
    }
    if (c === '`') { modes.push('template'); depth.push(0); opened.push(i + 1); i += 1; continue; }
    if (c === '/' && slashIsRegex()) {
      let j = i + 1;
      let inClass = false;
      while (j < to && text[j] !== '\n') {
        if (text[j] === '\\') { j += 2; continue; }
        if (text[j] === '[') inClass = true;
        else if (text[j] === ']') inClass = false;
        else if (text[j] === '/' && !inClass) break;
        j += 1;
      }
      j += 1;
      while (j < to && /[a-z]/i.test(text[j])) j += 1;
      i = j;
      last = 'regex';
      continue;
    }
    if (c === '{') depth[depth.length - 1] += 1;
    if (c === '}') {
      if (modes.length > 1 && depth[depth.length - 1] === 0) { modes.pop(); depth.pop(); opened[opened.length - 1] = i + 1; i += 1; continue; }
      depth[depth.length - 1] -= 1;
    }
    if (/\s/.test(c)) { i += 1; continue; }
    if (/[\w$]/.test(c)) {
      let j = i;
      while (j < to && /[\w$]/.test(text[j])) j += 1;
      last = text.slice(i, j);
      i = j;
      continue;
    }
    last = c;
    i += 1;
  }
  return found;
}

function scanCss(text, from = 0, to = text.length) {
  const found = [];
  let i = from;
  while (i < to) {
    const c = text[i];
    if (c === '/' && text[i + 1] === '*') {
      const end = text.indexOf('*/', i + 2);
      const stop = end === -1 ? to : end + 2;
      found.push({ start: i, end: stop, block: true });
      i = stop;
    } else if (c === '"' || c === '\'') {
      let j = i + 1;
      while (j < to && text[j] !== c && text[j] !== '\n') j += text[j] === '\\' ? 2 : 1;
      i = j + 1;
    } else i += 1;
  }
  return found;
}

function scanPy(text) {
  const found = [];
  let i = 0;
  while (i < text.length) {
    const c = text[i];
    if (c === '#') {
      const end = text.indexOf('\n', i);
      const stop = end === -1 ? text.length : end;
      const firstLine = i === 0 && text[1] === '!';
      const coding = /^#.*coding[:=]/.test(text.slice(i, stop)) && text.slice(0, i).split('\n').length <= 2;
      if (!firstLine && !coding) found.push({ start: i, end: stop, block: false });
      i = stop;
    } else if (c === '"' || c === '\'') {
      const triple = text.startsWith(c.repeat(3), i);
      const close = triple ? c.repeat(3) : c;
      let j = i + close.length;
      while (j < text.length && !text.startsWith(close, j) && (triple || text[j] !== '\n')) j += text[j] === '\\' ? 2 : 1;
      i = j + close.length;
    } else i += 1;
  }
  return found;
}

function scanSh(text) {
  const found = [];
  let i = 0;
  while (i < text.length) {
    const c = text[i];
    if (c === '\\') { i += 2; continue; }
    if (c === '\'') { const end = text.indexOf('\'', i + 1); i = end === -1 ? text.length : end + 1; continue; }
    if (c === '"') {
      let j = i + 1;
      while (j < text.length && text[j] !== '"') j += text[j] === '\\' ? 2 : 1;
      i = j + 1;
      continue;
    }
    if (c === '#' && (i === 0 || /[\s;(|&]/.test(text[i - 1])) && !(i === 0 && text[1] === '!')) {
      const end = text.indexOf('\n', i);
      const stop = end === -1 ? text.length : end;
      found.push({ start: i, end: stop, block: false });
      i = stop;
      continue;
    }
    i += 1;
  }
  return found;
}

function scanPs(text) {
  const found = [];
  const hereString = /@(['"])[ \t]*\r?\n/y;
  let i = 0;
  while (i < text.length) {
    const c = text[i];
    if (c === '`') { i += 2; continue; }
    hereString.lastIndex = i;
    const here = hereString.exec(text);
    if (here) {
      const close = text.indexOf(`\n${here[1]}@`, hereString.lastIndex - 1);
      i = close === -1 ? text.length : close + 3;
      continue;
    }
    if (c === '\'') {
      let j = i + 1;
      while (j < text.length && !(text[j] === '\'' && text[j + 1] !== '\'')) j += text[j] === '\'' ? 2 : 1;
      i = j + 1;
      continue;
    }
    if (c === '"') {
      let j = i + 1;
      while (j < text.length && !(text[j] === '"' && text[j + 1] !== '"')) j += text[j] === '`' || text[j] === '"' ? 2 : 1;
      i = j + 1;
      continue;
    }
    if (c === '<' && text[i + 1] === '#') {
      const end = text.indexOf('#>', i + 2);
      const stop = end === -1 ? text.length : end + 2;
      found.push({ start: i, end: stop, block: true });
      i = stop;
      continue;
    }
    if (c === '#' && (i === 0 || /[\s;(){}|&=,]/.test(text[i - 1]))) {
      const end = text.indexOf('\n', i);
      const stop = end === -1 ? text.length : end;
      if (!/^#requires\b/i.test(text.slice(i, stop))) found.push({ start: i, end: stop, block: false });
      i = stop;
      continue;
    }
    i += 1;
  }
  return found;
}

function scanHtml(text) {
  const found = [];
  for (const m of text.matchAll(/<!--[\s\S]*?-->/g)) found.push({ start: m.index, end: m.index + m[0].length, block: true });
  const inside = (at) => found.some((f) => at >= f.start && at < f.end);
  for (const m of text.matchAll(/<(script|style)\b([^>]*)>([\s\S]*?)<\/\1>/gi)) {
    if (inside(m.index)) continue;
    if (m[1].toLowerCase() === 'script' && /type\s*=\s*["']?(?!module|text\/javascript)[\w/+-]+/i.test(m[2])) continue;
    const from = m.index + m[0].indexOf('>') + 1;
    const to = from + m[3].length;
    found.push(...(m[1].toLowerCase() === 'script' ? scanJs(text, from, to) : scanCss(text, from, to)));
  }
  return found.sort((a, b) => a.start - b.start);
}

export function findComments(text, kind) {
  if (kind === 'js') return scanJs(text);
  if (kind === 'css') return scanCss(text);
  if (kind === 'py') return scanPy(text);
  if (kind === 'sh') return scanSh(text);
  if (kind === 'html') return scanHtml(text);
  if (kind === 'ps') return scanPs(text);
  return [];
}

export function jsCode(text) {
  const literals = [];
  const comments = scanJs(text, 0, text.length, literals);
  const chars = text.split('');
  for (const { start, end } of [...comments, ...literals]) for (let k = start; k < end && k < chars.length; k += 1) if (chars[k] !== '\n') chars[k] = ' ';
  return chars.join('');
}
