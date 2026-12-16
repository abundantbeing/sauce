import { dirname, join } from 'node:path';
import { problem } from '../repo.mjs';
import { boardFor, checkStyle, digestMarkdown } from '../../../skills/sauce-recipe/scripts/recipe.mjs';

const TASTE = 'skills/sauce-recipe/examples/kiln-log';
const STYLE = 'skills/sauce-recipe/examples/firing-chart';
const REDRAW = `node skills/sauce-recipe/scripts/recipe.mjs board ${STYLE} --taste ${TASTE}`;

export default {
  id: 'recipe-example',
  about: 'The sauce-recipe example is current: its style passes the recipe check, and its digest.md, board.html and board.tokens.css are exactly what the script writes from the committed numbers and style.',
  run(repo) {
    const needed = [`${TASTE}/digest.json`, `${TASTE}/digest.md`, `${TASTE}/board.html`, `${TASTE}/board.tokens.css`, `${STYLE}/tokens.css`];
    const missing = needed.filter((file) => !repo.exists(file));
    if (missing.length) return missing.map((file) => problem(file, 'is missing from the sauce-recipe example'));
    const out = checkStyle(repo.path(STYLE)).map((message) => problem(`${STYLE}/`, message));
    const digest = repo.json(`${TASTE}/digest.json`);
    if (repo.read(`${TASTE}/digest.md`) !== digestMarkdown(digest)) out.push(problem(`${TASTE}/digest.md`, 'is not what digest.json writes; rewrite it with digestMarkdown from recipe.mjs'));
    const { html, css } = boardFor(repo.path(TASTE), repo.path(STYLE));
    if (repo.read(`${TASTE}/board.html`) !== html) out.push(problem(`${TASTE}/board.html`, `is out of date; redraw it with ${REDRAW}`));
    if (repo.read(`${TASTE}/board.tokens.css`) !== css) out.push(problem(`${TASTE}/board.tokens.css`, `is out of date; redraw it with ${REDRAW}`));
    for (const shot of digest.shots ?? []) if (!repo.exists(join(dirname(`${TASTE}/digest.json`), shot).split('\\').join('/'))) out.push(problem(`${TASTE}/digest.json`, `names ${shot}, which is not in the folder`));
    return out;
  },
};
