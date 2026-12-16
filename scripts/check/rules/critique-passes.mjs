import { lineOf, problem } from '../repo.mjs';

const NUMBER_WORDS = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen', 'twenty'];
const NUMBER_LIKE = /^([a-z]+teen|[a-z]+ty|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve)$/i;
const SOURCE = 'skills/sauce-critique/references/critique.md';

function passes(text) {
  const start = text.search(/^## The [a-z-]+ passes$/m);
  if (start < 0) return 0;
  const end = text.indexOf('\n## ', start + 1);
  return (text.slice(start, end < 0 ? undefined : end).match(/^\d+\. \*\*/gm) || []).length;
}

export default {
  id: 'critique-passes',
  about: 'Every mention of the critique\'s passes ("the fourteen passes") gives the real number of passes in critique.md.',
  run(repo) {
    const real = passes(repo.read(SOURCE));
    if (!real) return [problem(SOURCE, 'has no "## The N passes" section with numbered passes')];
    return repo.textFiles.filter((file) => file.endsWith('.md')).flatMap((file) => {
      const text = repo.read(file);
      const own = file.startsWith('skills/sauce-critique/');
      return [...text.matchAll(/\b([a-z]+)((?: (?:juror|critique|review))? passes\b)/gi)]
        .filter((m) => own || /critique|juror/i.test(text.slice(text.lastIndexOf('\n', m.index) + 1, text.indexOf('\n', m.index))))
        .filter((m) => NUMBER_LIKE.test(m[1]) && NUMBER_WORDS.indexOf(m[1].toLowerCase()) !== real)
        .map((m) => problem(file, `says ${m[1]} passes; critique.md has ${NUMBER_WORDS[real]}${NUMBER_WORDS.includes(m[1].toLowerCase()) ? '' : ' (and that is not a number)'}`, lineOf(text, m.index)));
    });
  },
};
