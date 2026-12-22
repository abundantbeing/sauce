const PAYLOAD_MAYBE = 64;
const PAYLOAD_SURE = 400;
const STAND_IN = 'AAAA';
const SELECTOR_REACH = 4000;
const PAYLOAD_CHARS = new Uint8Array(128);
for (const c of 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/') PAYLOAD_CHARS[c.charCodeAt(0)] = 1;

function isPayload(run) {
  return run.length >= PAYLOAD_SURE || (/[A-Z]/.test(run) && /[a-z]/.test(run) && /[0-9]/.test(run));
}

export function standIns(text) {
  const parts = [];
  let kept = 0, start = 0;
  for (let i = 0; i <= text.length; i++) {
    if (i < text.length && PAYLOAD_CHARS[text.charCodeAt(i)] === 1) continue;
    if (i - start >= PAYLOAD_MAYBE && isPayload(text.slice(start, i))) {
      parts.push(text.slice(kept, start), STAND_IN);
      kept = i;
    }
    start = i + 1;
  }
  return parts.length ? parts.join('') + text.slice(kept) : text;
}

export function settle(raw) {
  const kept = raw.includes('slop-ignore') ? raw.split('\n').map((line) => (line.includes('slop-ignore') ? '' : line)).join('\n') : raw;
  return standIns(kept);
}

function braceBlocks(text) {
  const found = [];
  let before = -1, open = -1;
  for (const { 0: brace, index } of text.matchAll(/[{}]/g)) {
    if (brace === '{') { if (open >= 0) before = open; open = index; continue; }
    if (open > before + 1) found.push({ from: Math.max(before + 1, open - SELECTOR_REACH), open, close: index });
    before = index;
    open = -1;
  }
  return found;
}

let last = { text: null, plain: null, css: null };

function parsed(text) {
  if (last.text === text) return last;
  const plain = [], css = [];
  for (const { from, open, close } of braceBlocks(text)) {
    const head = text.slice(from, open), body = text.slice(open + 1, close);
    const lead = head.match(/^\s*(?:\/\*[\s\S]*?\*\/\s*)*/)[0].length;
    plain.push({ index: from + lead, selector: head.slice(lead).trim(), body });
    css.push({ index: open, sel: (head.split('\n').filter((line) => line.trim()).pop() || '').trim(), body });
  }
  last = { text, plain, css };
  return last;
}

export const blocks = (text) => parsed(text).plain;
export const cssBlocks = (text) => parsed(text).css;

export function blankComments(text) {
  const parts = [];
  let from = 0;
  for (let open = text.indexOf('/*'); open >= 0; open = text.indexOf('/*', from)) {
    const close = text.indexOf('*/', open + 2);
    if (close < 0) break;
    parts.push(text.slice(from, open), text.slice(open, close + 2).replace(/[^\n]/g, ' '));
    from = close + 2;
  }
  return parts.length ? parts.join('') + text.slice(from) : text;
}

export function lineStarts(text) {
  const starts = [0];
  for (let at = text.indexOf('\n'); at >= 0; at = text.indexOf('\n', at + 1)) starts.push(at + 1);
  return starts;
}

export function lineOf(starts, index) {
  let lo = 0, hi = starts.length - 1;
  while (lo < hi) {
    const mid = (lo + hi + 1) >> 1;
    if (starts[mid] <= index) lo = mid; else hi = mid - 1;
  }
  return lo + 1;
}
