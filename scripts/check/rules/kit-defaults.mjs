import { lineOf, problem } from '../repo.mjs';

const KIT_CSS = /^skills\/[^/]+\/(kit|assets)\/.+\.css$/;
const RULE = /([^{}]+)\{([^{}]*)\}/g;
const LAYOUT = /(^|;)\s*(display|flex-direction|grid-template-columns|gap)\s*:/;
const BARE_ELEMENT = /(^|[\s>+~])(a|button|li|ul|ol|img|span|p|svg)(:[\w-]+(\([^)]*\))?)*\s*$/;

const topLevel = (list) => {
  const parts = [];
  let depth = 0;
  let start = 0;
  [...list].forEach((char, index) => {
    if (char === '(') depth += 1;
    if (char === ')') depth -= 1;
    if (char === ',' && depth === 0) {
      parts.push(list.slice(start, index));
      start = index + 1;
    }
  });
  return [...parts, list.slice(start)].map((part) => part.trim());
};

const pageOwned = (selector) => !selector.startsWith(':where(') && !selector.includes('.') && BARE_ELEMENT.test(selector);

const stripComments = (css) => css.replace(/\/\*[\s\S]*?\*\//g, (comment) => comment.replace(/[^\n]/g, ' '));

export default {
  id: 'kit-defaults',
  about: 'Kit CSS that lays out elements the page owns (links, buttons, list items with no kit class) keeps its specificity at zero with :where(), so the page wins.',
  run(repo) {
    return repo.files.filter((file) => KIT_CSS.test(file)).flatMap((file) => {
      const css = stripComments(repo.read(file));
      return [...css.matchAll(RULE)].flatMap((match) => {
        const [, selectorList, body] = match;
        if (!LAYOUT.test(body) || /@/.test(selectorList)) return [];
        const loud = topLevel(selectorList).filter(pageOwned);
        return loud.length ? [problem(file, `sets layout on ${loud.join(', ')}; wrap it in :where()`, lineOf(css, match.index + match[0].length - match[0].trimStart().length))] : [];
      });
    });
  },
};
