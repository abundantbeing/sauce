import { spawnSync } from 'node:child_process';
import { problem } from '../repo.mjs';

const JS = /\.(mjs|cjs|js)$/;

const PARSER = 'scripts/check/parse.mjs';

export default {
  id: 'syntax',
  about: 'Every script parses: one Node process reads every JavaScript file, py_compile for Python.',
  run(repo) {
    const scripts = repo.files.filter((file) => JS.test(file) && !file.includes('/node_modules/'));
    const parsed = spawnSync(process.execPath, ['--no-warnings', '--experimental-vm-modules', repo.path(PARSER), '--list'], { encoding: 'utf8', input: JSON.stringify(scripts.map((file) => repo.path(file))), maxBuffer: 64 << 20 });
    if (parsed.status !== 0) return [problem(PARSER, `stopped: ${parsed.stderr.trim().split('\n').pop()}`)];
    const broken = JSON.parse(parsed.stdout).map(({ file, line, message }) => problem(repo.relative(file), message, line));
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
