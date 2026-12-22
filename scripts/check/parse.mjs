import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const attempts = {
  script: (code, file) => new vm.Script(code, { filename: file }),
  module: (code, file) => new vm.SourceTextModule(code, { identifier: file }),
};

function tryAs(kind, code, file) {
  try { attempts[kind](code, file); return null; } catch (error) {
    return { file, line: 0, message: `${error.name}: ${error.message}` };
  }
}

export function parseFile(file) {
  const code = readFileSync(file, 'utf8');
  if (file.endsWith('.mjs')) return tryAs('module', code, file);
  if (file.endsWith('.cjs')) return tryAs('script', code, file);
  const asModule = tryAs('module', code, file);
  return asModule && tryAs('script', code, file) && asModule;
}

function lineIn(file) {
  const { stderr } = spawnSync(process.execPath, ['--check', file], { encoding: 'utf8' });
  return Number(stderr.split('\n').find((row) => row.includes(file))?.match(/:(\d+)$/)?.[1]) || 0;
}

if (process.argv[2] === '--list') {
  const files = JSON.parse(readFileSync(0, 'utf8'));
  console.log(JSON.stringify(files.map(parseFile).filter(Boolean).map((found) => ({ ...found, line: lineIn(found.file) }))));
}
