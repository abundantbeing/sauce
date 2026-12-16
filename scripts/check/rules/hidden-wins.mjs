import { lineOf, problem } from '../repo.mjs';

const KIT_CSS = /^skills\/[^/]+\/(kit|assets)\/.+\.css$/;
const RULE = /([^{}]+)\{([^{}]*)\}/g;

export default {
  id: 'hidden-wins',
  about: 'Kit CSS that hides an element with [hidden] does it with display: none !important, so no later display rule in the kit or the page can show it on load.',
  run(repo) {
    return repo.files.filter((file) => KIT_CSS.test(file)).flatMap((file) => {
      const css = repo.read(file).replace(/\/\*[\s\S]*?\*\//g, (comment) => comment.replace(/[^\n]/g, ' '));
      return [...css.matchAll(RULE)]
        .filter(([, selector, body]) => /\[hidden\]/.test(selector) && /display\s*:\s*none/.test(body) && !/display\s*:\s*none\s*!important/.test(body))
        .map((match) => problem(file, `${match[1].trim()} hides with display: none and can lose to a later display rule; make it !important`, lineOf(css, match.index + match[0].length - match[0].trimStart().length)));
    });
  },
};
