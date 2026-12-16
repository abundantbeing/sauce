import { spawnSync } from 'node:child_process';
import { problem } from '../repo.mjs';

const JS = /\.(mjs|cjs|js)$/;

function firstLine(output) {
  return output.split('\n').find((line) => /Error|error/.test(line)) ?? output.trim().split('\n')[0];
}

export default {
  id: 'syntax',
  about: 'Every script parses: node --check for JavaScript, py_compile for Python.',
  run(repo) {
    const scripts = repo.files.filter((file) => JS.test(file) && !file.includes('/node_modules/'));
    const broken = scripts.flatMap((file) => {
      const run = spawnSync(process.execPath, ['--check', repo.path(file)], { encoding: 'utf8' });
      return run.status === 0 ? [] : [problem(file, firstLine(run.stderr))];
    });
    const python = repo.files.filter((file) => file.endsWith('.py'));
    if (!python.length) return broken;
    const compile = 'import sys, ast\nfor path in sys.argv[1:]:\n    try:\n        ast.parse(open(path, encoding="utf-8").read(), path)\n    except SyntaxError as error:\n        print(f"{path}\\t{error.lineno}\\t{error.msg}")';
    const run = spawnSync('python3', ['-c', compile, ...python.map((file) => repo.path(file))], { encoding: 'utf8' });
    if (run.error) return [...broken, problem('python3', 'not found, so the Python scripts were not checked')];
    const pythonProblems = run.stdout.split('\n').filter(Boolean).map((row) => {
      const [path, line, message] = row.split('\t');
      return problem(repo.relative(path), message, Number(line));
    });
    return [...broken, ...pythonProblems];
  },
};
