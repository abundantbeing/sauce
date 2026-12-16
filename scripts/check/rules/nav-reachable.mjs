import { lineOf, problem } from '../repo.mjs';

const PAGE = /^(skills\/[^/]+\/(examples|kit)|showcase)\/.*\.html$/;
const HIDES_NAV = /@media[^{]*max-width[^{]*\{[^@]*?\bnav\b[^{}]*\{[^}]*display:\s*none/g;

export default {
  id: 'nav-reachable',
  about: 'A page\'s navigation is links a visitor can follow, and a page that hides its nav on small screens gives a menu button in its place.',
  run(repo) {
    return repo.textFiles.filter((file) => PAGE.test(file)).flatMap((file) => {
      const text = repo.read(file);
      const out = [];
      for (const match of text.matchAll(/<nav\b[^>]*>([\s\S]*?)<\/nav>/g)) {
        if (!/<a\b[^>]*href=/.test(match[1]) && !/<button\b/.test(match[1])) out.push(problem(file, 'a nav with nothing to follow: its items are not links', lineOf(text, match.index)));
      }
      const hidden = [...text.matchAll(HIDES_NAV)][0];
      if (hidden && !/data-nav-open|data-nav-tab|<button\b[^>]*aria-controls=/.test(text)) out.push(problem(file, 'hides its nav on small screens with no menu button to open it', lineOf(text, hidden.index)));
      return out;
    });
  },
};
