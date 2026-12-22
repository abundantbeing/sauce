import { lineOf, problem } from '../repo.mjs';

const WHOLE_PAGE = /(?:^|[}\s>])(?:html|body)(?:\s*,\s*(?:html|body))?\s*\{[^}]*font-variant-numeric\s*:\s*[^;}]*tabular-nums/g;

export default {
  id: 'tabular-scope',
  about: 'Tabular figures go on the numbers that change or line up, never on a whole page: some faces widen the comma and the full stop with them, and every sentence gets a hole in it.',
  run(repo) {
    return repo.textFiles.filter((file) => /\.(css|html)$/.test(file)).flatMap((file) => {
      const text = repo.read(file);
      return [...text.matchAll(WHOLE_PAGE)].map((match) => problem(file, 'sets tabular-nums on the whole page; put it on the numbers', lineOf(text, match.index + 1)));
    });
  },
};
