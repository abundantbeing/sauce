import { lineOf, problem } from '../repo.mjs';

const SCRIPT = /^skills\/[^/]+\/scripts\/[^/]+\.py$/;

export default {
  id: 'script-sigpipe',
  about: 'A Python script that prints restores the default SIGPIPE handling, so piping it into head ends it quietly instead of with a BrokenPipeError.',
  run(repo) {
    return repo.files.filter((file) => SCRIPT.test(file)).flatMap((file) => {
      const text = repo.read(file);
      const at = text.search(/\bprint\(/);
      return at >= 0 && !/signal\.signal\(signal\.SIGPIPE,\s*signal\.SIG_DFL\)/.test(text)
        ? [problem(file, 'prints but leaves SIGPIPE to Python; add signal.signal(signal.SIGPIPE, signal.SIG_DFL) where it starts', lineOf(text, at))]
        : [];
    });
  },
};
