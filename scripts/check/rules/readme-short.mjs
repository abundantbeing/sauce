import { lineOf, problem } from '../repo.mjs';

export const LIMITS = { lines: 150, bytes: 14000 };
const PICTURES = /^docs\/readme\/.+\.webp$|^docs\/scrollbars\.webp$/;

export default {
  id: 'readme-short',
  about: `The README is read in one pass: ${LIMITS.lines} lines at most, one section about dashboards, every picture made for it on show, and the detail one link away in docs/.`,
  run(repo) {
    const file = 'README.md', text = repo.read(file), issues = [];
    const lines = text.trimEnd().split('\n').length, bytes = Buffer.byteLength(text);
    if (lines > LIMITS.lines) issues.push(problem(file, `is ${lines} lines; ${LIMITS.lines} at most. Move the detail to a page in docs/ and link it`));
    if (bytes > LIMITS.bytes) issues.push(problem(file, `is ${bytes} bytes; ${LIMITS.bytes} at most. Move the detail to a page in docs/ and link it`));
    const dashboards = [...text.matchAll(/^#{2,3} .*dashboard.*$/gim)];
    for (const heading of dashboards.slice(1)) issues.push(problem(file, `has a second section about dashboards, "${heading[0].replace(/^#+ /, '')}"; keep one`, lineOf(text, heading.index)));
    for (const picture of repo.files.filter((path) => PICTURES.test(path))) if (!text.includes(`src="${picture}"`)) issues.push(problem(file, `does not show ${picture}`));
    const volumes = new Set(repo.files.map((path) => path.match(/^showcase\/volume-\d+\//)?.[0]).filter(Boolean));
    for (const volume of volumes) if (!text.includes(`src="${volume}`)) issues.push(problem(file, `shows no picture of ${volume}`));
    for (const page of repo.files.filter((path) => /^docs\/(?!design|evals)[^/]+\.md$/.test(path))) if (!text.includes(`(${page}`)) issues.push(problem(file, `leads nobody to ${page}`));
    return issues;
  },
};
