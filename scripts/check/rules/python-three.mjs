import { lineOf, problem } from '../repo.mjs';

export const BARE = /(?<![\w'"-])python (?=-m |[\w./-]+\.py\b)/g;

export default {
  id: 'python-three',
  about: 'A command in the docs calls python3, since a Mac and most Linux machines have no command named python. docs/install.md says what Windows calls it.',
  run(repo) {
    return repo.textFiles.filter((file) => /\.(md|py|mjs|html)$/.test(file)).flatMap((file) => {
      const text = repo.read(file);
      return [...text.matchAll(BARE)].map(({ index }) => problem(file, 'calls python; write python3', lineOf(text, index)));
    });
  },
};
