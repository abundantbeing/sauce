import { problem } from '../repo.mjs';

export const LIMITS = { card: 7000, description: 345, descriptions: 5600, cards: 100000 };

export default {
  id: 'lean',
  about: 'A skill opens light: its SKILL.md is one card (7 KB at most) that sends the reader on, its description fits in the list an agent always carries, and every reference beside it is named on the card or by another reference.',
  run(repo) {
    const cards = repo.files.filter((file) => /^skills\/[^/]+\/SKILL\.md$/.test(file));
    const sizes = cards.map((file) => ({ file, bytes: Buffer.byteLength(repo.read(file)), description: repo.read(file).match(/^description: (.*)$/m)?.[1].length ?? 0 }));
    const issues = [];
    for (const { file, bytes, description } of sizes) {
      if (bytes > LIMITS.card) issues.push(problem(file, `is ${bytes} bytes; a card holds ${LIMITS.card}. Move the detail into references/ and say when to read it`));
      if (description > LIMITS.description) issues.push(problem(file, `has a description of ${description} characters; ${LIMITS.description} at most`));
    }
    const listed = sizes.reduce((sum, { description }) => sum + description, 0), all = sizes.reduce((sum, { bytes }) => sum + bytes, 0);
    if (listed > LIMITS.descriptions) issues.push(problem('skills', `the descriptions add up to ${listed} characters; ${LIMITS.descriptions} at most`));
    if (all > LIMITS.cards) issues.push(problem('skills', `the cards add up to ${all} bytes; ${LIMITS.cards} at most`));
    for (const file of repo.files.filter((path) => /^skills\/[^/]+\/references\/[^/]+\.md$/.test(path))) {
      const [, skill, , name] = file.split('/');
      const beside = repo.files.filter((path) => path.startsWith(`skills/${skill}/`) && path.endsWith('.md') && path !== file);
      if (!beside.some((path) => repo.read(path).includes(name))) issues.push(problem(file, 'is named by nothing beside it, so nobody will open it'));
    }
    return issues;
  },
};
