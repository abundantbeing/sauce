import { lineOf, problem } from '../repo.mjs';

const GUIDE = 'skills/sauce-responsive/references/audit.md';
const REPORTS = ['skills/sauce-responsive/scripts/audit.js', 'skills/sauce-responsive/scripts/sweep.mjs'];
const NAMED = [/add\((?:fails|warns|[^,]*\? fails : warns), '([a-z-]+)'/g, /\brule: '([a-z-]+)'/g];

export function reported(text) {
  return NAMED.flatMap((pattern) => [...text.matchAll(pattern)].map((match) => ({ rule: match[1], index: match.index })));
}

export function explained(text) {
  return [...text.matchAll(/^- (`[a-z-]+`(?:, `[a-z-]+`)*)[^`]*?:/gm)].flatMap((match) => [...match[1].matchAll(/`([a-z-]+)`/g)].map((name) => ({ rule: name[1], index: match.index })));
}

export default {
  id: 'audit-explained',
  about: 'Every rule name a responsive report can print is explained in references/audit.md, and nothing is explained that no script reports.',
  run(repo) {
    const guide = repo.read(GUIDE);
    const known = new Set(explained(guide).map(({ rule }) => rule));
    const real = new Set();
    const missing = REPORTS.flatMap((file) => {
      const text = repo.read(file);
      return reported(text).filter(({ rule }) => {
        const first = !real.has(rule);
        real.add(rule);
        return first && !known.has(rule);
      }).map(({ rule, index }) => problem(file, `reports ${rule}, which ${GUIDE} never explains`, lineOf(text, index)));
    });
    const stale = explained(guide).filter(({ rule }) => !real.has(rule)).map(({ rule, index }) => problem(GUIDE, `explains ${rule}, which no script reports`, lineOf(guide, index)));
    return [...missing, ...stale];
  },
};
