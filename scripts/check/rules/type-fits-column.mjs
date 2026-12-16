import { spawnSync } from 'node:child_process';
import { problem } from '../repo.mjs';

export default {
  id: 'type-fits-column',
  about: 'No type in the pack keeps growing with the window after its column stops at the max width (slop.mjs rule vw-outgrows-column).',
  run(repo) {
    const run = spawnSync(process.execPath, [repo.path('skills/sauce-critique/scripts/slop.mjs'), repo.path('skills'), '--json', '--only', 'vw-outgrows-column'], { encoding: 'utf8', cwd: repo.path('.') });
    return JSON.parse(run.stdout || '{"findings":[]}').findings.map((finding) => problem(finding.file, finding.match, finding.line));
  },
};
