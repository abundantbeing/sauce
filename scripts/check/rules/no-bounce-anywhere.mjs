import { lineOf, problem } from '../repo.mjs';

const PAGE_STOP = /@media[^{]*pointer[^{]*\{\s*html[^{]*\{[^}]*overscroll-behavior(?:-y)?\s*:\s*none/g;

export default {
  id: 'no-bounce-anywhere',
  about: 'The page never bounces past the footer on any screen: html { overscroll-behavior-y: none } is never kept behind a pointer media query.',
  run(repo) {
    return repo.textFiles.filter((file) => file.endsWith('.css')).flatMap((file) => {
      const css = repo.read(file);
      return [...css.matchAll(PAGE_STOP)].map((m) => problem(file, 'stops the page bouncing only for some pointers; set html { overscroll-behavior-y: none } for every screen', lineOf(css, m.index)));
    });
  },
};
