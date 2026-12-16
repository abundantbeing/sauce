import { problem } from '../repo.mjs';

const INDEX = 'skills/sauce-styles/styles/index.json';
const FIELDS = [['banHues', []], ['accentHues', null], ['fonts', '']];

export default {
  id: 'index-ban-hues',
  about: "A style's fonts URL, banned accent hues and own accent hues live in its kit.json, and styles/index.json matches them, so rebuilding it with index.py keeps them.",
  run(repo) {
    if (!repo.files.includes(INDEX)) return [];
    return JSON.parse(repo.read(INDEX)).flatMap((style) => {
      const file = `skills/sauce-styles/styles/${style.id}/kit.json`;
      if (!repo.files.includes(file)) return [problem(INDEX, `${style.id} has no kit.json`)];
      const kit = repo.json(file);
      const found = FIELDS.flatMap(([key, none]) => {
        const want = JSON.stringify(kit[key] ?? none);
        const have = JSON.stringify(style[key] ?? none);
        return want === have ? [] : [problem(INDEX, `${style.id} has ${key} ${have} but its kit.json says ${want}; rerun index.py`)];
      });
      if (!kit.fonts) found.push(problem(file, 'has no "fonts" URL'));
      return found;
    });
  },
};
