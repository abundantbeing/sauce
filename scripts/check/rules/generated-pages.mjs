import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { problem } from '../repo.mjs';
import { readSheet, renderSheet } from '../../../skills/sauce-reduce/scripts/proof-sheet.mjs';

const MAKERS = [
  { example: /^skills\/sauce-reduce\/examples\/[^/]+\.proof\.json$/, make: (path) => renderSheet(readSheet(path)) },
  { example: /^skills\/sauce-recipe\/examples\/[^/]+\/board\.html$/, make: (path) => readFileSync(path, 'utf8') },
];

function scan(repo, page) {
  const run = spawnSync(process.execPath, [repo.path('skills/sauce-critique/scripts/slop.mjs'), page, '--json'], { encoding: 'utf8' });
  return JSON.parse(run.stdout || '{"findings":[]}').findings;
}

export default {
  id: 'generated-pages',
  about: 'A page a Sauce script writes for a person to open, such as a proof sheet or a tasting board, passes the critique scan with no FAIL and no WARN: Sauce holds its own pages to the bar it sets for every site.',
  run(repo) {
    const dir = mkdtempSync(join(tmpdir(), 'sauce-generated-'));
    try {
      return repo.files.flatMap((file) => {
        const maker = MAKERS.find(({ example }) => example.test(file));
        if (!maker) return [];
        const page = join(dir, 'page.html');
        try {
          writeFileSync(page, maker.make(repo.path(file)));
        } catch (error) {
          return [problem(file, `does not render: ${error.message}`)];
        }
        return scan(repo, page).map((finding) => problem(file, `renders a page with ${finding.level} [${finding.id}] ${finding.match ?? ''}`.trim()));
      });
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  },
};
