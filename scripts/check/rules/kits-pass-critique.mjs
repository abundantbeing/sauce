import { spawnSync } from 'node:child_process';
import { problem } from '../repo.mjs';

const KIT_DIR = /^(skills\/[^/]+\/(kit|assets))\/[^/]+\.(css|js|mjs)$/;

export default {
  id: 'kits-pass-critique',
  about: 'The code Sauce hands to every site passes its own critique scan with no FAIL.',
  run(repo) {
    const folders = [...new Set(repo.files.map((file) => file.match(KIT_DIR)?.[1]).filter(Boolean))];
    const run = spawnSync(process.execPath, [repo.path('skills/sauce-critique/scripts/slop.mjs'), ...folders.map((folder) => repo.path(folder)), '--json'], { encoding: 'utf8', cwd: repo.path('.') });
    const findings = JSON.parse(run.stdout || '{"findings":[]}').findings;
    return findings.filter((finding) => finding.level === 'FAIL').map((finding) => problem(finding.file, `[${finding.id}] ${finding.match}`, finding.line));
  },
};
