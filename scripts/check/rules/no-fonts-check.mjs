import { lineOf, problem } from '../repo.mjs';

export default {
  id: 'no-fonts-check',
  about: 'Never trust document.fonts.check(): it says yes when a face is not even listed yet. Look for a FontFace of that family whose status is loaded, or await document.fonts.load().',
  run(repo) {
    return repo.textFiles.filter((file) => /\.(m?js|html)$/.test(file) && !file.startsWith('scripts/check/')).flatMap((file) => {
      const text = repo.read(file);
      return [...text.matchAll(/document\.fonts\.check\(/g)].map((m) => problem(file, 'uses document.fonts.check(), which is true for a face that is not loaded or not listed', lineOf(text, m.index)));
    });
  },
};
