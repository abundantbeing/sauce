import { posix } from 'node:path';
import { lineOf, problem } from '../repo.mjs';

const size = (svg) => {
  const head = svg.match(/<svg\b[^>]*>/)?.[0] || '';
  const w = Number(head.match(/\swidth="([\d.]+)"/)?.[1]);
  const h = Number(head.match(/\sheight="([\d.]+)"/)?.[1]);
  return w && h ? { w, h } : null;
};

export default {
  id: 'svg-img-size',
  about: 'An <img> that shows one of our SVGs with both a width and a height keeps the SVG\'s own proportions, so a redrawn picture never squashes or jumps while the page loads.',
  run(repo) {
    const known = new Set(repo.textFiles);
    return repo.textFiles.filter((file) => /\.(html|md)$/.test(file)).flatMap((file) => {
      const text = repo.read(file);
      const out = [];
      for (const match of text.matchAll(/<img\b[^>]*>/g)) {
        const tag = match[0];
        const src = tag.match(/\ssrc="([^"#?]+\.svg)"/)?.[1];
        const w = Number(tag.match(/\swidth="(\d+)"/)?.[1]);
        const h = Number(tag.match(/\sheight="(\d+)"/)?.[1]);
        if (!src || !w || !h || /^[a-z]+:/i.test(src)) continue;
        const target = posix.normalize(posix.join(posix.dirname(file), src));
        if (!known.has(target)) continue;
        const own = size(repo.read(target));
        if (!own) continue;
        if (Math.abs(w / h - own.w / own.h) / (own.w / own.h) > 0.01) out.push(problem(file, `${src} is ${own.w} x ${own.h}, but the img says ${w} x ${h}`, lineOf(text, match.index)));
      }
      return out;
    });
  },
};
