import { clamp, columns, ease } from './board.js';

const { exp, hypot, max, min, round } = Math;

export function wordmark(image) {
  const sheet = document.createElement('canvas'), pen = sheet.getContext('2d', { willReadFrequently: true });
  return ({ cols, rows, wide }) => {
    const width = round(min(cols * (wide ? .7 : .86), rows * .62 * 3.81)), height = round(width / 3.81);
    sheet.width = cols * 4;
    sheet.height = rows * 4;
    pen.drawImage(image, round((cols - width) / 2) * 4, round((rows - height) * .56) * 4, width * 4, height * 4);
    const { data } = pen.getImageData(0, 0, cols * 4, rows * 4), letters = new Float32Array(cols * rows), warm = new Float32Array(cols * rows);
    for (let y = 0; y < rows * 4; y++) for (let x = 0; x < cols * 4; x++) {
      const at = (y * cols * 4 + x) * 4, cell = (y >> 2) * cols + (x >> 2), ink = data[at + 3] / 4080;
      letters[cell] += ink;
      if (data[at + 2] < 128) warm[cell] += ink;
    }
    return { letters, warm };
  };
}

export function closing({ cols, rows, wide }, word) {
  const bars = columns({ cols, rows, wide }), { letters, warm } = word({ cols, rows, wide });

  function pose(t, dt, hand, age) {
    bars.rise(t, dt, hand, ({ u, seed, beat, swell }) => ease(clamp(age * .75 - u * .8)) * rows * (.74 + .1 * seed + .07 * (beat + swell)));
  }

  function shade(i, j, t, hand) {
    const up = rows - j, depth = bars.heights[bars.of(i)] - up, ink = letters[j * cols + i];
    const near = hand.gain * exp(-(hypot(i - hand.u * cols, (j - hand.v * rows) * 1.2) ** 2) / 90);
    if (up <= 1) return .5;
    if (depth < -.5) return 0;
    if (ink > .42) return warm[j * cols + i] > ink / 2 ? .68 + .14 * ink : .74 + .4 * ink;
    if (!bars.solid(i)) return .1 * near;
    return depth < .5 ? .7 : max(.1, .3 * exp(-depth / (rows * .16))) + .06 + near * .34;
  }

  return { pose, shade };
}
