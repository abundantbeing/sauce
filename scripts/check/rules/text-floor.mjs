import { lineOf, problem } from '../repo.mjs';

export const FLOOR = 12;
const PACK_CSS = /^skills\/[^/]+\/(kit|assets|styles|examples)\/.+\.(css|html)$|^skills\/[^/]+\/[^/]+\.(css|html)$/;
const OUTSIDE = /(^|\/)examples\/before\.html$/;
const DECLARED = /(?:^|[;{\s"'])(font-size|font|--t-{1,2}\d|--[a-z-]*(?:label|caption|small|tag)-size)\s*:\s*([^;{}"']+)/gi;
const LENGTH = /(?<![\w.#-])(\d*\.?\d+)(px|rem)\b/g;

const px = (n, unit) => Number(n) * (unit === 'rem' ? 16 : 1);

export function smallest(property, value) {
  const size = property.toLowerCase() === 'font' ? value.split('/')[0] : value;
  if (/\b(calc|var|min)\(/.test(size)) return null;
  const lengths = [...size.matchAll(LENGTH)].map(([, n, unit]) => px(n, unit));
  if (!lengths.length) return null;
  return /\bmax\(/.test(size) ? Math.max(...lengths) : lengths[0];
}

export default {
  id: 'text-floor',
  about: 'No text the pack sets is under 12px: 12px is the floor for a small label, 13px for anything that is read, 16px for a form field.',
  run(repo) {
    return repo.textFiles.filter((file) => PACK_CSS.test(file) && !OUTSIDE.test(file)).flatMap((file) => {
      const text = repo.read(file);
      return [...text.matchAll(DECLARED)]
        .map((match) => ({ match, size: smallest(match[1], match[2]) }))
        .filter(({ size }) => size !== null && size > 0 && size < FLOOR)
        .map(({ match, size }) => problem(file, `sets text at ${Number(size.toFixed(1))}px (${match[1]}: ${match[2].trim()}); the floor is ${FLOOR}px`, lineOf(text, match.index + match[0].indexOf(match[1]))));
    });
  },
};
