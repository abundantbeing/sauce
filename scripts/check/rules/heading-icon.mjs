import { posix } from 'node:path';
import { lineOf, problem } from '../repo.mjs';

const HEADING = /<h([1-3])\b[^>]*>[\s\S]*?<\/h\1>/g;
const ICON = /[^\s<>]\s*<svg\b([^>]*)>/g;
const HELD = /<span\b[^>]*>[^<\s]+$/;
const SHEET = /<link\b[^>]*rel="stylesheet"[^>]*href="([^"?:]+)[^"]*"/g;
const BLOCK_RESET = /(?:^|[\s,}])svg\s*(?:,[^{}]*)?\{[^{}]*display\s*:\s*block/;

export function looseIcons(html, css) {
  const reset = BLOCK_RESET.test(css);
  return [...html.matchAll(HEADING)].flatMap((heading) => [...heading[0].matchAll(ICON)].flatMap((icon) => {
    const at = heading.index + icon.index;
    const before = heading[0].slice(0, icon.index + 1);
    if (!HELD.test(before)) return [{ at, why: 'can fall to a line of its own; put the last word and the icon in one span that does not wrap' }];
    const name = icon[1].match(/class="([\w-]+)/)?.[1];
    const inline = name && new RegExp(`\\.${name}\\b[^{}]*\\{[^{}]*display\\s*:\\s*inline`).test(css);
    return reset && !inline ? [{ at, why: 'is a block under this page\'s reset, so it starts a new line; give it display: inline-block' }] : [];
  }));
}

export default {
  id: 'heading-icon',
  about: 'An icon at the end of a heading stays on the line of its last word: the two share a span, and the icon is inline.',
  run(repo) {
    return repo.textFiles.filter((file) => file.endsWith('.html')).flatMap((file) => {
      const html = repo.read(file);
      const sheets = [...html.matchAll(SHEET)].map(([, href]) => posix.join(posix.dirname(file), href)).filter((sheet) => repo.exists(sheet));
      const css = [html, ...sheets.map((sheet) => repo.read(sheet))].join('\n');
      return looseIcons(html, css).map(({ at, why }) => problem(file, `the icon in this heading ${why}`, lineOf(html, at)));
    });
  },
};
