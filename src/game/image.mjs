// Opérations sur des images RGBA : { width, height, data }.
export const createImage = (width, height) => ({ width, height, data: new Uint8Array(width * height * 4) });

function remap(image, width, height, sourceOf) {
  const out = createImage(width, height);
  const from = new Uint32Array(image.data.buffer, image.data.byteOffset, image.width * image.height);
  const to = new Uint32Array(out.data.buffer);
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) to[y * width + x] = from[sourceOf(x, y)];
  return out;
}

export const flipX = i => remap(i, i.width, i.height, (x, y) => y * i.width + (i.width - 1 - x));
export const flipY = i => remap(i, i.width, i.height, (x, y) => (i.height - 1 - y) * i.width + x);
/** Quart de tour horaire. */
export const rotate90 = i => remap(i, i.height, i.width, (x, y) => (i.height - 1 - x) * i.width + y);

const edge = (a, b, x, y) => (b[0] - a[0]) * (y - a[1]) - (b[1] - a[1]) * (x - a[0]);

/** Efface ce qui est hors des triangles. Un pixel touché par un bord est gardé. */
export function maskTriangles(image, triangles) {
  const keep = new Uint8Array(image.width * image.height);
  const SLACK = 0.75;
  for (const [a, b, c] of triangles) {
    const xs = [a[0], b[0], c[0]], ys = [a[1], b[1], c[1]];
    const sign = Math.sign(edge(a, b, c[0], c[1])) || 1;
    const sides = [[a, b], [b, c], [c, a]].map(([p, q]) => [p, q, SLACK * Math.hypot(q[0] - p[0], q[1] - p[1])]);
    const x0 = Math.max(0, Math.floor(Math.min(...xs)) - 1), x1 = Math.min(image.width - 1, Math.ceil(Math.max(...xs)));
    const y0 = Math.max(0, Math.floor(Math.min(...ys)) - 1), y1 = Math.min(image.height - 1, Math.ceil(Math.max(...ys)));
    for (let y = y0; y <= y1; y++) {
      for (let x = x0; x <= x1; x++) {
        if (sides.every(([p, q, slack]) => sign * edge(p, q, x + 0.5, y + 0.5) >= -slack)) keep[y * image.width + x] = 1;
      }
    }
  }
  for (let i = 0; i < keep.length; i++) if (!keep[i]) image.data.fill(0, i * 4, i * 4 + 4);
}

/** Retire les bords transparents. */
export function trim(image) {
  let left = image.width, right = -1, top = image.height, bottom = -1;
  for (let y = 0; y < image.height; y++) {
    for (let x = 0; x < image.width; x++) {
      if (!image.data[(y * image.width + x) * 4 + 3]) continue;
      left = Math.min(left, x); right = Math.max(right, x); top = Math.min(top, y); bottom = Math.max(bottom, y);
    }
  }
  if (right < 0) return image;
  return remap(image, right - left + 1, bottom - top + 1, (x, y) => (top + y) * image.width + left + x);
}

/** Réduit pour tenir dans un carré de max pixels : moyenne des pixels couverts, pondérée par l'opacité. */
export function shrink(image, max) {
  const scale = Math.min(1, max / image.width, max / image.height);
  if (scale === 1) return image;
  const width = Math.max(1, Math.round(image.width * scale)), height = Math.max(1, Math.round(image.height * scale));
  const out = createImage(width, height);
  const spans = (size, total) => Array.from({ length: size }, (_s, i) => {
    const from = i * total / size, to = (i + 1) * total / size, span = [];
    for (let p = Math.floor(from); p < to; p++) span.push([p, Math.min(p + 1, to) - Math.max(p, from)]);
    return span;
  });
  const columns = spans(width, image.width), rows = spans(height, image.height);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      let r = 0, g = 0, b = 0, a = 0, area = 0;
      for (const [sy, wy] of rows[y]) for (const [sx, wx] of columns[x]) {
        const at = (sy * image.width + sx) * 4, weight = wx * wy, alpha = image.data[at + 3] * weight;
        r += image.data[at] * alpha; g += image.data[at + 1] * alpha; b += image.data[at + 2] * alpha;
        a += alpha; area += weight;
      }
      if (a) out.data.set([Math.round(r / a), Math.round(g / a), Math.round(b / a), Math.round(a / area)], (y * width + x) * 4);
    }
  }
  return out;
}
