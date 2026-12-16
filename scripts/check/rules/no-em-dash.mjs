import { lineOf, problem } from '../repo.mjs';

const DASH = String.fromCharCode(0x2014);
const SLOP_SAMPLES = /(^|\/)examples\/before\.html$/;

export default {
  id: 'no-em-dash',
  about: 'No em dash anywhere in the pack, code included (write it as \\u2014 where code has to match one). Only the slop sample that sauce-reduce cleans up keeps them.',
  run(repo) {
    return repo.textFiles
      .filter((file) => !SLOP_SAMPLES.test(file))
      .flatMap((file) => {
        const text = repo.read(file);
        const found = [];
        for (let index = text.indexOf(DASH); index !== -1; index = text.indexOf(DASH, index + 1)) found.push(problem(file, 'em dash', lineOf(text, index)));
        return found;
      });
  },
};
