import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import { IconStore } from '../src/game/icon-store.mjs';
import { createImage, flipX, flipY, maskTriangles, rotate90, shrink, trim } from '../src/game/image.mjs';
import { GameService } from '../src/game/game-service.mjs';
import { parseInstallDir, parseLibraries, resolveGameData } from '../src/game/locate.mjs';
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

async function withFolder(run) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'hallownest-game-'));
  try { await run(dir); } finally { fs.rmSync(dir, { recursive: true, force: true }); }
}

const fakeGame = dir => {
  const data = path.join(dir, 'hollow_knight_Data');
  fs.mkdirSync(data);
  fs.writeFileSync(path.join(data, 'resources.assets'), Buffer.alloc(64));
  fs.writeFileSync(path.join(dir, 'hollow_knight.exe'), '');
  return data;
};

const service = (icons, options = {}) => {
  const saved = {};
  const settings = { get: key => saved[key] ?? null, set: (key, value) => { saved[key] = value; } };
  return { saved, game: new GameService({ settings, icons, ...options }) };
};
const settled = () => new Promise(resolve => setImmediate(resolve));

test('reconnaît le jeu par son dossier, son .exe ou ses données', () => withFolder(dir => {
  assert.equal(resolveGameData(dir), null);
  const data = fakeGame(dir);
  for (const target of [dir, path.join(dir, 'hollow_knight.exe'), data]) assert.equal(resolveGameData(target), data);
  assert.equal(resolveGameData('relatif'), null);
}));

test('un fichier du jeu illisible n’écrit aucune icône', () => withFolder(async dir => {
  const data = fakeGame(dir), root = path.join(dir, 'icons');
  await assert.rejects(new IconStore(root).extract(data));
  assert.deepEqual(fs.readdirSync(root), []);
}));

test('deux extractions demandées ensemble ne se gênent pas', () => withFolder(async dir => {
  const data = fakeGame(dir), root = path.join(dir, 'icons'), icons = new IconStore(root);
  const results = await Promise.allSettled([icons.extract(data), icons.extract(data)]);
  for (const { reason } of results) assert.match(reason.message, /format de fichier Unity/); // la vraie erreur, pas une collision de dossiers
  assert.deepEqual(fs.readdirSync(root), []);
}));

test('choix du dossier : enregistré s’il est bon, refusé sinon', () => withFolder(async dir => {
  const data = fakeGame(dir);
  const { game, saved } = service({ isReady: () => false, extract: async () => ({ count: 3, failed: [] }) });
  for (const [input, error] of [['', 'empty'], [null, 'empty'], ['\\\\serveur\\partage', 'network'], ['//serveur/partage', 'network'], [os.tmpdir(), 'notFound']]) {
    assert.equal(game.choose(input).m, `game.error.${error}`, String(input));
  }
  assert.deepEqual(saved, {});
  assert.equal(game.choose(` "${path.join(dir, 'hollow_knight.exe')}" `), null);
  assert.equal(game.status().state, 'extracting');
  await settled();
  assert.deepEqual([game.status().state, saved.gameDir], ['ready', data]);
}));

test('jeu illisible ou dossier imposé absent : l’état le dit', () => withFolder(async dir => {
  fakeGame(dir);
  const broken = service({ isReady: () => false, extract: async () => { throw new Error('format'); } }).game;
  broken.choose(dir);
  await settled();
  assert.deepEqual([broken.status().state, broken.status().error.m], ['failed', 'game.error.unreadable']);
  const locked = service({ isReady: () => true }, { override: path.join(dir, 'absent') }).game;
  await locked.start();
  assert.equal(locked.status().state, 'missing');
  assert.equal(locked.choose(dir).m, 'game.error.locked');
}));
