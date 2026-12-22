import { execFileSync } from 'node:child_process';
import { readFileSync, existsSync } from 'node:fs';
import { join, relative, dirname, extname } from 'node:path';
import { fileURLToPath } from 'node:url';

export const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');

const TEXT_EXTENSIONS = new Set(['.md', '.js', '.mjs', '.cjs', '.css', '.html', '.json', '.py', '.sh', '.ps1', '.txt', '.yml', '.yaml', '.svg', '.tsx', '.ts']);

function trackedFiles() {
  const listed = execFileSync('git', ['ls-files', '-z', '--cached', '--others', '--exclude-standard'], { cwd: ROOT, encoding: 'utf8' });
  return [...new Set(listed.split('\0').filter(Boolean))].filter((file) => existsSync(join(ROOT, file))).sort();
}

export function openRepo() {
  const files = trackedFiles();
  const cache = new Map();
  const read = (file) => {
    if (!cache.has(file)) cache.set(file, readFileSync(join(ROOT, file), 'utf8').replace(/\r\n/g, '\n'));
    return cache.get(file);
  };
  return {
    root: ROOT,
    files,
    textFiles: files.filter((file) => TEXT_EXTENSIONS.has(extname(file).toLowerCase())),
    read,
    exists: (file) => existsSync(join(ROOT, file)),
    json: (file) => JSON.parse(read(file)),
    path: (file) => join(ROOT, file),
    relative: (absolute) => relative(ROOT, absolute),
  };
}

const FIELD = '\x1f';
const RECORD = '\x1e';

export function commits(root = ROOT) {
  try {
    const log = execFileSync('git', ['log', 'HEAD', `--format=%h${FIELD}%an <%ae>${FIELD}%cn <%ce>${FIELD}%B${RECORD}`], { cwd: root, encoding: 'utf8', maxBuffer: 64 << 20 });
    return log.split(RECORD).map((entry) => entry.trim()).filter(Boolean).map((entry) => {
      const [hash, author, committer, message = ''] = entry.split(FIELD);
      return { hash, author, committer, message };
    });
  } catch {
    return [];
  }
}

export function lineOf(text, index) {
  let line = 1;
  for (let at = text.indexOf('\n'); at !== -1 && at < index; at = text.indexOf('\n', at + 1)) line += 1;
  return line;
}

export function problem(file, message, line) {
  return { file, message, line };
}
