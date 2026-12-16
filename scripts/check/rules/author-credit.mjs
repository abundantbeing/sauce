import { lineOf, problem } from '../repo.mjs';

const AUTHOR = 'Jon Komet';
const COMPANY = /Komet Studios/;
const CREDIT_LINE = /\b(by|maintained|made|designed|copyright)\b|©/i;

const names = (value) => (typeof value === 'string' ? [value] : value && typeof value === 'object' ? [value.name].filter(Boolean) : []);

function field(file, label, value) {
  const found = names(value);
  if (!found.length) return [problem(file, `${label} is missing; name ${AUTHOR}`)];
  return found.filter((name) => !name.includes(AUTHOR)).map((name) => problem(file, `${label} is "${name}"; name ${AUTHOR}, with Komet Studios only beside that name`));
}

function proseCredits(repo, file) {
  const text = repo.read(file);
  return [...text.matchAll(/^.*$/gm)]
    .filter(([line]) => COMPANY.test(line) && CREDIT_LINE.test(line) && !line.includes(AUTHOR))
    .map((match) => problem(file, `credits Komet Studios without ${AUTHOR}`, lineOf(text, match.index)));
}

export default {
  id: 'author-credit',
  about: `Every author, owner, copyright and maintainer credit names ${AUTHOR}; Komet Studios appears only beside that name, never in its place.`,
  run(repo) {
    const found = [];
    if (repo.exists('LICENSE')) {
      const line = repo.read('LICENSE').split('\n').find((row) => /copyright/i.test(row)) || '';
      if (!line.includes(AUTHOR)) found.push(problem('LICENSE', `the copyright line is "${line.trim()}"; name ${AUTHOR}`));
    }
    if (repo.exists('package.json')) found.push(...field('package.json', 'author', repo.json('package.json').author));
    const market = '.claude-plugin/marketplace.json';
    if (repo.exists(market)) {
      const data = repo.json(market);
      found.push(...field(market, 'owner', data.owner));
      for (const plugin of data.plugins || []) found.push(...field(market, `plugin ${plugin.name} author`, plugin.author));
    }
    for (const file of ['README.md', 'index.html'].filter(repo.exists)) {
      found.push(...proseCredits(repo, file));
      if (!repo.read(file).includes(AUTHOR)) found.push(problem(file, `does not credit ${AUTHOR}`));
    }
    return found;
  },
};
