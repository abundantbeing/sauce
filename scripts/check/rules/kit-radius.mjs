import { lineOf, problem } from '../repo.mjs';

const KIT_CSS = /^skills\/[^/]+\/(kit|assets)\/.+\.css$/;
const RADIUS = /border(?:-[a-z-]+)?-radius\s*:\s*([^;{}]+)/g;

export default {
  id: 'kit-radius',
  about: 'Kit CSS takes a pill or circle radius from the style (var(--radius) or its own variable), so a square-cornered style never gets round controls.',
  run(repo) {
    return repo.files.filter((file) => KIT_CSS.test(file)).flatMap((file) => {
      const css = repo.read(file).replace(/\/\*[\s\S]*?\*\//g, (comment) => comment.replace(/[^\n]/g, ' '));
      return [...css.matchAll(RADIUS)]
        .filter(([, value]) => !/var\(/.test(value) && /\b9{3,}px/.test(value))
        .map((match) => problem(file, `border-radius ${match[1].trim()} is a fixed pill; take it from var(--radius) with this as the fallback`, lineOf(css, match.index)));
    });
  },
};
