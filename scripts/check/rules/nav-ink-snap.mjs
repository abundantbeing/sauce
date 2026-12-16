import { lineOf, problem } from '../repo.mjs';

const KIT_CSS = /^skills\/[^/]+\/(kit|assets)\/.+\.css$/;
const BLOCK = /([^{}]*)\{([^{}]*)\}/g;

export default {
  id: 'nav-ink-snap',
  about: 'Kit CSS never fades the ink of an auto-contrast element ([data-on]): the ground under it changes at once, so a fading ink spends its fade at low contrast.',
  run(repo) {
    return repo.files.filter((file) => KIT_CSS.test(file)).flatMap((file) => {
      const css = repo.read(file).replace(/\/\*[\s\S]*?\*\//g, (comment) => comment.replace(/[^\n]/g, ' '));
      return [...css.matchAll(BLOCK)]
        .filter(([, selector, body]) => /\[data-on\b/.test(selector) && /transition[^:;]*:[^;]*(?<![-\w])(color|all)\b/.test(body))
        .map((match) => problem(file, `${match[1].trim()} fades its colour; let an auto-contrast ink change with its ground`, lineOf(css, match.index + match[0].length - match[0].trimStart().length)));
    });
  },
};
