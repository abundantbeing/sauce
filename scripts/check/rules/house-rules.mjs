import { lineOf, problem } from '../repo.mjs';

const FRONT_DOOR = 'skills/sauce/SKILL.md';
const NUMBER_WORDS = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen', 'twenty', 'twenty-one', 'twenty-two', 'twenty-three', 'twenty-four', 'twenty-five', 'twenty-six', 'twenty-seven', 'twenty-eight', 'twenty-nine', 'thirty'];

function numberedRules(text) {
  const section = text.split(/^## House rules\s*$/m)[1]?.split(/^## /m)[0] ?? '';
  return [...section.matchAll(/^(\d+)\. \*\*/gm)].map((match) => Number(match[1]));
}

export default {
  id: 'house-rules',
  about: 'The house rules run 1 to N in order, and every "house rule N" and every count of them is real.',
  run(repo) {
    const numbers = numberedRules(repo.read(FRONT_DOOR));
    const count = numbers.length;
    const order = numbers.every((number, index) => number === index + 1) ? [] : [problem(FRONT_DOOR, `house rules are numbered ${numbers.join(', ')}`)];
    const references = repo.textFiles.flatMap((file) => {
      const text = repo.read(file);
      const found = [];
      for (const match of text.matchAll(/house rules? (\d+)(?: to (\d+))?/gi)) {
        const highest = Number(match[2] ?? match[1]);
        if (highest > count) found.push(problem(file, `cites house rule ${highest}; there are ${count}`, lineOf(text, match.index)));
      }
      for (const match of text.matchAll(/\b([a-z]+(?:-[a-z]+)?) house rules\b/gi)) {
        const said = NUMBER_WORDS.indexOf(match[1].toLowerCase());
        if (said > 0 && said !== count) found.push(problem(file, `says ${match[1]} house rules; there are ${count}`, lineOf(text, match.index)));
      }
      return found;
    });
    return [...order, ...references];
  },
};
