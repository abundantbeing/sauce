import { lineOf, problem } from '../repo.mjs';

const PAGE_CODE = /^skills\/[^/]+\/(kit|assets|stage)\/.+\.(js|mjs)$/;
const CLOSING_TAG = /<\/script/gi;

export default {
  id: 'inline-safe',
  about: 'Kit code meant for pages never holds a closing script tag, so it can be inlined into one HTML file.',
  run(repo) {
    return repo.files.filter((file) => PAGE_CODE.test(file)).flatMap((file) => {
      const text = repo.read(file);
      return [...text.matchAll(CLOSING_TAG)].map((match) => problem(file, 'holds a closing script tag; write <\\/script> or move it out', lineOf(text, match.index)));
    });
  },
};
