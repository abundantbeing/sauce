import { lineOf, problem } from '../repo.mjs';

const STARTS = new Set(['view', 'enter', 'load']);

export default {
  id: 'moment-start',
  about: 'A product moment says when it starts with data-start set to view, enter or load; any other value is ignored by the kit and the moment falls back without a word.',
  run(repo) {
    return repo.textFiles.filter((file) => /\.(html|md)$/.test(file)).flatMap((file) => {
      const text = repo.read(file);
      const out = [];
      for (const match of text.matchAll(/<[a-z][^<>]*\sdata-moment\b[^<>]*>/gi)) {
        const start = match[0].match(/\sdata-start\s*=\s*["']([^"']*)["']/i)?.[1];
        if (start !== undefined && !STARTS.has(start)) out.push(problem(file, `a moment with data-start="${start}": use view, enter or load`, lineOf(text, match.index)));
      }
      return out;
    });
  },
};
