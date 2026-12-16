import { problem } from '../repo.mjs';

const LIMITS = { name: 64, description: 1024 };

function plainScalarFault(value) {
  if (/^["']/.test(value)) return null;
  if (/^[[\]{}&*!|>%@`,?:-]\s/.test(value) || /^[[\]{}&*!|>%@`]/.test(value)) return `starts with "${value[0]}", which YAML reads as syntax`;
  if (/:\s/.test(value)) return 'has a colon followed by a space, which YAML reads as a new key';
  if (/\s#/.test(value)) return 'has " #", which YAML reads as the start of a comment';
  return null;
}

export default {
  id: 'frontmatter-yaml',
  about: 'Every SKILL.md opens with frontmatter that parses as YAML: a name and a description, unquoted values free of ": " and " #", within the Agent Skills length limits. A value YAML cannot read makes agents fall back to the folder name, and the skill stops triggering.',
  run(repo) {
    return repo.files.filter((file) => /^skills\/[^/]+\/SKILL\.md$/.test(file)).flatMap((file) => {
      const block = repo.read(file).match(/^---\n([\s\S]*?)\n---/);
      if (!block) return [problem(file, 'has no frontmatter block', 1)];
      const found = [];
      const lines = block[1].split('\n');
      for (const key of ['name', 'description']) {
        const index = lines.findIndex((line) => line.startsWith(`${key}:`));
        if (index < 0) { found.push(problem(file, `frontmatter has no ${key}`, 1)); continue; }
        const value = lines[index].slice(key.length + 1).trim();
        const fault = plainScalarFault(value);
        if (fault) found.push(problem(file, `the ${key} ${fault}; reword it or quote the whole value`, index + 2));
        if (value.replace(/^["']|["']$/g, '').length > LIMITS[key]) found.push(problem(file, `the ${key} is over ${LIMITS[key]} characters`, index + 2));
      }
      return found;
    });
  },
};
