import { findComments, kindOf } from '../comments.mjs';
import { lineOf, problem } from '../repo.mjs';

export default {
  id: 'no-code-comments',
  about: 'Code carries no comments, which go stale: JavaScript, TypeScript, CSS, Python, shell, PowerShell and HTML say what they do through names, and usage lives in --help text and READMEs. A shebang is not a comment.',
  run(repo) {
    return repo.files.filter(kindOf).flatMap((file) => {
      const text = repo.read(file);
      return findComments(text, kindOf(file)).map((comment) => problem(file, `has a comment: ${text.slice(comment.start, comment.end).split('\n')[0].slice(0, 60)}`, lineOf(text, comment.start)));
    });
  },
};
