import { posix } from 'node:path';
import { lineOf, problem } from '../repo.mjs';

const POINTER = /`([\w./-]+\.md)`(?:\)|\]\([^)]*\))?,? (?:under )?"([^"\n]+)"|\b(SKILL\.md), under "([^"\n]+)"/g;

const plain = (heading) => heading.toLowerCase().replace(/[`*_.:?]/g, '').trim();

export function headings(text) {
  return [...text.matchAll(/^#{1,6}\s+(.+)$/gm)].map((match) => plain(match[1]));
}

function find(repo, file, name) {
  const skill = file.split('/').slice(0, 2).join('/');
  return [posix.dirname(file), skill, `${skill}/references`, 'skills', '.'].map((folder) => posix.normalize(posix.join(folder, name))).find((path) => repo.exists(path));
}

export default {
  id: 'heading-pointers',
  about: 'A guide that sends the reader to a heading in another file names a heading that is there.',
  run(repo) {
    return repo.textFiles.filter((file) => file.endsWith('.md')).flatMap((file) => {
      const text = repo.read(file);
      return [...text.matchAll(POINTER)].flatMap((match) => {
        const name = match[1] ?? match[3], heading = plain(match[2] ?? match[4]), target = find(repo, file, name);
        if (!target || !/^[A-Z]/.test(match[2] ?? match[4])) return [];
        return headings(repo.read(target)).some((found) => found === heading || found.startsWith(`${heading} `) || found.startsWith(`${heading},`)) ? [] : [problem(file, `sends the reader to "${match[2] ?? match[4]}" in ${name}, which has no such heading`, lineOf(text, match.index))];
      });
    });
  },
};
