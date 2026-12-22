import { castNames } from '../../../skills/sauce-critique/scripts/wording.mjs';
import { lineOf, problem } from '../repo.mjs';

const TEACHES_THE_CAST = new Set([
  'skills/sauce/references/copy.md',
  'skills/sauce-critique/scripts/wording.mjs',
  'skills/sauce-critique/scripts/wording.test.mjs',
  'skills/sauce-reduce/references/tells.md',
  'skills/sauce-reduce/scripts/tells.js',
]);

export default {
  id: 'stock-cast',
  about: 'No sample, demo or guide borrows a name from the cast every generated page shares: a sample person is named for the place the sample is set in.',
  run(repo) {
    return repo.textFiles.filter((file) => !TEACHES_THE_CAST.has(file)).flatMap((file) => {
      const text = repo.read(file);
      return castNames(text).map((hit) => problem(file, `"${hit.text}" is from the stock cast; name them for the sample's own town`, lineOf(text, hit.index)));
    });
  },
};
