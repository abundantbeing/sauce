import { posix } from 'node:path';
import { lineOf, problem } from '../repo.mjs';

const LINK = /\]\(([^)\s]*)#([^)\s]+)\)|href="([^"#]*)#([^"]+)"/g;
const FENCE = /^(```|~~~)[\s\S]*?^\1/gm;

const prose = (text) => text.replace(FENCE, (block) => block.replace(/[^\n]/g, ' '));

export function anchors(text) {
  const seen = new Map();
  const named = [...text.matchAll(/\bid="([^"]+)"/g)].map((match) => match[1]);
  const slugs = [...prose(text).matchAll(/^#{1,6}\s+(.+?)\s*#*$/gm)].map((match) => {
    const slug = match[1].replace(/\]\([^)]*\)/g, ']').toLowerCase().replace(/[^\p{L}\p{N}\s_-]/gu, '').replace(/\s/g, '-');
    const times = seen.get(slug) ?? 0;
    seen.set(slug, times + 1);
    return times ? `${slug}-${times}` : slug;
  });
  return new Set([...named, ...slugs]);
}

export default {
  id: 'doc-anchors',
  about: 'A link to a section of a guide, in the README or anywhere else, lands on a heading that is there.',
  run(repo) {
    return repo.textFiles.filter((file) => file.endsWith('.md')).flatMap((file) => {
      const text = prose(repo.read(file));
      return [...text.matchAll(LINK)].flatMap((match) => {
        const path = match[1] ?? match[3], anchor = match[2] ?? match[4];
        if (/^[a-z]+:/i.test(path) || (path && !path.endsWith('.md'))) return [];
        const target = path ? posix.normalize(posix.join(posix.dirname(file), path)) : file;
        if (!repo.exists(target) || anchors(repo.read(target)).has(anchor)) return [];
        return [problem(file, `links to #${anchor} in ${target}, which has no such heading`, lineOf(text, match.index))];
      });
    });
  },
};
