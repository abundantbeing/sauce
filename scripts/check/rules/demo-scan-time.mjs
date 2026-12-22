import { spawnSync } from 'node:child_process';
import { problem } from '../repo.mjs';

const DEMO = /^(showcase\/(?:volume-\d+\/sites\/)?[^/]+)\/index\.html$/;
const LIMIT_MS = 5000;

export default {
  id: 'demo-scan-time',
  about: `Every demo in the showcase scans in under ${LIMIT_MS / 1000} seconds, with no FAIL, so the finish gate always hears back before its own clock runs out.`,
  run(repo) {
    const demos = repo.files.map((file) => file.match(DEMO)?.[1]).filter(Boolean);
    return demos.flatMap((demo) => {
      const started = performance.now();
      const run = spawnSync(process.execPath, [repo.path('skills/sauce-critique/scripts/slop.mjs'), repo.path(demo), '--json'], { encoding: 'utf8', timeout: LIMIT_MS, maxBuffer: 64 << 20 });
      const took = performance.now() - started;
      if (run.error?.code === 'ETIMEDOUT' || took > LIMIT_MS) return [problem(demo, `still scanning after ${LIMIT_MS / 1000} seconds`)];
      if (run.error || run.status > 1) return [problem(demo, `the scan stopped: ${(run.stderr || run.error?.message || '').trim().split('\n').pop()}`)];
      return JSON.parse(run.stdout).findings.filter((found) => found.level === 'FAIL').map((found) => problem(found.file, `[${found.id}] ${found.match}`, found.line));
    });
  },
};
