// BC7 : bloc de 4 × 4 pixels sur 16 octets. Porté de bcdec (Sergii Kudlai), MIT / Unlicense : https://github.com/iOrange/bcdec
import { PARTITIONS } from './bc7-partitions.mjs';

const COLOR_BITS = [4, 6, 5, 7, 5, 7, 7, 5];
const ALPHA_BITS = [0, 0, 0, 0, 6, 8, 7, 5];
const HAS_P_BITS = [1, 1, 0, 1, 0, 0, 1, 1];
const SUBSETS = [3, 2, 3, 2, 1, 1, 1, 2];
const INDEX_BITS = [3, 3, 2, 2, 2, 2, 4, 2];
const SECOND_INDEX_BITS = [0, 0, 0, 0, 3, 2, 0, 0];
const WEIGHTS = { 2: [0, 21, 43, 64], 3: [0, 9, 18, 27, 37, 46, 55, 64], 4: [0, 4, 9, 13, 17, 21, 26, 30, 34, 38, 43, 47, 51, 55, 60, 64] };
const MODES = 8, PIXELS = 16, ANCHOR = 3;
const SINGLE_SUBSET = [ANCHOR, ...new Array(PIXELS - 1).fill(0)];

const interpolate = (a, b, weight) => (a * (64 - weight) + b * weight + 32) >> 6;

function bitReader(src, at) {
  let position = 0;
  return count => {
    let value = 0;
    for (let i = 0; i < count; i++, position++) value |= ((src[at + (position >> 3)] >> (position & 7)) & 1) << i;
    return value;
  };
}

function readEndpoints(read, mode, count) {
  const ends = Array.from({ length: count }, () => [0, 0, 0, 0]);
  for (let c = 0; c < 4; c++) for (const end of ends) end[c] = read(c < 3 ? COLOR_BITS[mode] : ALPHA_BITS[mode]);
  if (HAS_P_BITS[mode]) {
    // Mode 1 : un bit partagé par sous-ensemble ; ailleurs : un bit par extrémité.
    const shared = mode === 1;
    const bits = Array.from({ length: shared ? count / 2 : count }, () => read(1));
    ends.forEach((end, i) => { for (let c = 0; c < 4; c++) end[c] = (end[c] << 1) | bits[shared ? i >> 1 : i]; });
  }
  for (const end of ends) {
    for (let c = 0; c < 4; c++) {
      const precision = (c < 3 ? COLOR_BITS[mode] : ALPHA_BITS[mode]) + HAS_P_BITS[mode];
      if (c === 3 && !ALPHA_BITS[mode]) { end[c] = 255; continue; }
      const value = end[c] << (8 - precision);
      end[c] = value | (value >> precision);
    }
  }
  return ends;
}

export function decodeBc7(src, at, out) {
  const read = bitReader(src, at);
  let mode = 0;
  while (mode < MODES && read(1) === 0) mode++;
  if (mode === MODES) { out.fill(0, 0, PIXELS * 4); return; }

  const subsets = SUBSETS[mode];
  const partition = subsets > 1 ? PARTITIONS[subsets][read(mode === 0 ? 4 : 6)] : SINGLE_SUBSET;
  const rotation = mode === 4 || mode === 5 ? read(2) : 0;
  const swapIndices = mode === 4 ? read(1) : 0;
  const ends = readEndpoints(read, mode, subsets * 2);

  const bits = INDEX_BITS[mode], bits2 = SECOND_INDEX_BITS[mode];
  const first = partition.map(p => WEIGHTS[bits][read(bits - (p >= ANCHOR ? 1 : 0))]);
  const second = bits2 ? partition.map((_p, i) => WEIGHTS[bits2][read(bits2 - (i === 0 ? 1 : 0))]) : first;
  const colorWeights = swapIndices ? second : first, alphaWeights = swapIndices ? first : second;

  for (let i = 0; i < PIXELS; i++) {
    const subset = partition[i] % ANCHOR;
    const a = ends[subset * 2], b = ends[subset * 2 + 1];
    for (let c = 0; c < 4; c++) out[i * 4 + c] = interpolate(a[c], b[c], c < 3 ? colorWeights[i] : alphaWeights[i]);
    if (rotation) {
      const swapped = i * 4 + rotation - 1, alpha = out[i * 4 + 3];
      out[i * 4 + 3] = out[swapped];
      out[swapped] = alpha;
    }
  }
}
