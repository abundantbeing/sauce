import { lineOf, problem } from '../repo.mjs';

const NUMBER_WORDS = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen', 'twenty', 'twenty-one', 'twenty-two', 'twenty-three', 'twenty-four', 'twenty-five'];
const DOCS = ['README.md', 'CHANGELOG.md', 'docs/design.md', 'index.html', '.claude-plugin/marketplace.json'];

function counted(repo) {
  const skills = new Set(repo.files.filter((file) => /^skills\/[^/]+\/SKILL\.md$/.test(file))).size;
  const styles = repo.json('skills/sauce-styles/styles/index.json').length;
  return { skills, styles };
}

function claims(text) {
  const found = [];
  for (const match of text.matchAll(/badge\/(skills|styles)-(\d+)-/g)) found.push({ kind: match[1], said: Number(match[2]), index: match.index });
  for (const match of text.matchAll(/\b(\d+|[a-z]+(?:-[a-z]+)?) (skills|styles)\b/gi)) {
    const word = match[1].toLowerCase();
    const said = /^\d+$/.test(word) ? Number(word) : NUMBER_WORDS.indexOf(word);
    if (said > 1) found.push({ kind: match[2].toLowerCase(), said, index: match.index });
  }
  return found;
}

export default {
  id: 'counts',
  about: 'Every count of skills and styles in the README, changelog, design notes and front page is the real count.',
  run(repo) {
    const real = counted(repo);
    return DOCS.filter((file) => repo.exists(file)).flatMap((file) => {
      const text = repo.read(file);
      return claims(text)
        .filter(({ kind, said }) => said !== real[kind])
        .map(({ kind, said, index }) => problem(file, `says ${said} ${kind}; there are ${real[kind]}`, lineOf(text, index)));
    });
  },
};
