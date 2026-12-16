import { jsCode } from '../comments.mjs';
import { lineOf, problem } from '../repo.mjs';

const TEST = /\.test\.(mjs|js|cjs)$/;

function args(code, open) {
  const parts = [];
  let depth = 0;
  let from = open + 1;
  for (let i = open + 1; i < code.length; i += 1) {
    const c = code[i];
    if ('([{'.includes(c)) depth += 1;
    else if (')]}'.includes(c)) {
      if (depth === 0) { parts.push(code.slice(from, i).trim()); return parts; }
      depth -= 1;
    } else if (c === ',' && depth === 0) { parts.push(code.slice(from, i).trim()); from = i + 1; }
  }
  return parts;
}

export function clockWaits(text) {
  const code = jsCode(text);
  if (/\bmock\.timers\.enable\s*\(/.test(code)) return [];
  const found = [];
  for (const m of code.matchAll(/\bset(Timeout|Interval)\s*\(/g)) {
    const delay = args(code, m.index + m[0].length - 1)[1];
    if (delay && !/^0+$/.test(delay)) found.push(lineOf(text, m.index));
  }
  for (const m of text.matchAll(/\b(from\s+|import\s*\(\s*)(['"])(node:)?timers\/promises\2/g)) if (code[m.index] === text[m.index]) found.push(lineOf(text, m.index));
  return found;
}

export default {
  id: 'test-clock',
  about: 'A test never waits on the real clock in its own code: it ticks a mocked one (mock.timers from node:test) or runs frames by hand, so a busy machine cannot slip a timer past an assertion. Timers inside a page that a test serves to a browser are not its own code.',
  run(repo) {
    return repo.files.filter((file) => TEST.test(file)).flatMap((file) =>
      clockWaits(repo.read(file)).map((line) => problem(file, 'waits on the real clock; tick a mocked clock (t.mock.timers) or drive the frames by hand', line)));
  },
};
