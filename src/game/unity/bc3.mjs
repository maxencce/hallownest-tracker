// DXT5 / BC3 : bloc de 4 × 4 pixels sur 16 octets.
const expand565 = c => {
  const r = c >> 11, g = (c >> 5) & 63, b = c & 31;
  return [(r << 3) | (r >> 2), (g << 2) | (g >> 4), (b << 3) | (b >> 2)];
};
const mix = (a, b, wa, wb) => a.map((v, i) => Math.floor((v * wa + b[i] * wb) / (wa + wb)));

function alphaTable(a0, a1) {
  const steps = a0 > a1 ? 7 : 5;
  const table = [a0, a1];
  for (let i = 1; i < steps; i++) table.push(Math.floor(((steps - i) * a0 + i * a1) / steps));
  if (steps === 5) table.push(0, 255);
  return table;
}

export function decodeBc3(src, at, out) {
  const alphas = alphaTable(src[at], src[at + 1]);
  const low = src.readUIntLE(at + 2, 3), high = src.readUIntLE(at + 5, 3);
  const c0 = expand565(src.readUInt16LE(at + 8)), c1 = expand565(src.readUInt16LE(at + 10));
  const colors = [c0, c1, mix(c0, c1, 2, 1), mix(c0, c1, 1, 2)];
  const indices = src.readUInt32LE(at + 12);
  for (let i = 0; i < 16; i++) {
    const [r, g, b] = colors[(indices >>> (i * 2)) & 3];
    out[i * 4] = r;
    out[i * 4 + 1] = g;
    out[i * 4 + 2] = b;
    out[i * 4 + 3] = alphas[((i < 8 ? low : high) >>> ((i % 8) * 3)) & 7];
  }
}
