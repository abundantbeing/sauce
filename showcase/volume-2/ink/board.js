const { sin, cos, abs, min, max, floor, ceil, round, hypot, exp, atan2, sqrt, PI } = Math;
export const clamp = (n) => max(0, min(1, n));
export const ease = (n) => n * n * (3 - 2 * n);
const hash = (n) => abs(sin(n * 127.1) * 43758.5453) % 1;

const START = PI * .75, SWEEP = PI * 1.5, ROUND = PI * 2;
const turned = (angle) => ((angle % ROUND) + ROUND) % ROUND;
const SHARES = [[.46, 1.04], [.76, .62], [1, .34]];

function between(list, at) {
  const i = max(0, min(list.length - 2, floor(at)));
  return list[i] + (list[i + 1] - list[i]) * ease(clamp(at - i));
}

export function columns({ cols, rows, wide }) {
  const thick = wide ? 5 : 4, pitch = thick + (wide ? 2 : 1), count = ceil(cols / pitch) + 1, shift = floor((count * pitch - cols) / 2);
  const heights = new Float32Array(count), pull = new Float32Array(count);
  return {
    heights,
    rise(t, dt, hand, own) {
      for (let k = 0; k < count; k++) {
        const u = ((k + .5) * pitch - shift) / cols, seed = hash(k + 3);
        const near = exp(-(((u - hand.u) * cols / pitch) ** 2) / 3.4);
        pull[k] += (hand.gain * near - pull[k]) * (1 - exp(-dt * 8));
        const beat = .5 + .5 * sin(t * (.45 + seed * .75) + seed * 30), swell = .5 + .5 * sin(k * .62 - t * .55);
        const height = own({ u, seed, beat, swell });
        heights[k] = height + (max(height * .5, rows * (1 - hand.v)) - height) * pull[k] * .9;
      }
    },
    at: (i) => (i + shift) / pitch - .5,
    of: (i) => floor((i + shift) / pitch),
    solid: (i) => (i + shift) % pitch < thick,
  };
}

export function board({ cols, rows, wide }) {
  const bars = columns({ cols, rows, wide });
  const curve = new Float32Array(cols + 1), slope = new Float32Array(cols + 1);
  const tall = rows * (wide ? .5 : .36), low = rows * (wide ? .2 : .14);
  const size = wide ? min(rows * .27, cols * .1) : cols * .2, floorLine = rows - size * (wide ? 1.04 : .98);
  const donut = wide && { x: cols * .115, y: floorLine, size }, gauge = { x: cols * (wide ? .885 : .74), y: floorLine, size };

  function pose(t, dt, hand, age) {
    bars.rise(t, dt, hand, ({ u, seed, beat, swell }) => {
      const side = ease(clamp(abs(u - .5) * 2.1)), grown = ease(clamp(age * .95 - abs(u - .5) * .9));
      return grown * (low + (tall - low) * (side * .62 + .1) * (.45 + .85 * seed) + rows * .07 * (beat + swell));
    });
    for (let i = 0; i <= cols; i++) curve[i] = rows - between(bars.heights, bars.at(i)) - rows * .075 - 1.1 * sin(i * .11 - t * .9) - .8 * sin(i * .23 + t * .6);
    for (let i = 0; i < cols; i++) slope[i] = sqrt(1 + (curve[i + 1] - curve[i]) ** 2);
  }

  function shareAt(dx, dy, t, hand) {
    const away = hypot(dx, dy) / donut.size;
    if (away > 1.24) return -1;
    if (away > 1.02 || away < .5) return 0;
    const part = turned(atan2(dy, dx) + PI / 2 - t * .16) / ROUND, pointed = turned(atan2(hand.v * rows - donut.y, hand.u * cols - donut.x) + PI / 2 - t * .16) / ROUND;
    const slice = SHARES.findIndex(([end]) => part < end), begin = slice ? SHARES[slice - 1][0] : 0, end = SHARES[slice][0];
    if (min(part - begin, end - part) * away * donut.size * ROUND < .8) return 0;
    const lift = pointed >= begin && pointed < end ? hand.gain * .5 : 0;
    return min(1.2, SHARES[slice][1] + lift) * ease(clamp((1.02 - away) * 9)) * ease(clamp((away - .5) * 9 + .4));
  }

  function needleAt(dx, dy, t, hand) {
    const away = hypot(dx, dy) / gauge.size;
    if (away > 1.42) return -1;
    const along = turned(atan2(dy, dx) - START) / SWEEP, aim = clamp(turned(atan2(hand.v * rows - gauge.y, hand.u * cols - gauge.x) - START) / SWEEP);
    const own = .7 + .16 * sin(t * .5 + 6.3) + .04 * sin(t * 1.7), value = own + (aim - own) * hand.gain;
    let glow = away > 1.3 ? -1 : 0;
    if (along <= 1) {
      const band = 1 - abs(away - .84) / .16;
      if (band > 0) glow = along < value ? .5 + .62 * clamp(along / max(.05, value)) * ease(min(1, band * 1.6)) : .17 + .1 * ease(band);
      if (away > 1.07 && away < 1.21 && abs(along * 10 - round(along * 10)) < .55 / gauge.size) glow = max(glow, .55);
    }
    const bearing = value * SWEEP + START, ahead = (dx * cos(bearing) + dy * sin(bearing)) / gauge.size, aside = abs(dy * cos(bearing) - dx * sin(bearing));
    if (ahead > -.16 && ahead < .68) glow = max(glow, 1.2 - max(0, aside - .5) * 1.5);
    return away < .15 ? 1.15 : glow;
  }

  function chartAt(i, j, t) {
    const up = rows - j, height = bars.heights[bars.of(i)], depth = height - up;
    const run = abs(j + .5 - curve[i]) / slope[i], pulse = exp(-(((i / cols - (t * .11) % 1.3 + .15) * 9) ** 2));
    const trace = run < .62 ? 1.02 + .3 * pulse : run < 1.5 ? .4 + .4 * pulse : .24 * exp(-run * .42) * (1 + 1.6 * pulse);
    if (up <= 1) return max(trace, .5);
    if (bars.solid(i) && depth >= -.5 && height > 1) return max(trace, depth < .5 ? .84 + .3 * clamp(height / tall) : .2 + .46 * exp(-depth / (rows * .11)) + .08 * clamp(height / tall));
    if (depth >= 0) return trace;
    const slid = i + t * 1.6, back = low * 1.35 + rows * (.12 + .42 * hash(floor(slid / 3) + 50)) * (.45 + abs(i / cols - .5) * 1.7) - up;
    const past = floor(slid) % 3 !== 2 && back > 0 ? .12 + .14 * exp(-back / 4) : 0;
    return max(trace, past, j % 7 === 3 && i % 2 === 0 ? .12 : 0);
  }

  function shade(i, j, t, hand) {
    const share = donut ? shareAt(i + .5 - donut.x, j + .5 - donut.y, t, hand) : -1;
    if (share >= 0) return share;
    const dial = needleAt(i + .5 - gauge.x, j + .5 - gauge.y, t, hand);
    return dial >= 0 ? dial : chartAt(i, j, t);
  }

  return { pose, shade };
}
