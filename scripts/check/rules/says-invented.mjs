import { posix } from 'node:path';
import { all, parsePage } from '../page-cascade.mjs';
import { problem } from '../repo.mjs';

const HOME = /^showcase\/(?:volume-\d+\/sites\/)?[^/]+\/index\.html$/;
const ADMITS = /\b(?:invented|fictional|fiction|made[- ]up|make-believe|imaginary|imagined|does not exist|never existed)\b/i;

function footerLines(page) {
  return all(page, (node) => node.tag === 'footer')
    .flatMap((footer) => all(footer, (node) => node.text.trim() && !['script', 'style', 'noscript'].includes(node.tag)))
    .map((node) => node.text.replace(/\s+/g, ' ').trim());
}

export function admission(html) {
  return footerLines(parsePage(html)).find((line) => ADMITS.test(line));
}

function withoutName(line, file) {
  const words = posix.basename(posix.dirname(file)).split('-').join('[\\s-]*');
  return line.replace(new RegExp(words, 'gi'), '').toLowerCase().replace(/[^a-z]+/g, ' ').trim();
}

export default {
  id: 'says-invented',
  about: 'Every demo says in its own footer, in its own words, that the business is invented, so nobody takes it for a real one.',
  run(repo) {
    const seen = new Map();
    return repo.textFiles.filter((file) => HOME.test(file)).flatMap((file) => {
      const line = admission(repo.read(file));
      if (!line) return [problem(file, 'its footer never says the business is invented')];
      const words = withoutName(line, file);
      const twin = seen.get(words);
      seen.set(words, twin ?? file);
      return twin ? [problem(file, `says it is invented in the same words as ${twin}: write the line for this site`)] : [];
    });
  },
};
