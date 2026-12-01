import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import { IconStore } from '../src/game/icon-store.mjs';
import { createImage, flipX, flipY, maskTriangles, rotate90, shrink, trim } from '../src/game/image.mjs';
import { findGameData, parseInstallDir, parseLibraries } from '../src/game/locate.mjs';
import { encodePng } from '../src/game/png.mjs';
import { decodeBc3 } from '../src/game/unity/bc3.mjs';
import { PARTITIONS } from '../src/game/unity/bc7-partitions.mjs';
import { decodeBc7 } from '../src/game/unity/bc7.mjs';

const pixels = image => [...new Uint32Array(image.data.buffer)];
const grid = (width, values) => {
  const image = createImage(width, values.length / width);
  new Uint32Array(image.data.buffer).set(values);
  return image;
};

test('décode un bloc blanc opaque en BC3 et BC7', () => {
  const out = new Uint8Array(64);
  decodeBc3(Buffer.from([255, 255, 0, 0, 0, 0, 0, 0, 255, 255, 255, 255, 0, 0, 0, 0]), 0, out);
  assert.ok(out.every(v => v === 255));
  decodeBc7(Buffer.from([0xc0, ...new Array(15).fill(255)]), 0, out.fill(0));
  assert.ok(out.every(v => v === 255));
});

test('les tables BC7 ont 64 partitions de 16 pixels, une ancre par sous-ensemble', () => {
  for (const n of [2, 3]) {
    assert.equal(PARTITIONS[n].length, 64);
    for (const row of PARTITIONS[n]) {
      assert.equal(row.length, 16);
      assert.equal(row.filter(v => v >= 3).length, n);
    }
  }
});

test('retourne, recadre, réduit et découpe une image', () => {
  assert.deepEqual(pixels(flipX(grid(2, [1, 2, 3, 4]))), [2, 1, 4, 3]);
  assert.deepEqual(pixels(flipY(grid(2, [1, 2, 3, 4]))), [3, 4, 1, 2]);
  assert.deepEqual(pixels(rotate90(grid(2, [1, 2, 3, 4]))), [3, 1, 4, 2]);
  assert.deepEqual(pixels(trim(grid(3, [0, 0, 0, 0, 0xff000001, 0, 0, 0, 0]))), [0xff000001]);
  assert.deepEqual(pixels(shrink(grid(2, new Array(4).fill(0xff102030)), 1)), [0xff102030]);
  const square = grid(8, new Array(64).fill(0xffffffff));
  maskTriangles(square, [[[0, 0], [3, 0], [0, 3]]]);
  assert.deepEqual([pixels(square)[0], pixels(square)[63]], [0xffffffff, 0]);
});

test('produit un PNG valide', () => {
  const png = encodePng(grid(1, [0xff0000ff]));
  assert.equal(png.subarray(1, 4).toString(), 'PNG');
  assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)], [1, 1]);
});

test('lit les bibliothèques Steam', () => {
  assert.deepEqual(parseLibraries('"path"\t\t"D:\\\\Jeux\\\\Steam"'), ['D:\\Jeux\\Steam']);
  assert.equal(parseInstallDir('"installdir"\t\t"Hollow Knight"'), 'Hollow Knight');
});

test('sans jeu, ou avec un fichier illisible, rien n’est écrit', async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'hallownest-game-'));
  try {
    assert.equal(findGameData(dir), null);
    assert.equal(await new IconStore({ root: path.join(dir, 'icons') }).prepare(), null);
    fs.writeFileSync(path.join(dir, 'resources.assets'), Buffer.alloc(64));
    assert.equal(findGameData(dir), dir);
    await assert.rejects(new IconStore({ root: path.join(dir, 'icons'), dataDir: dir }).prepare());
    assert.deepEqual(fs.readdirSync(path.join(dir, 'icons')), []);
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});
