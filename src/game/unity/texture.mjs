// Textures Unity : on ne décode que la zone demandée.
import fs from 'node:fs';
import path from 'node:path';
import { decodeBc3 } from './bc3.mjs';
import { decodeBc7 } from './bc7.mjs';
import { createImage } from '../image.mjs';

const BLOCK = 4, BLOCK_BYTES = 16;
const RGBA32 = 4;
const BLOCK_DECODERS = { 12: decodeBc3, 25: decodeBc7 };
const MAX_TEXTURE_BYTES = 64 * 1024 * 1024;

export class Texture {
  #data; #format;

  constructor(object, dataDir) {
    this.width = object.m_Width;
    this.height = object.m_Height;
    this.#format = object.m_TextureFormat;
    if (this.#format !== RGBA32 && !BLOCK_DECODERS[this.#format]) throw new Error(`format de texture non pris en charge : ${this.#format}`);
    this.#data = object['image data'].length ? object['image data'] : readStream(object.m_StreamData, dataDir);
  }

  /** Zone en pixels, première ligne en bas (convention de Unity). */
  region(x, y, width, height) {
    if (x < 0 || y < 0 || x + width > this.width || y + height > this.height) throw new RangeError('zone hors de la texture');
    const image = createImage(width, height);
    if (this.#format === RGBA32) this.#copyRaw(image, x, y);
    else this.#copyBlocks(image, x, y, BLOCK_DECODERS[this.#format]);
    return image;
  }

  #copyRaw(image, x, y) {
    for (let row = 0; row < image.height; row++) {
      const start = ((y + row) * this.width + x) * 4;
      image.data.set(this.#data.subarray(start, start + image.width * 4), row * image.width * 4);
    }
  }

  #copyBlocks(image, x, y, decode) {
    const perRow = Math.ceil(this.width / BLOCK), pixels = new Uint8Array(BLOCK * BLOCK * 4);
    for (let by = Math.floor(y / BLOCK); by * BLOCK < y + image.height; by++) {
      for (let bx = Math.floor(x / BLOCK); bx * BLOCK < x + image.width; bx++) {
        decode(this.#data, (by * perRow + bx) * BLOCK_BYTES, pixels);
        for (let i = 0; i < BLOCK * BLOCK; i++) {
          const px = bx * BLOCK + (i % BLOCK) - x, py = by * BLOCK + Math.floor(i / BLOCK) - y;
          if (px >= 0 && py >= 0 && px < image.width && py < image.height) image.data.set(pixels.subarray(i * 4, i * 4 + 4), (py * image.width + px) * 4);
        }
      }
    }
  }
}

function readStream({ path: name, offset, size }, dataDir) {
  if (size > MAX_TEXTURE_BYTES) throw new Error('texture trop volumineuse');
  const buffer = Buffer.alloc(size);
  const handle = fs.openSync(path.join(dataDir, path.basename(name)), 'r');
  try {
    if (fs.readSync(handle, buffer, 0, size, Number(offset)) !== size) throw new Error('texture tronquée');
  } finally { fs.closeSync(handle); }
  return buffer;
}
