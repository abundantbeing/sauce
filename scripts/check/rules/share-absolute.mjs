import { readFileSync } from 'node:fs';
import { posix } from 'node:path';
import { problem } from '../repo.mjs';

export const SITE = 'https://abundantbeing.github.io/sauce/';
const PAGE = /^(?:index\.html|showcase\/(?:[^/]+\/)*[^/]+\.html)$/;
const PICTURES = ['og:image', 'twitter:image'];
const REQUIRED = ['og:title', 'og:description', 'og:url', 'og:image', 'og:image:width', 'og:image:height', 'og:image:alt', 'twitter:card', 'twitter:image'];

export function headTags(html) {
  const tags = new Map();
  for (const [tag] of html.matchAll(/<meta\b[^>]*>/gi)) {
    const name = /\b(?:property|name)\s*=\s*"([^"]+)"/i.exec(tag)?.[1];
    const content = /\bcontent\s*=\s*"([^"]*)"/i.exec(tag)?.[1];
    if (name && content !== undefined && !tags.has(name)) tags.set(name, content);
  }
  const canonical = [...html.matchAll(/<link\b[^>]*>/gi)].map(([tag]) => tag).find((tag) => /\brel\s*=\s*"canonical"/i.test(tag));
  if (canonical) tags.set('canonical', /\bhref\s*=\s*"([^"]*)"/i.exec(canonical)?.[1] ?? '');
  return tags;
}

export function pictureSize(bytes) {
  if (bytes.length > 24 && bytes.toString('latin1', 1, 4) === 'PNG') return { type: 'png', width: bytes.readUInt32BE(16), height: bytes.readUInt32BE(20) };
  if (bytes[0] !== 0xff || bytes[1] !== 0xd8) return null;
  for (let at = 2; at + 9 < bytes.length;) {
    if (bytes[at] !== 0xff) return null;
    const marker = bytes[at + 1];
    const frame = marker >= 0xc0 && marker <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marker);
    if (frame) return { type: 'jpg', width: bytes.readUInt16BE(at + 7), height: bytes.readUInt16BE(at + 5) };
    at += 2 + bytes.readUInt16BE(at + 2);
  }
  return null;
}

export function addressOf(file) {
  return SITE + (posix.basename(file) === 'index.html' ? file.slice(0, -'index.html'.length) : file);
}

export default {
  id: 'share-absolute',
  about: 'Every page of the gallery shows a picture when its link is pasted: share tags with full addresses on the live site, a JPG or PNG that exists at the size it states, words for it, and the page\'s own address as canonical and og:url.',
  run(repo) {
    return repo.textFiles.filter((file) => PAGE.test(file) && /<html\b/i.test(repo.read(file))).flatMap((file) => {
      const tags = headTags(repo.read(file));
      const issues = REQUIRED.filter((name) => !tags.get(name)).map((name) => problem(file, `has no ${name}`));
      const address = addressOf(file);
      for (const name of ['canonical', 'og:url']) if (tags.get(name) !== address) issues.push(problem(file, `${name} is ${tags.get(name) ?? 'missing'}; this page lives at ${address}`));
      for (const name of PICTURES) {
        const value = tags.get(name);
        if (!value) continue;
        if (!value.startsWith(SITE)) { issues.push(problem(file, `${name} is "${value}": most apps show no picture unless it starts ${SITE}`)); continue; }
        const path = decodeURIComponent(value.slice(SITE.length));
        if (!repo.exists(path)) { issues.push(problem(file, `${name} points at a file that is not there: ${path}`)); continue; }
        const size = pictureSize(readFileSync(repo.path(path)));
        if (!size) issues.push(problem(file, `${name} is not a JPG or PNG, which some apps refuse: ${path}`));
        else if (name === 'og:image' && (String(size.width) !== tags.get('og:image:width') || String(size.height) !== tags.get('og:image:height'))) issues.push(problem(file, `says its picture is ${tags.get('og:image:width')} by ${tags.get('og:image:height')}; the file is ${size.width} by ${size.height}`));
      }
      return issues;
    });
  },
};
