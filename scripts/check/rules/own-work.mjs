import { createHash } from 'node:crypto';
import { lineOf, problem } from '../repo.mjs';

const OUTSIDE_NAMES = new Set([
  'befba88dea138ff0',
  '8b3ed8af70bd3b1d',
  '2329d7925c2c7823',
  '69bb59913f43c661',
  '36e0434c604c2c2b',
  'd0ee1e4378e67e7c',
  '860bdc9125ef0b4b',
  '3d0f251ebd5da326',
  'a377e09c55929b46',
  '91f961ddda557b4e',
  '0ac378d0e599233e',
  '3ab8af2279364e9d',
  '86c3df0cc026a73d',
  '0a215561a73928c0',
  '9b78cac4dc6d66f3',
  'c8064c6339c64dd7',
  '5521a122eb086d47',
  '9ea59850196d27bb',
  '89c570cb5b959714',
  'b59ea61e0c1410ea',
  '70247ae95679bf86',
]);

const fingerprint = (word) => createHash('sha256').update(word).digest('hex').slice(0, 16);

function* words(text) {
  const pattern = /[a-z0-9][a-z0-9-]*/g;
  let previous = null;
  for (let match = pattern.exec(text); match; match = pattern.exec(text)) {
    const word = match[0].replaceAll('-', '');
    yield { word, index: match.index };
    if (previous) yield { word: previous.word + word, index: previous.index };
    previous = { word, index: match.index };
  }
}

export default {
  id: 'own-work',
  about: 'Sauce names no other design-skill pack or its authors: every system here is its own.',
  run(repo) {
    return repo.textFiles.flatMap((file) => {
      const text = repo.read(file).toLowerCase();
      const hits = [];
      for (const { word, index } of words(text)) {
        if (OUTSIDE_NAMES.has(fingerprint(word))) hits.push(problem(file, 'names an outside design pack or its author', lineOf(text, index)));
      }
      return hits;
    });
  },
};
