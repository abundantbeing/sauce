import zlib from 'node:zlib';

const SIGNATURE = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
const SAMPLES = { 0: 1, 2: 3, 3: 1, 4: 2, 6: 4 };

function* chunks(file) {
  for (let at = 8; at + 8 <= file.length;) {
    const length = file.readUInt32BE(at);
    yield { type: file.toString('latin1', at + 4, at + 8), body: file.subarray(at + 8, at + 8 + length) };
    at += 12 + length;
  }
}

function nearest(left, up, corner) {
  const guess = left + up - corner;
  const [a, b, c] = [Math.abs(guess - left), Math.abs(guess - up), Math.abs(guess - corner)];
  return a <= b && a <= c ? left : b <= c ? up : corner;
}

function unfilter(raw, stride, height, step) {
  const out = Buffer.alloc(stride * height);
  for (let y = 0; y < height; y++) {
    const kind = raw[y * (stride + 1)], from = y * (stride + 1) + 1, to = y * stride;
    for (let x = 0; x < stride; x++) {
      const left = x >= step ? out[to + x - step] : 0;
      const up = y ? out[to + x - stride] : 0;
      const corner = y && x >= step ? out[to + x - stride - step] : 0;
      const add = kind === 1 ? left : kind === 2 ? up : kind === 3 ? (left + up) >> 1 : kind === 4 ? nearest(left, up, corner) : 0;
      out[to + x] = raw[from + x] + add;
    }
  }
  return out;
}

export function decode(file) {
  if (!file.subarray(0, 8).equals(SIGNATURE)) throw new Error('not a PNG');
  let head = null, palette = null;
  const packed = [];
  for (const { type, body } of chunks(file)) {
    if (type === 'IHDR') head = { width: body.readUInt32BE(0), height: body.readUInt32BE(4), depth: body[8], colour: body[9], interlace: body[12] };
    else if (type === 'PLTE') palette = body;
    else if (type === 'IDAT') packed.push(body);
    else if (type === 'IEND') break;
  }
  const samples = SAMPLES[head?.colour];
  if (!samples || head.depth !== 8 || head.interlace) throw new Error(`a PNG with depth ${head?.depth}, colour type ${head?.colour}${head?.interlace ? ' and interlacing' : ''} is not read here; screenshots are 8 bit and plain`);
  const { width, height, colour } = head;
  const flat = unfilter(zlib.inflateSync(Buffer.concat(packed)), width * samples, height, samples);
  const data = new Uint8Array(width * height * 3);
  for (let i = 0; i < width * height; i++) {
    const at = i * samples;
    for (let c = 0; c < 3; c++) data[i * 3 + c] = colour === 3 ? palette[flat[at] * 3 + c] : samples >= 3 ? flat[at + c] : flat[at];
  }
  return { width, height, data };
}
