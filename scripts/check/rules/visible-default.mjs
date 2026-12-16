import { lineOf, problem } from '../repo.mjs';

const KIT_CSS = /^skills\/[^/]+\/(kit|assets)\/.+\.css$/;
const HIDDEN_UNTIL_SHOWN = /:not\(\.is-(in|shown|visible|revealed)\)|\.motion-ready\b/g;

export default {
  id: 'visible-default',
  about: 'Kit CSS hides an entrance only while a script is watching it (.is-waiting), never until a class arrives, so nothing stays invisible.',
  run(repo) {
    return repo.files.filter((file) => KIT_CSS.test(file)).flatMap((file) => {
      const css = repo.read(file);
      return [...css.matchAll(HIDDEN_UNTIL_SHOWN)].map((match) => problem(file, `hides content until "${match[0]}" changes; put the start state on .is-waiting`, lineOf(css, match.index)));
    });
  },
};
