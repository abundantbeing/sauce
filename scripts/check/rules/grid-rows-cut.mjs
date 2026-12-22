import { lineOf, problem } from '../repo.mjs';

const BLOCK = /([^{}]+)\{([^{}]*)\}/g;
const has = (body, declaration) => new RegExp(`(?:^|[;\\s])${declaration}`).test(body);

export function cutGrids(text) {
  return [...text.matchAll(BLOCK)].filter(([, , body]) => has(body, 'display\\s*:\\s*(?:inline-)?grid')
    && has(body, 'overflow(?:-y)?\\s*:\\s*(?:hidden|clip)')
    && has(body, '(?:block-size|height)\\s*:(?!\\s*(?:auto|100%|inherit|fit-content|min-content|max-content))')
    && has(body, 'grid-template-columns\\s*:')
    && !has(body, 'grid-template-rows\\s*:|(?:^|[;\\s])grid-auto-rows\\s*:'))
    .map((block) => ({ selector: block[1].trim(), at: block.index + block[1].length - block[1].trimStart().length }));
}

export default {
  id: 'grid-rows-cut',
  about: 'A grid with a set height that hides what does not fit also says how tall its rows are (grid-template-rows: minmax(0, 1fr)), or the row grows to its tallest item and the words beside it are cut off at the foot.',
  run(repo) {
    return repo.textFiles.filter((file) => /\.(css|html)$/.test(file)).flatMap((file) => {
      const text = repo.read(file);
      return cutGrids(text).map(({ selector, at }) => problem(file, `${selector} has a set height, hides its overflow and never sizes its rows`, lineOf(text, at)));
    });
  },
};
