const VOID = new Set(['area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'source', 'track', 'wbr']);
const RAW = new Set(['script', 'style', 'noscript', 'textarea', 'title']);
const TAG = /<!--[\s\S]*?-->|<(\/?)([a-z][\w:-]*)((?:\s+[^\s=>/]+(?:\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>"']+))?|\s*\/)*)\s*>/gi;
const ATTRIBUTE = /([^\s=/]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"']+)))?/g;

function readAttributes(source) {
  const attributes = {};
  for (const [, name, double, single, bare] of source.matchAll(ATTRIBUTE)) attributes[name.toLowerCase()] = double ?? single ?? bare ?? '';
  return attributes;
}

export function parsePage(html) {
  const root = { tag: '#page', attributes: {}, children: [], parent: null, text: '' };
  let at = root;
  let from = 0;
  const tags = new RegExp(TAG);
  for (let match = tags.exec(html); match; match = tags.exec(html)) {
    at.text += html.slice(from, match.index);
    from = tags.lastIndex;
    const [, closing, name, rest] = match;
    if (!name) continue;
    const tag = name.toLowerCase();
    if (tag === 'br') at.text += ' ';
    if (closing) {
      let open = at;
      while (open.parent && open.tag !== tag) open = open.parent;
      if (open.parent) at = open.parent;
      continue;
    }
    const node = { tag, attributes: readAttributes(rest), children: [], parent: at, text: '' };
    at.children.push(node);
    if (RAW.has(tag)) {
      const end = html.toLowerCase().indexOf(`</${tag}`, from);
      node.text = html.slice(from, end === -1 ? html.length : end);
      from = end === -1 ? html.length : html.indexOf('>', end) + 1;
      tags.lastIndex = from;
    } else if (!VOID.has(tag) && !/\/\s*$/.test(rest)) at = node;
  }
  return root;
}

export function walk(node, visit) {
  visit(node);
  for (const child of node.children) walk(child, visit);
}

export function all(root, test) {
  const found = [];
  walk(root, (node) => { if (test(node)) found.push(node); });
  return found;
}

export function within(node, test) {
  for (let up = node; up; up = up.parent) if (test(up)) return true;
  return false;
}

export function nameOf(node) {
  if (node.attributes['aria-label']) return node.attributes['aria-label'];
  const words = [];
  walk(node, (part) => { if (!RAW.has(part.tag) || part === node) words.push(part.text); });
  return words.join(' ').replace(/\s+/g, ' ').trim();
}

function blockEnd(css, open) {
  let depth = 0;
  for (let at = open; at < css.length; at += 1) {
    const char = css[at];
    if (char === '"' || char === "'") {
      at = css.indexOf(char, at + 1);
      if (at === -1) return css.length;
    } else if (char === '{') depth += 1;
    else if (char === '}') {
      depth -= 1;
      if (!depth) return at;
    }
  }
  return css.length;
}

function splitList(text, mark) {
  const parts = [];
  let depth = 0;
  let part = '';
  for (const char of text) {
    if ('([{'.includes(char)) depth += 1;
    if (')]}'.includes(char)) depth -= 1;
    if (char === mark && !depth) { parts.push(part); part = ''; } else part += char;
  }
  return [...parts, part].map((piece) => piece.trim()).filter(Boolean);
}

function featureHolds(feature, screen) {
  const [name, value = ''] = feature.replace(/^\(|\)$/g, '').split(':').map((part) => part.trim());
  const length = parseFloat(value) * (/r?em$/.test(value) ? 16 : 1);
  if (name === 'min-width') return screen.width >= length;
  if (name === 'max-width') return screen.width <= length;
  if (name === 'min-height') return screen.height >= length;
  if (name === 'max-height') return screen.height <= length;
  if (name === 'orientation') return (value === 'portrait') === (screen.height >= screen.width);
  if (name === 'min-aspect-ratio' || name === 'max-aspect-ratio') {
    const [across, down = 1] = value.split('/').map(Number);
    const ratio = screen.width / screen.height;
    return name === 'min-aspect-ratio' ? ratio >= across / down : ratio <= across / down;
  }
  if (name === 'pointer' || name === 'any-pointer') return value === (screen.touch ? 'coarse' : 'fine');
  if (name === 'hover' || name === 'any-hover') return value === (screen.touch ? 'none' : 'hover');
  if (name === 'forced-colors') return value === 'none';
  if (name === 'prefers-reduced-motion') return value === 'no-preference';
  return false;
}

export function mediaHolds(query, screen) {
  return splitList(query, ',').some((part) => {
    const negated = /^not\s/i.test(part);
    const terms = part.replace(/^(?:not|only)\s+/i, '').split(/\band\b/i).map((term) => term.trim()).filter(Boolean);
    const holds = terms.every((term) => (term.startsWith('(') ? featureHolds(term, screen) : term === 'screen' || term === 'all'));
    return holds !== negated;
  });
}

export function rulesFor(css, screen) {
  const rules = [];
  const plain = css.replace(/\/\*[\s\S]*?\*\//g, '');
  let at = 0;
  while (at < plain.length) {
    const open = plain.indexOf('{', at);
    if (open === -1) break;
    const head = plain.slice(at, open).split(';').pop().trim();
    const end = blockEnd(plain, open);
    const body = plain.slice(open + 1, end);
    if (/^@media/i.test(head)) { if (mediaHolds(head.slice(6), screen)) rules.push(...rulesFor(body, screen)); }
    else if (/^@(?:supports|layer|container)/i.test(head)) rules.push(...rulesFor(body, screen));
    else if (!head.startsWith('@')) rules.push({ selectors: splitList(head, ','), body });
    at = end + 1;
  }
  return rules;
}

const PART = /::?[\w-]+(?:\((?:[^()]|\([^()]*\))*\))?|\[[^\]]*\]|[#.][\w-]+|\*|[a-z][\w-]*/gi;

function splitSelector(selector) {
  const steps = [];
  let depth = 0;
  let compound = '';
  let link = '';
  const push = () => { if (compound) { steps.push({ link: steps.length ? link || ' ' : '', compound }); compound = ''; link = ''; } };
  for (const char of selector.trim()) {
    if ('(['.includes(char)) depth += 1;
    if (')]'.includes(char)) depth -= 1;
    if (!depth && /[\s>+~]/.test(char)) { push(); if (char.trim()) link = char; } else compound += char;
  }
  push();
  return steps;
}

function attributeHolds(node, source) {
  const [, name, sign, double, single, bare] = /^\[\s*([\w:-]+)\s*(?:([~|^$*]?=)\s*(?:"([^"]*)"|'([^']*)'|([^\s\]]+)))?/.exec(source) ?? [];
  const value = node.attributes[name?.toLowerCase()];
  if (value === undefined) return false;
  if (!sign) return true;
  const wanted = double ?? single ?? bare;
  if (sign === '=') return value === wanted;
  if (sign === '^=') return value.startsWith(wanted);
  if (sign === '$=') return value.endsWith(wanted);
  if (sign === '*=') return value.includes(wanted);
  if (sign === '~=') return value.split(/\s+/).includes(wanted);
  return value === wanted || value.startsWith(`${wanted}-`);
}

function placeHolds(place, position) {
  const value = place.replace(/\s/g, '').replace('odd', '2n+1').replace('even', '2n');
  const [, step, start] = /^(?:([+-]?\d*)n)?([+-]?\d+)?$/.exec(value) ?? [];
  if (step === undefined) return position === Number(start);
  const every = step === '' || step === '+' ? 1 : step === '-' ? -1 : Number(step);
  const rest = position - Number(start ?? 0);
  return every ? rest % every === 0 && rest / every >= 0 : rest === 0;
}

function pseudoHolds(node, source) {
  const [, name, inside] = /^::?([\w-]+)(?:\(([\s\S]*)\))?$/.exec(source) ?? [];
  if (name === 'is' || name === 'where') return splitList(inside, ',').some((selector) => matches(node, selector));
  if (name === 'not') return !splitList(inside, ',').some((selector) => matches(node, selector));
  if (name === 'root') return node.tag === 'html';
  if (name === 'first-child') return node.parent?.children[0] === node;
  if (name === 'last-child') return node.parent?.children.at(-1) === node;
  if (name === 'nth-child') return placeHolds(inside, (node.parent?.children.indexOf(node) ?? -1) + 1);
  return false;
}

function compoundHolds(node, compound) {
  if (node.tag === '#page') return false;
  return (compound.match(PART) ?? []).every((part) => {
    if (part[0] === ':') return pseudoHolds(node, part);
    if (part[0] === '[') return attributeHolds(node, part);
    if (part[0] === '#') return node.attributes.id === part.slice(1);
    if (part[0] === '.') return (node.attributes.class ?? '').split(/\s+/).includes(part.slice(1));
    return part === '*' || node.tag === part.toLowerCase();
  });
}

export function matches(node, selector) {
  const steps = splitSelector(selector);
  const holds = (at, index) => {
    if (!at || !compoundHolds(at, steps[index].compound)) return false;
    if (!index) return true;
    const { link } = steps[index];
    if (link === '>') return holds(at.parent, index - 1);
    if (link === '+' || link === '~') {
      const before = (at.parent?.children ?? []).slice(0, at.parent?.children.indexOf(at));
      return (link === '+' ? before.slice(-1) : before).some((sibling) => holds(sibling, index - 1));
    }
    for (let up = at.parent; up; up = up.parent) if (holds(up, index - 1)) return true;
    return false;
  };
  return steps.length > 0 && holds(node, steps.length - 1);
}

export function weight(selector) {
  const total = [0, 0, 0];
  for (const part of selector.match(PART) ?? []) {
    const inner = /^:(is|not|has|where)\(([\s\S]*)\)$/.exec(part);
    if (inner) {
      if (inner[1] === 'where') continue;
      const heaviest = splitList(inner[2], ',').map(weight).sort(heavier).at(-1) ?? [0, 0, 0];
      heaviest.forEach((value, index) => { total[index] += value; });
    } else if (part[0] === '#') total[0] += 1;
    else if (part.startsWith('::')) total[2] += 1;
    else if ('.[:'.includes(part[0])) total[1] += 1;
    else if (part !== '*') total[2] += 1;
  }
  return total;
}

function heavier(a, b) {
  return a[0] - b[0] || a[1] - b[1] || a[2] - b[2];
}

export function winner(node, property, rules) {
  let best = null;
  const declared = new RegExp(`(?:^|[;{\\s])${property}\\s*:\\s*([^;!}]+)(!important)?`, 'gi');
  for (const { selectors, body } of rules) {
    const last = [...body.matchAll(declared)].at(-1);
    if (!last) continue;
    for (const selector of selectors) {
      if (/::/.test(selector) || !matches(node, selector)) continue;
      const claim = { value: last[1].trim(), important: Boolean(last[2]), weight: weight(selector) };
      if (!best || claim.important > best.important || (claim.important === best.important && heavier(claim.weight, best.weight) >= 0)) best = claim;
    }
  }
  return best?.value;
}

export function shown(node, rules) {
  for (let at = node; at && at.tag !== '#page'; at = at.parent) {
    const display = winner(at, 'display', rules);
    if (display === 'none') return false;
    if (!display && ('hidden' in at.attributes || (at.tag === 'dialog' && !('open' in at.attributes)))) return false;
  }
  return true;
}
