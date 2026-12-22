import { lineOf, problem } from '../repo.mjs';

const SHEETS = /^(?:skills|showcase\/volume-2)\/.+\.css$/;
const FALLBACK = /@supports\s+not\s+\(?\s*selector\(::-webkit-scrollbar\)\s*\)?\s*\{/g;
const STANDARD = /(?<![\w-])scrollbar-(?:color:(?!\s*auto)|width:\s*thin)[^;}]*/g;

function fallbacks(css) {
  return [...css.matchAll(FALLBACK)].map((m) => {
    let depth = 1, end = m.index + m[0].length;
    for (; depth && end < css.length; end += 1) depth += css[end] === '{' ? 1 : css[end] === '}' ? -1 : 0;
    return [m.index, end];
  });
}

export function overruled(css) {
  const safe = fallbacks(css);
  return [...css.matchAll(STANDARD)].filter((m) => !safe.some(([from, to]) => m.index > from && m.index < to));
}

export default {
  id: 'scrollbar-wins',
  about: 'A drawn scrollbar is the one people see: scrollbar-color and scrollbar-width: thin switch ::-webkit-scrollbar off in Chrome and Edge, so they stand only inside @supports not selector(::-webkit-scrollbar).',
  run(repo) {
    return repo.files.filter((file) => SHEETS.test(file)).flatMap((file) => {
      const css = repo.read(file);
      return overruled(css).map((m) => problem(file, `${m[0]} brings the plain system bar back in Chrome; draw it with ::-webkit-scrollbar and keep this inside @supports not selector(::-webkit-scrollbar)`, lineOf(css, m.index)));
    });
  },
};
