import { extname } from 'node:path';
import { problem } from '../repo.mjs';

const THE_S = 'M299 14Q229 14';
const LETTERS = { a: 'M748 14Q708 14', u: 'M1304 14Q1218 14', c: 'M1938 14Q1867 14', e: 'M2463 14Q2388 14' };
const SLACK = 6;

function topOf(d, transform) {
  const [, b, , scale, , shift] = transform?.match(/matrix\(([^)]+)\)/)?.[1].trim().split(/[\s,]+/).map(Number) ?? [1, 0, 0, 1, 0, 0];
  const tokens = d.match(/[MLHVQCZ]|-?\d*\.?\d+(?:e-?\d+)?/gi) ?? [];
  let command = 'M';
  let x = 0;
  let y = 0;
  let top = Infinity;
  const see = (px, py) => { top = Math.min(top, b * px + scale * py + shift); };
  for (let i = 0; i < tokens.length;) {
    if (/[A-Z]/i.test(tokens[i])) { command = tokens[i].toUpperCase(); i += 1; if (command === 'Z') continue; }
    if (command === 'H') { x = Number(tokens[i]); i += 1; see(x, y); continue; }
    if (command === 'V') { y = Number(tokens[i]); i += 1; see(x, y); continue; }
    const pairs = { M: 1, L: 1, Q: 2, C: 3 }[command] ?? 1;
    for (let p = 0; p < pairs && i + 1 < tokens.length; p += 1, i += 2) {
      x = Number(tokens[i]);
      y = Number(tokens[i + 1]);
      see(x, y);
    }
  }
  return top;
}

export default {
  id: 'wordmark-height',
  about: 'Every drawing of the Sauce wordmark sets the a, u, c and e as tall as the S. docs/brand/src/logo.py fits them; a copy made before the fit shows the S towering over the rest of the name.',
  run(repo) {
    return repo.textFiles.filter((file) => ['.svg', '.html'].includes(extname(file))).flatMap((file) => {
      const text = repo.read(file);
      if (!text.includes(THE_S)) return [];
      const paths = [...text.matchAll(/<path\b[^>]*>/g)].map(([tag]) => ({ d: tag.match(/\sd="([^"]*)"/)?.[1] ?? '', transform: tag.match(/\stransform="([^"]*)"/)?.[1] }));
      const s = Math.min(...paths.filter(({ d }) => d.startsWith(THE_S)).map(({ d, transform }) => topOf(d, transform)));
      return Object.entries(LETTERS).flatMap(([letter, start]) => paths.filter(({ d }) => d.startsWith(start)).map(({ d, transform }) => topOf(d, transform))
        .filter((top) => top - s > SLACK)
        .map((top) => problem(file, `the ${letter} stops ${Math.round(top - s)} units under the top of the S; rebuild it with docs/brand/src/logo.py or copy the matching sauce-logo file from docs/brand`)))
        .slice(0, 1);
    });
  },
};
