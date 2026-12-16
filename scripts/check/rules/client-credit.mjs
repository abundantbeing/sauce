import { createHash } from 'node:crypto';
import { lineOf, problem } from '../repo.mjs';

const CLIENT_NAMES = new Set([
  'f33b8772c476416e',
]);

const fingerprint = (word) => createHash('sha256').update(word).digest('hex').slice(0, 16);

export default {
  id: 'client-credit',
  about: 'Sauce credits no client site by name: a worked example is told without whose site it was.',
  run(repo) {
    return repo.textFiles.flatMap((file) => {
      const text = repo.read(file).toLowerCase();
      return [...text.matchAll(/[a-z0-9]+/g)]
        .filter(([word]) => CLIENT_NAMES.has(fingerprint(word)))
        .map((match) => problem(file, 'credits a client site by name', lineOf(text, match.index)));
    });
  },
};
