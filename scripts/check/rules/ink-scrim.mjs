import { lineOf, problem } from '../repo.mjs';

const KIT_CSS = /^skills\/[^/]+\/(kit|assets)\/.+\.css$/;
const INK_WASH = /background(-color)?\s*:[^;{}]*color-mix\([^;{}]*var\(--ink[\w-]*[^;{}]*transparent/g;

export default {
  id: 'ink-scrim',
  about: 'Kit CSS never builds a scrim from --ink: on a dark page the ink is light, so the page behind a menu washes pale instead of dimming.',
  run(repo) {
    return repo.files.filter((file) => KIT_CSS.test(file)).flatMap((file) => {
      const css = repo.read(file);
      return [...css.matchAll(INK_WASH)].map((match) => problem(file, 'a see-through background mixed from --ink washes a dark page pale; dim with black or a --scrim token', lineOf(css, match.index)));
    });
  },
};
