import { problem } from '../repo.mjs';

export default {
  id: 'hook-paths',
  about: 'Every script a plugin hook runs exists in the pack.',
  run(repo) {
    const file = 'hooks/hooks.json';
    if (!repo.exists(file)) return [];
    const out = [];
    for (const groups of Object.values(repo.json(file).hooks || {})) {
      for (const hook of groups.flatMap((g) => g.hooks || [])) {
        for (const m of String(hook.command || '').matchAll(/\$\{CLAUDE_PLUGIN_ROOT\}\/([^"'\s]+)/g)) {
          if (!repo.exists(m[1])) out.push(problem(file, `runs ${m[1]}, which is not in the pack`));
        }
      }
    }
    return out;
  },
};
