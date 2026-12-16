import { lineOf, problem } from '../repo.mjs';

export default {
  id: 'md-blank-lines',
  about: 'Markdown never has two blank lines in a row outside a code block; one blank line separates blocks.',
  run(repo) {
    return repo.textFiles.filter((file) => file.endsWith('.md')).flatMap((file) => {
      const text = repo.read(file);
      const found = [];
      let fenced = false;
      let offset = 0;
      const lines = text.split('\n');
      lines.forEach((line, i) => {
        if (/^\s*(```|~~~)/.test(line)) fenced = !fenced;
        if (!fenced && i > 1 && line.trim() === '' && lines[i - 1].trim() === '' && i < lines.length - 1) found.push(problem(file, 'two blank lines in a row', lineOf(text, offset)));
        offset += line.length + 1;
      });
      return found;
    });
  },
};
