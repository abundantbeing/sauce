import { lineOf, problem } from '../repo.mjs';

const CSS = 'skills/sauce-scrollbar/kit/scrollbar.css';
const KIT_JS = /^skills\/sauce-scrollbar\/kit\/[^/]+\.js$/;

export default {
  id: 'rail-lane',
  about: "The scrollbar kit's scripts tell the phone overlay from the desktop rail with the same media query as its stylesheet, so the rail's lane is reserved wherever the desktop rail shows.",
  run(repo) {
    const phone = repo.read(CSS).match(/@media\s+([^{]*max-width:\s*760px[^{]*)\{/);
    if (!phone) return [problem(CSS, 'no phone media query with max-width: 760px found for the rail')];
    const query = phone[1].trim();
    return repo.files.filter((file) => KIT_JS.test(file)).flatMap((file) => {
      const text = repo.read(file);
      return [...text.matchAll(/matchMedia\('([^']*(?:pointer|min-width|max-width)[^']*)'\)/g)]
        .filter(([, q]) => q !== query && !/reduced-motion|forced-colors/.test(q))
        .map((m) => problem(file, `matchMedia('${m[1]}') differs from the stylesheet's phone query '${query}'`, lineOf(text, m.index)));
    });
  },
};
