import { lineOf, problem } from '../repo.mjs';

const SCROLLBAR_CSS = /^skills\/sauce-scrollbar\/kit\/.+\.css$/;
const BLOCK = /([^{}]*)\{([^{}]*)\}/g;
const TURN = /(?:rotate|skew[xy]?)\(\s*(-?\d*\.?\d+)deg\s*\)/gi;
const RADIUS = /border-radius:\s*([^;}]+)/g;

function lopsided(value) {
  const corners = value.replace(/!important/, '').replace(/var\([^()]*\)/g, 'v').split('/')[0].trim().split(/\s+/);
  if (corners.length < 2) return false;
  const [tl, tr = tl, br = tl, bl = tr] = corners;
  return tl !== tr || br !== bl;
}

export default {
  id: 'rail-level',
  about: 'Scrollbar marks and markers sit level: a few degrees of slant on something that small reads as a mistake, not a hand, and so do corners rounded more on one side than the other. Right angles and eighths of a turn are drawings, and a swing read from a variable is physics.',
  run(repo) {
    return repo.files.filter((file) => SCROLLBAR_CSS.test(file)).flatMap((file) => {
      const css = repo.read(file).replace(/\/\*[\s\S]*?\*\//g, (comment) => comment.replace(/[^\n]/g, ' '));
      return [...css.matchAll(BLOCK)].flatMap((block) => {
        const at = (m) => lineOf(css, block.index + block[1].length + 1 + m.index);
        return [
          ...[...block[2].matchAll(TURN)].filter((turn) => Number(turn[1]) % 45 !== 0)
            .map((turn) => problem(file, `${block[1].trim()} is slanted ${turn[1]}deg; set it level`, at(turn))),
          ...[...block[2].matchAll(RADIUS)].filter((r) => lopsided(r[1]))
            .map((r) => problem(file, `${block[1].trim()} has corners rounded more on one side (${r[1].trim()}), which reads as a slant; round the left and right alike`, at(r))),
        ];
      });
    });
  },
};
