import { problem } from '../repo.mjs';

const CLAIM = /(?:\bload\b[^.]*?|^|[.!]\s)(\d+(?:\.\d+)?) seconds in all|load (?:sequence )?is settled by (\d+(?:\.\d+)?) seconds/gi;

export default {
  id: 'load-timing',
  about: 'Every skill gives a site hero the same load length, so a builder is never told two different things.',
  run(repo) {
    const found = repo.textFiles.filter((file) => /^skills\/.+\.md$/.test(file)).flatMap((file) =>
      repo.read(file).split('\n').flatMap((line, i) => line.split(/(?<=\.)\s+(?=[A-Z])/)
        .filter((sentence) => !/\b(app|apps|dashboard|dashboards)\b/i.test(sentence))
        .flatMap((sentence) => [...sentence.matchAll(CLAIM)].map((m) => ({ file, line: i + 1, seconds: +(m[1] || m[2]) })))));
    const first = found[0];
    return found.filter((f) => f.seconds !== first.seconds).map((f) => problem(f.file, `gives a site's load ${f.seconds} seconds, but ${first.file}:${first.line} gives ${first.seconds}`, f.line));
  },
};
