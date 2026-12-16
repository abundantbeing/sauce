import { problem } from '../repo.mjs';

const INDEX = 'skills/sauce-styles/styles/index.json';
const GROUNDS = new Set(['paper', 'light', 'dark', 'colour', 'photo']);

export default {
  id: 'style-index',
  about: 'styles/index.json lists exactly the style folders, each with a ground and its sample picture (run scripts/index.py after adding or removing a style).',
  run(repo) {
    const folders = new Set(repo.files.map((file) => file.match(/^skills\/sauce-styles\/styles\/([^_/][^/]*)\/STYLE\.md$/)?.[1]).filter(Boolean));
    const entries = repo.json(INDEX);
    const listed = new Set(entries.map((entry) => entry.id));
    return [
      ...[...folders].filter((id) => !listed.has(id)).map((id) => problem(INDEX, `${id} has a folder but no entry`)),
      ...[...listed].filter((id) => !folders.has(id)).map((id) => problem(INDEX, `${id} is listed but has no folder`)),
      ...entries.filter((entry) => repo.files.includes(`skills/sauce-styles/styles/${entry.id}/sample.webp`) && entry.sample?.src !== `styles/${entry.id}/sample.webp`).map((entry) => problem(INDEX, `${entry.id} has a sample.webp the index does not list`)),
      ...entries.filter((entry) => !GROUNDS.has(entry.ground)).map((entry) => problem(INDEX, `${entry.id} has no ground (paper, light, dark, colour or photo)`)),
    ];
  },
};
