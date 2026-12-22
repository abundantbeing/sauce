import { existsSync, readFileSync } from 'node:fs';
import { commits, lineOf, problem } from '../repo.mjs';

const OWN = /^abundantbeing\//i;
const LICENCE = /(?:^|\/)[^/]*(?:licen[cs]e|OFL)[^/]*$/i;
const PROSE = /^(?:[^/]+\.(?:md|html)|\.claude-plugin\/.+\.json|package\.json|docs\/.+\.(?:md|html)|evals\/.+\.md|skills\/.+\.(?:md|html))$/;
const HOSTED = /\b(?:(?:github|gitlab|bitbucket)\.(?:com|org)|codeberg\.org|raw\.githubusercontent\.com|skills\.sh)\/(?:gh\/|u\/)?([\w.-]+\/[\w.-]+)/gi;
const INSTALLED = /\b(?:skills add|marketplace add|plugin install|degit|git clone)\s+(?:--?[\w-]+\s+)*(?:https?:\/\/\S*?\/)?([\w.-]+\/[\w.-]+)/gi;
const CREDITS = [
  /\binspired by\b/gi,
  /\b(?:ported|adapted|forked) from\b/gi,
  /\b(?:a|an|our|direct|faithful|loose) port of\b/gi,
  /\bcredits? (?:goes? |go )?to\b/gi,
  /\b(?:built|modell?ed|styled|designed) after [A-Z@]/g,
  /\bbased on (?:the )?(?:work|ideas?|code|design|repo(?:sitory)?|project|pack|kit|skill|library|template)s? (?:of|by|from|at)\b/gi,
  /\b[Bb]ased on (?:https?:|@|(?!Sauce\b)[A-Z][\w-]+(?:'s|\u2019s| by|[.,]))/g,
];

export function outsideNames(path = process.env.SAUCE_OUTSIDE_NAMES) {
  if (!path) return { names: new Set(), missing: false };
  if (!existsSync(path)) return { names: new Set(), missing: true };
  const names = readFileSync(path, 'utf8').split('\n').map((line) => line.toLowerCase().replace(/[^a-z0-9]/g, '')).filter(Boolean);
  return { names: new Set(names), missing: false };
}

function* words(text) {
  let previous = null;
  for (const { 0: match, index } of text.toLowerCase().matchAll(/[a-z0-9][a-z0-9-]*/g)) {
    const word = match.replaceAll('-', '');
    yield { word, index };
    if (previous) yield { word: previous.word + word, index: previous.index };
    previous = { word, index };
  }
}

function credits(text) {
  return CREDITS.flatMap((pattern) => [...text.matchAll(pattern)].map((hit) => ({ index: hit.index, message: `credits an outside source: "${hit[0]}". Say what the thing does` })));
}

function links(text) {
  return [HOSTED, INSTALLED].flatMap((pattern) => [...text.matchAll(pattern)].filter(([, repo]) => !OWN.test(repo)).map((hit) => ({ index: hit.index, message: `points at someone else's repository: ${hit[1]}` })));
}

function named(text, names) {
  return names.size ? [...words(text)].filter(({ word }) => names.has(word)).map(({ index }) => ({ index, message: 'holds a name from the private list' })) : [];
}

export default {
  id: 'own-work',
  about: 'Every system here is Sauce\'s own: no link to another person\'s repository, and no "inspired by", "based on", "port of" or "credit to" in the skills, the docs or a commit message. To also keep names out, set SAUCE_OUTSIDE_NAMES to the path of a private text file, one name a line; it is read here and never kept in the repository.',
  run(repo) {
    const { names, missing } = outsideNames();
    const files = repo.textFiles.filter((file) => file !== 'scripts/check/rules/own-work.mjs' && file !== 'scripts/check/own-work.test.mjs' && !LICENCE.test(file));
    const inFiles = files.flatMap((file) => {
      const text = repo.read(file);
      return [...links(text), ...(PROSE.test(file) ? credits(text) : []), ...named(text, names)].map((hit) => problem(file, hit.message, lineOf(text, hit.index)));
    });
    const inHistory = (repo.commits?.() ?? commits(repo.root)).flatMap(({ hash, message }) => [...links(message), ...credits(message), ...named(message, names)].map((hit) => problem(`commit ${hash}`, hit.message)));
    return [...(missing ? [problem('SAUCE_OUTSIDE_NAMES', 'points at a file that is not there')] : []), ...inFiles, ...inHistory];
  },
};
