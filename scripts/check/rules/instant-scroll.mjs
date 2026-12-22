import { lineOf, problem } from '../repo.mjs';

const TOOLS = /^skills\/sauce-responsive\/scripts\/(?!.*\.test\.)[^/]+\.m?js$/;
const CALL = /\b(scrollTo|scrollBy|scrollIntoView)\(((?:[^()]|\([^()]*\))*)\)/g;

export default {
  id: 'instant-scroll',
  about: "The sweep, the audit and every script they load scroll with behavior: 'instant', so a page's scroll-behavior: smooth never leaves a screenshot or a measurement mid-scroll.",
  run(repo) {
    return repo.files.filter((file) => TOOLS.test(file)).flatMap((file) => {
      const text = repo.read(file);
      return [...text.matchAll(CALL)]
        .filter(([, , args]) => !/behavior:\s*'instant'/.test(args))
        .map((m) => problem(file, `${m[1]}(${m[2]}) follows the page's smooth scrolling; pass { behavior: 'instant' }`, lineOf(text, m.index)));
    });
  },
};
