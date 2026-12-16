import { lineOf, problem } from '../repo.mjs';

const OLD = /sauce-skills/g;

export default {
  id: 'repo-name',
  about: 'The repo is abundantbeing/sauce: no file names it by its old name, sauce-skills, in a link, an install command or a package name.',
  run(repo) {
    return repo.textFiles
      .filter((file) => !file.startsWith('scripts/check/rules/'))
      .flatMap((file) => {
        const text = repo.read(file);
        return [...text.matchAll(OLD)].map((match) => problem(file, 'names the repo sauce-skills; it is sauce now', lineOf(text, match.index)));
      });
  },
};
