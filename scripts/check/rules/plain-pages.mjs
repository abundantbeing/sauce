import { problem } from '../repo.mjs';

export default {
  id: 'plain-pages',
  about: 'The gallery is served as plain files (.nojekyll), so no template engine reads the pack and no double brace in a guide can fail the publish.',
  run(repo) {
    return repo.exists('.nojekyll') ? [] : [problem('.nojekyll', 'is missing: GitHub Pages would run every file through a template engine')];
  },
};
