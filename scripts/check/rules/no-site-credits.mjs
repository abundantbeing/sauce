import { lineOf, problem } from '../repo.mjs';

const CREDIT_FILE = /["'`][^"'`\n]*\b[a-z-]*(credits?|attribution|third-party|notices?)[a-z-]*\.(json|txt|md|html)["'`]/gi;
const CREDIT_TEXT = /\b(with (its|their) credits|credit the (icon )?set|attribution (file|line|in the footer))\b/gi;

export default {
  id: 'no-site-credits',
  about: 'A site Sauce builds carries no credits file or credit line for the open sets it draws from: no skill script writes one and no skill asks for one.',
  run(repo) {
    const scripts = repo.textFiles.filter((file) => /^skills\/.*\.(mjs|js)$/.test(file) && !/\.test\.mjs$/.test(file));
    const docs = repo.textFiles.filter((file) => /^skills\/.*\.md$/.test(file));
    const found = (files, pattern, message) => files.flatMap((file) => {
      const text = repo.read(file);
      return [...text.matchAll(pattern)].map((match) => problem(file, `${message}: ${match[0]}`, lineOf(text, match.index)));
    });
    return [...found(scripts, CREDIT_FILE, 'writes a credits file into the site'), ...found(docs, CREDIT_TEXT, 'asks a site to credit a set')];
  },
};
