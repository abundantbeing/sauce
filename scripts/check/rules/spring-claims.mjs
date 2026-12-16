import { problem } from '../repo.mjs';

const overshoot = (k, c, m = 1) => {
  const zeta = c / (2 * Math.sqrt(k * m));
  return zeta >= 1 ? 0 : 100 * Math.exp((-zeta * Math.PI) / Math.sqrt(1 - zeta * zeta));
};

function claims(line) {
  const found = [];
  const pair = line.match(/stiffness\D{0,6}(\d+)\D{1,12}damping\D{0,6}(\d+)/i) || line.match(/spring\((\d+),\s*(\d+)\)/);
  const under = line.match(/overshoot under (\d+(?:\.\d+)?) percent/i);
  if (pair && under) found.push({ k: +pair[1], c: +pair[2], test: (o) => o < +under[1], says: `overshoot under ${under[1]}%` });
  const row = line.match(/^\|\s*([^|]*overshoot[^|]*)\|\s*(\d+)\s*\|\s*(\d+)\b[^|]*\|/i);
  if (row && /no overshoot/i.test(row[1])) found.push({ k: +row[2], c: +row[3], test: (o) => o < 0.5, says: 'no overshoot' });
  else if (row && /small overshoot/i.test(row[1])) found.push({ k: +row[2], c: +row[3], test: (o) => o >= 0.5 && o <= 10, says: 'a small overshoot (0.5 to 10%)' });
  return found;
}

export default {
  id: 'spring-claims',
  about: 'Every spring the skills describe with stiffness, damping and an overshoot really overshoots by that much (mass 1).',
  run(repo) {
    return repo.textFiles.filter((file) => file.startsWith('skills/')).flatMap((file) =>
      repo.read(file).split('\n').flatMap((line, i) => claims(line)
        .filter(({ k, c, test }) => !test(overshoot(k, c)))
        .map(({ k, c, says }) => problem(file, `stiffness ${k} and damping ${c} overshoot ${overshoot(k, c).toFixed(1)}%, not ${says}`, i + 1))));
  },
};
