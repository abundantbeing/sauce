import { posix } from 'node:path';
import { problem } from '../repo.mjs';

const VOLUMES = [
  { prefix: 'showcase/volume-1/', page: 'index.html', names: ['second-set', 'signal-fm', 'forma', 'pigment', 'tide', 'sinter', 'fieldcase', 'margin-post', 'threadform', 'switchyard'], link: (site) => `href="${site}index.html"`, picture: (preview) => `src="${preview}"` },
  { prefix: 'showcase/volume-2/', page: 'showcase/volume-2/index.html', names: ['pass', 'larder', 'deck', 'tasting', 'probe', 'round', 'lineup', 'inspection'], link: (site) => `href="${site.slice('showcase/volume-2/'.length)}"`, picture: (preview) => `src="${preview.slice('showcase/volume-2/'.length)}"` },
];
const urlBase = 'https://abundantbeing.github.io/sauce/';

function localTarget(repo, source, value) {
  if (!value || value.startsWith('#') || /^(?:data|blob|https?|mailto|tel):/i.test(value)) return [];
  if (value.startsWith('/') || value.startsWith('file:')) return [problem(source, `not portable below /sauce/: ${value}`)];
  const path = value.split(/[?#]/)[0];
  if (!path) return [];
  const target = posix.normalize(posix.join(posix.dirname(source), decodeURIComponent(path)));
  if (target.startsWith('../') || !repo.exists(target)) return [problem(source, `missing Pages target: ${value}`)];
  return [];
}

function references(repo, file) {
  const page = repo.read(file);
  if (file.endsWith('.html')) return [...page.matchAll(/\b(?:src|href|poster)\s*=\s*["']([^"']+)["']/gi)].map(match => match[1]);
  if (file.endsWith('.css')) return [...page.matchAll(/url\(\s*["']?([^)"']+)["']?\s*\)/gi)].map(match => match[1].trim());
  if (file.endsWith('.webmanifest')) {
    const spec = JSON.parse(page);
    return [spec.start_url, spec.scope, ...(spec.icons ?? []).map(icon => icon.src)].filter(Boolean);
  }
  return [];
}

export default {
  id: 'volume-links',
  about: 'Both volumes keep each source, preview and live link together under GitHub Pages, and the front page and the README lead to every one.',
  run(repo) {
    const readme = repo.read('README.md');
    const issues = [];
    for (const { prefix, page, names, link, picture } of VOLUMES) {
      const html = repo.read(page);
      const folders = new Set(repo.files.filter((path) => path.startsWith(`${prefix}sites/`)).map((path) => path.slice(prefix.length).split('/')[1]));
      for (const folder of folders) if (!names.includes(folder)) issues.push(problem(page, `${prefix}sites/${folder} is in no list, so nothing leads to it`));
      for (const name of names) {
        const site = `${prefix}sites/${name}/`, preview = `${prefix}previews/${name}.webp`;
        if (!html.includes(link(site)) || !html.includes(picture(preview))) issues.push(problem(page, `missing the entry or the preview of ${name}`));
        if (!readme.includes(`(${urlBase}${site})`)) issues.push(problem('README.md', `missing Pages link for ${name}`));
      }
    }
    for (const file of repo.files.filter((path) => path === 'index.html' || VOLUMES.some(({ prefix }) => path.startsWith(prefix)))) {
      if (!/\.(?:html|css|webmanifest)$/.test(file)) continue;
      for (const value of references(repo, file)) issues.push(...localTarget(repo, file, value));
    }
    return issues;
  },
};
