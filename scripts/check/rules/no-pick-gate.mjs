import { lineOf, problem } from '../repo.mjs';

const PROSE = /^(README\.md|docs\/.+\.md|skills\/.+\.md)$/;
const GATES = [
  [/\b(?:the person|the client|they|you) (?:picks?|chooses?|choose from)\b[^.\n]{0,40}\b(?:directions?|comps?|styles?|looks?)\b/gi, 'asks the person to pick a direction, comp or style before the build'],
  [/\b(?:comps?|directions?|options?) to pick from\b/gi, 'offers options to pick from before the build'],
  [/\bwait for (?:a|their|the person's) (?:yes|pick|approval|choice)\b/gi, 'waits on the person before building'],
  [/\b(?:show|shows) (?:me|them|the person) (?:three|two|the) directions\b/gi, 'shows directions to choose from before the build'],
  [/\bbuy in\b/gi, 'treats the plan as something the person must buy into before the build'],
];

export default {
  id: 'no-pick-gate',
  about: 'Sauce never makes the person pick a direction, comp or style, or approve a plan, before it builds: the design comes out of what is being built, and options are shown only when asked for.',
  run(repo) {
    return repo.files
      .filter((file) => PROSE.test(file))
      .flatMap((file) => {
        const text = repo.read(file);
        return GATES.flatMap(([pattern, message]) => [...text.matchAll(pattern)].map((hit) => problem(file, `${message}: "${hit[0]}"`, lineOf(text, hit.index))));
      });
  },
};
