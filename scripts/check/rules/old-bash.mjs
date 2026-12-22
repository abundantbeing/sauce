import { lineOf, problem } from '../repo.mjs';

const TRAPS = [
  [/\$\(\s*cat\s+<</g, 'reads a heredoc inside $( ), where bash 3.2 counts its apostrophes as quotes; put the heredoc in a function'],
  [/\b(?:declare|local|typeset)\s+-[a-z]*A\b/g, 'uses an associative array, which bash 3.2 does not have'],
  [/^\s*(?:mapfile|readarray)\b/gm, 'uses mapfile, which bash 3.2 does not have'],
  [/\$\{\w+(?:\[[^\]]*\])?(?:\^\^?|,,?)\}/g, 'changes case in an expansion, which bash 3.2 cannot do; use tr'],
  [/&>>|\|&/g, 'redirects with an operator bash 3.2 does not have'],
];

export default {
  id: 'old-bash',
  about: 'Every shell script runs on bash 3.2, the one a Mac ships with.',
  run(repo) {
    return repo.files.filter((file) => file.endsWith('.sh')).flatMap((file) => {
      const text = repo.read(file);
      return TRAPS.flatMap(([pattern, message]) => [...text.matchAll(pattern)].map((hit) => problem(file, message, lineOf(text, hit.index))));
    });
  },
};
