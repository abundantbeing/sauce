import { lineOf, problem } from '../repo.mjs';

const HIDDEN = /\.(?:sr-only|visually-hidden)\b/g;

export function hiddenRules(text) {
  const seen = new Set();
  const rules = [];
  for (const { index } of text.matchAll(HIDDEN)) {
    const start = Math.max(text.lastIndexOf('{', index), text.lastIndexOf('}', index)) + 1;
    const open = text.indexOf('{', index);
    const close = text.indexOf('}', index);
    if (open < 0 || close < open || seen.has(start)) continue;
    seen.add(start);
    const selector = text.slice(start, open);
    rules.push({ selector: selector.trim(), body: text.slice(open + 1, close), at: start + selector.length - selector.trimStart().length });
  }
  return rules;
}

export default {
  id: 'hidden-text-inset',
  about: 'A visually hidden class (.sr-only, .visually-hidden) that is absolutely positioned also sets where it sits (top and left, or inset), or Chrome can place it at the far end of a flex row and the page scrolls sideways.',
  run(repo) {
    return repo.textFiles.filter((file) => /\.(css|html)$/.test(file)).flatMap((file) => {
      const text = repo.read(file);
      return hiddenRules(text)
        .filter(({ body }) => /position\s*:\s*absolute/.test(body) && !/(^|;|\s)(inset|top|left|inset-inline-start|inset-block-start)\s*:/.test(body))
        .map(({ selector, at }) => problem(file, `${selector} is absolutely positioned with no top and left (or inset)`, lineOf(text, at)));
    });
  },
};
