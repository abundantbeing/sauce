import { problem } from '../repo.mjs';

const MANIFEST = '.claude-plugin/marketplace.json';

function frontmatterName(text) {
  const block = text.match(/^---\n([\s\S]*?)\n---/);
  return block?.[1].match(/^name:\s*(.+)$/m)?.[1].trim();
}

export default {
  id: 'manifest-skills',
  about: 'The manifest lists every skill folder, and each SKILL.md is named after its folder.',
  run(repo) {
    const folders = [...new Set(repo.files.filter((file) => /^skills\/[^/]+\/SKILL\.md$/.test(file)).map((file) => file.split('/')[1]))];
    const listed = repo.json(MANIFEST).plugins.flatMap((plugin) => plugin.skills).map((path) => path.replace(/^\.\/skills\//, ''));
    const missing = folders.filter((folder) => !listed.includes(folder)).map((folder) => problem(MANIFEST, `skill ${folder} is not listed`));
    const stale = listed.filter((name) => !folders.includes(name)).map((name) => problem(MANIFEST, `lists ${name}, which has no SKILL.md`));
    const misnamed = folders.flatMap((folder) => {
      const file = `skills/${folder}/SKILL.md`;
      const name = frontmatterName(repo.read(file));
      return name === folder ? [] : [problem(file, `frontmatter name is "${name}", the folder is "${folder}"`, 2)];
    });
    return [...missing, ...stale, ...misnamed];
  },
};
