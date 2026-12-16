import { lineOf, problem } from '../repo.mjs';

const HIDDEN = /([^{}]*\.(?:sr-only|visually-hidden)\b[^{}]*)\{([^}]*)\}/g;

export default {
  id: 'hidden-text-inset',
  about: 'A visually hidden class (.sr-only, .visually-hidden) that is absolutely positioned also sets where it sits (top and left, or inset), or Chrome can place it at the far end of a flex row and the page scrolls sideways.',
  run(repo) {
    return repo.textFiles.filter((file) => /\.(css|html)$/.test(file)).flatMap((file) => {
      const text = repo.read(file);
      return [...text.matchAll(HIDDEN)]
        .filter((m) => /position\s*:\s*absolute/.test(m[2]) && !/(^|;|\s)(inset|top|left|inset-inline-start|inset-block-start)\s*:/.test(m[2]))
        .map((m) => problem(file, `${m[1].trim()} is absolutely positioned with no top and left (or inset)`, lineOf(text, m.index + m[0].length - m[0].trimStart().length)));
    });
  },
};
