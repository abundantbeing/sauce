import { lineOf, problem } from '../repo.mjs';

const NUMBER_WORDS = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen', 'twenty', 'twenty-one', 'twenty-two', 'twenty-three', 'twenty-four', 'twenty-five'];
const TENS = { thirty: 30, forty: 40, fifty: 50, sixty: 60, seventy: 70 };
const DOCS = ['README.md', 'CHANGELOG.md', 'docs/design.md', 'docs/how-it-works.md', 'docs/install.md', 'docs/skills.md', 'docs/styles.md', 'docs/apps.md', 'docs/scrollbars.md', 'docs/previews.md', 'docs/questions.md', 'index.html', '.claude-plugin/marketplace.json', 'showcase/volume-2/index.html', 'skills/sauce-app/SKILL.md', 'skills/sauce-app/references/openings.md'];

function counted(repo) {
  const skills = new Set(repo.files.filter((file) => /^skills\/[^/]+\/SKILL\.md$/.test(file))).size;
  const styles = repo.json('skills/sauce-styles/styles/index.json').length;
  const { platings } = repo.json('skills/sauce/scripts/pools.json');
  const { stations } = repo.json('skills/sauce/scripts/stations.json');
  const { trades } = repo.json('skills/sauce/scripts/trades.json');
  return { skills, styles, trades: trades.length, platings: platings.length, openings: stations.length };
}

const PHRASES = {
  trades: /\b([a-z]+(?:-[a-z]+)?|\d+) trades\b/gi,
  platings: /\b([a-z]+(?:-[a-z]+)?|\d+) (?:platings|hero layouts|ways to lay it out)\b/gi,
  openings: /\b([a-z]+(?:-[a-z]+)?|\d+) (?:(?:dashboard )?openings|questions a working day|ways (?:in\b|a dashboard can open|for a dashboard to open))/gi,
};

function numberOf(word) {
  if (/^\d+$/.test(word)) return Number(word);
  const [ten, one] = word.toLowerCase().split('-');
  return TENS[ten] ? TENS[ten] + (one ? NUMBER_WORDS.indexOf(one) : 0) : NUMBER_WORDS.indexOf(word.toLowerCase());
}

function claims(text) {
  const found = [];
  for (const match of text.matchAll(/badge\/(skills|styles)-(\d+)-/g)) found.push({ kind: match[1], said: Number(match[2]), index: match.index });
  for (const match of text.matchAll(/\b(\d+|[a-z]+(?:-[a-z]+)?) (skills|styles)\b/gi)) {
    const word = match[1].toLowerCase();
    const said = /^\d+$/.test(word) ? Number(word) : NUMBER_WORDS.indexOf(word);
    if (said > 1) found.push({ kind: match[2].toLowerCase(), said, index: match.index });
  }
  for (const [kind, phrase] of Object.entries(PHRASES)) for (const match of text.matchAll(phrase)) {
    const said = numberOf(match[1]);
    if (said > 1) found.push({ kind, said, index: match.index });
  }
  return found;
}

export default {
  id: 'counts',
  about: 'Every count of skills, styles, trades, layouts and dashboard openings in the README, the docs pages, changelog, manifest and gallery is the real count.',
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
