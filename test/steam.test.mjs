import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import { SteamAchievements } from '../src/steam/achievements.mjs';
import { parseKeyValues } from '../src/steam/keyvalues.mjs';
import { evaluate } from '../src/tracker/evaluate.mjs';
import { emptySave, readData } from './helpers.mjs';

/** Encode un objet au format KeyValues binaire de Steam (chaînes, entiers 32 bits, objets). */
function encode(object) {
  const parts = [];
  const text = value => parts.push(Buffer.from(`${value}\0`, 'utf8'));
  const write = node => {
    for (const [key, value] of Object.entries(node)) {
      if (typeof value === 'object') { parts.push(Buffer.from([0])); text(key); write(value); }
      else if (typeof value === 'number') { parts.push(Buffer.from([2])); text(key); const b = Buffer.alloc(4); b.writeInt32LE(value); parts.push(b); }
      else { parts.push(Buffer.from([1])); text(key); text(value); }
    }
    parts.push(Buffer.from([8]));
  };
  write(object);
  return Buffer.concat(parts);
}

const SCHEMA = { 367520: { gamename: 'Hollow Knight', stats: { 3: { bits: { 1: { name: 'CHARMED' }, 2: { name: 'ENCHANTED' } } }, 4: { bits: { 0: { name: 'SPEEDRUN_1' } } } } } };
const player = data3 => ({ cache: { crc: 1, 3: { data: data3 } } });

test('lit le format KeyValues binaire et refuse un fichier tronqué', () => {
  const buffer = encode({ root: { name: 'Charmé', n: -5 } });
  assert.deepEqual(JSON.parse(JSON.stringify(parseKeyValues(buffer))), { root: { name: 'Charmé', n: -5 } });
  assert.throws(() => parseKeyValues(buffer.subarray(0, 12)), /tronqué/);
  assert.throws(() => parseKeyValues(Buffer.from([9, 65, 0])), /inconnu/);
});

test('trouve les succès obtenus du dernier compte à avoir joué', () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'hallownest-steam-'));
  try {
    const stats = path.join(root, 'appcache', 'stats');
    fs.mkdirSync(stats, { recursive: true });
    const steam = new SteamAchievements({ roots: () => [path.join(root, 'absent'), root] });
    assert.equal(steam.snapshot(), null);
    fs.writeFileSync(path.join(stats, 'UserGameStatsSchema_367520.bin'), encode(SCHEMA));
    fs.writeFileSync(path.join(stats, 'UserGameStats_1_367520.bin'), encode(player(0b110)));
    const older = new Date(Date.now() - 60_000);
    fs.writeFileSync(path.join(stats, 'UserGameStats_2_367520.bin'), encode(player(0b010)));
    fs.utimesSync(path.join(stats, 'UserGameStats_2_367520.bin'), older, older);
    const found = new SteamAchievements({ roots: () => [root] });
    assert.deepEqual([...found.snapshot().unlocked].sort(), ['CHARMED', 'ENCHANTED']);
    const before = found.signature();
    fs.writeFileSync(path.join(stats, 'UserGameStats_1_367520.bin'), encode(player(0b010)));
    fs.utimesSync(path.join(stats, 'UserGameStats_1_367520.bin'), new Date(), new Date(Date.now() + 5000));
    assert.notEqual(found.signature(), before);
    assert.deepEqual([...found.snapshot().unlocked], ['CHARMED']);
  } finally { fs.rmSync(root, { recursive: true, force: true }); }
});

const catalog = readData('catalog.json');
const steamStatus = (pd, steam, key) => {
  const section = catalog.groups.find(g => g.id === 'steam').sections.find(s => catalog.sections[s].entries.some(e => e.k === key));
  return evaluate(emptySave(pd), catalog, steam).res[section][catalog.sections[section].entries.findIndex(e => e.k === key)];
};

test('succès Steam : Steam fait foi, la sauvegarde dit où en est la partie', () => {
  const pd = { playTime: 11 * 3600, charmsOwned: 12, permadeathMode: 0 };
  assert.deepEqual(steamStatus(pd, new Set(['SPEEDRUN_1']), 'SPEEDRUN_1'), ['done']);
  assert.deepEqual(steamStatus(pd, new Set(), 'SPEEDRUN_1'), ['todo', { m: 'detail.newRunTime', p: { n: 10 } }]); // à faire dans une autre partie
  assert.deepEqual(steamStatus(pd, new Set(), 'ENCHANTED'), ['partial', { m: 'detail.count', p: { n: 12, max: 20 } }]);
  assert.deepEqual(steamStatus({ ...pd, charmsOwned: 20 }, new Set(), 'ENCHANTED')[0], 'todo'); // la partie l'a, Steam pas encore
  // Sans Steam : la sauvegarde seule.
  assert.deepEqual(steamStatus({ ...pd, charmsOwned: 20 }, null, 'ENCHANTED')[0], 'done');
  assert.deepEqual(steamStatus(pd, null, 'SPEEDRUN_1')[0], 'na');
  assert.deepEqual(steamStatus(pd, null, 'ENDING_B'), ['na', { m: 'detail.noSteam' }]);
  // Négligence : Zote ne meurt qu'à Vertchemin.
  assert.deepEqual(steamStatus({ zoteRescuedBuzzer: true, zoteTrappedDeepnest: true }, new Set(), 'NEGLECT'), ['todo', { m: 'detail.newRunZoteSaved' }]);
  assert.deepEqual(steamStatus({ zoteRescuedBuzzer: false }, new Set(), 'NEGLECT'), ['todo']);
  assert.deepEqual(steamStatus({ zoteDead: true }, null, 'NEGLECT'), ['done']);
});

test('succès Steam : chaque succès du jeu a sa ligne, une seule fois', () => {
  const keys = catalog.groups.find(g => g.id === 'steam').sections.flatMap(s => catalog.sections[s].entries.map(e => e.c.a));
  assert.equal(keys.length, 63);
  assert.equal(new Set(keys).size, 63);
});
