import { problem } from '../repo.mjs';

function versions(repo) {
  const found = [
    { file: '.claude-plugin/marketplace.json', version: repo.json('.claude-plugin/marketplace.json').plugins[0].version },
    { file: 'package.json', version: repo.json('package.json').version },
    { file: 'README.md', version: repo.read('README.md').match(/badge\/version-([\d.]+)-/)?.[1] },
    { file: 'CHANGELOG.md', version: repo.read('CHANGELOG.md').match(/^## ([\d.]+)/m)?.[1] },
  ];
  return found;
}

export default {
  id: 'version',
  about: 'The manifest, package.json, the README badge and the newest changelog entry carry one version.',
  run(repo) {
    const found = versions(repo);
    const manifest = found[0].version;
    return found.filter(({ version }) => version !== manifest).map(({ file, version }) => problem(file, `version ${version ?? 'missing'}; the manifest says ${manifest}`));
  },
};
