import { lineOf, problem } from '../repo.mjs';

const LOW = 64;
const HIGH = 80;

export default {
  id: 'style-header-height',
  about: `A style's header height stays inside the house range (${LOW} to ${HIGH}px on desktop), the one sauce-nav-footer sets.`,
  run(repo) {
    return repo.files
      .filter((file) => /^skills\/sauce-styles\/styles\/[^/]+\/STYLE\.md$/.test(file))
      .flatMap((file) => {
        const text = repo.read(file);
        const found = [];
        for (const bullet of text.matchAll(/^- \*\*Header:\*\*[^\n]*/gm)) {
          for (const size of bullet[0].matchAll(/(\d{2,3})(?: to (\d{2,3}))?px/g)) {
            const before = bullet[0].slice(Math.max(0, size.index - 14), size.index), after = bullet[0].slice(size.index + size[0].length);
            if (!/(thin|tall|short|height)[\s:(]*$/i.test(before) && !/^\s*(tall|high)\b/i.test(after)) continue;
            const sizes = [Number(size[1]), Number(size[2] ?? size[1])];
            if (sizes.some((px) => px < LOW || px > HIGH)) found.push(problem(file, `header ${size[0]}; keep it ${LOW} to ${HIGH}px`, lineOf(text, bullet.index + size.index)));
          }
        }
        return found;
      });
  },
};
