import { problem } from '../repo.mjs';
import { readSheet, renderSheet } from '../../../skills/sauce-reduce/scripts/proof-sheet.mjs';

export default {
  id: 'proof-sheet-fixtures',
  about: 'Proof sheet examples have evidence-backed decisions and render with portable image inputs.',
  run(repo) {
    const fixtures = repo.files.filter((file) => /^skills\/sauce-reduce\/examples\/[^/]+\.proof\.json$/.test(file));
    if (!fixtures.length) return [problem('skills/sauce-reduce/examples', 'missing a proof sheet example')];
    return fixtures.flatMap((file) => {
      try {
        renderSheet(readSheet(repo.path(file)));
        return [];
      } catch (error) {
        return [problem(file, error.message)];
      }
    });
  },
};
