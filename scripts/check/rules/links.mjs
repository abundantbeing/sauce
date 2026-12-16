import { dirname, join, normalize } from 'node:path';
import { lineOf, problem } from '../repo.mjs';

const MARKDOWN_LINK = /\[[^\]]*\]\(([^)\s]+)(?:\s+"[^"]*")?\)/g;
const BACKTICK_PATH = /`((?:skills|docs|showcase|scripts)\/[A-Za-z0-9_./-]+\.[a-z]+|references\/[A-Za-z0-9_.-]+\.md|[a-z-]+\/references\/[A-Za-z0-9_.-]+\.md)`/g;
const EXTERNAL = /^(https?:|mailto:|#|data:)/;

function resolveFrom(repo, file, target) {
  const clean = decodeURIComponent(target.split('#')[0].split('?')[0]);
  if (!clean) return null;
  const local = normalize(join(dirname(file), clean));
  if (repo.exists(local)) return null;
  if (repo.exists(normalize(clean))) return null;
  const skill = file.match(/^skills\/[^/]+/)?.[0];
  if (skill && repo.exists(join(skill, clean))) return null;
  if (repo.exists(join('skills', clean))) return null;
  if (repo.files.some((tracked) => tracked.startsWith('skills/') && tracked.endsWith(`/${clean}`))) return null;
  return clean;
}

export default {
  id: 'links',
  about: 'Every relative link and every file path named in the docs points at a file that exists.',
  run(repo) {
    return repo.files.filter((file) => file.endsWith('.md') && !file.includes('/_template/')).flatMap((file) => {
      const text = repo.read(file);
      const found = [];
      for (const pattern of [MARKDOWN_LINK, BACKTICK_PATH]) {
        for (const match of text.matchAll(pattern)) {
          const target = match[1];
          if (EXTERNAL.test(target) || target.includes('<') || target.includes('*')) continue;
          const missing = resolveFrom(repo, file, target);
          if (missing) found.push(problem(file, `points at ${missing}, which does not exist`, lineOf(text, match.index)));
        }
      }
      return found;
    });
  },
};
