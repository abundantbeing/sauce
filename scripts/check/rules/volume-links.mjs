import { posix } from 'node:path';
import { problem } from '../repo.mjs';

const prefix = 'showcase/volume-1/';
const names = ['second-set', 'signal-fm', 'forma', 'pigment', 'tide', 'sinter', 'fieldcase', 'margin-post', 'threadform', 'switchyard'];
const urlBase = 'https://abundantbeing.github.io/sauce/';

function localTarget(repo, source, value) {
  if (!value || value.startsWith('#') || /^(?:data|blob|https?|mailto|tel):/i.test(value)) return [];
  if (value.startsWith('/') || value.startsWith('file:')) return [problem(source, `not portable below /sauce/: ${value}`)];
  const path = value.split(/[?#]/)[0];
  if (!path) return [];
  const directory = source.endsWith('/brand/brand-head.html') ? posix.dirname(posix.dirname(source)) : posix.dirname(source);
  const target = posix.normalize(posix.join(directory, decodeURIComponent(path)));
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
  about: 'Volume 1 keeps each source, preview and live link together under GitHub Pages.',
  run(repo) {
    const homepage = repo.read('index.html');
    const readme = repo.read('README.md');
    const issues = [];
    for (const name of names) {
      const site = `${prefix}sites/${name}/`;
      const preview = `${prefix}previews/${name}.webp`;
      if (!homepage.includes(`href="${site}index.html"`) || !homepage.includes(`src="${preview}"`)) issues.push(problem('index.html', `missing Volume 1 entry or preview for ${name}`));
      if (!readme.includes(`(${urlBase}${site})`)) issues.push(problem('README.md', `missing Pages link for ${name}`));
    }
    for (const file of repo.files.filter(path => path === 'index.html' || path.startsWith(prefix))) {
      if (!/\.(?:html|css|webmanifest)$/.test(file)) continue;
      for (const value of references(repo, file)) issues.push(...localTarget(repo, file, value));
    }
    return issues;
  },
};
