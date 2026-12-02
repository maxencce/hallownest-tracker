// Succès Steam débloqués, lus dans le cache local du client Steam. Lecture seule, aucun accès réseau.
// Le schéma relie chaque bit d'une statistique au nom du succès ; le fichier du joueur donne les bits obtenus.
import fs from 'node:fs';
import path from 'node:path';
import { STEAM_APP, steamRoots } from '../platform/steam.mjs';
import { parseKeyValues } from './keyvalues.mjs';

const MAX_BYTES = 4 * 1024 * 1024;
const RETRY_MS = 60_000; // Steam absent : on recherche de temps en temps, pas à chaque lecture
const SCHEMA = `UserGameStatsSchema_${STEAM_APP}.bin`;
const PLAYER = new RegExp(`^UserGameStats_\\d+_${STEAM_APP}\\.bin$`);

const stat = file => { try { const s = fs.statSync(file); return s.isFile() ? s : null; } catch { return null; } };
const firstValue = object => Object.values(object ?? {}).find(v => v && typeof v === 'object');

function readKeyValues(file, info) {
  if (info.size > MAX_BYTES) throw new Error('fichier Steam trop gros');
  return parseKeyValues(fs.readFileSync(file));
}

/** Nom de succès par statistique et bit, d'après le schéma. */
export function achievementBits(schema) {
  const bits = new Map();
  for (const [id, stat] of Object.entries(firstValue(schema)?.stats ?? {})) {
    for (const [bit, achievement] of Object.entries(stat?.bits ?? {})) {
      if (typeof achievement?.name === 'string') bits.set(`${id}:${bit}`, achievement.name);
    }
  }
  return bits;
}

/** Noms des succès obtenus, d'après le fichier du joueur. */
export function unlockedAchievements(bits, player) {
  const stats = firstValue(player) ?? {};
  const unlocked = new Set();
  for (const [slot, name] of bits) {
    const [id, bit] = slot.split(':');
    if (((stats[id]?.data ?? 0) >>> +bit) & 1) unlocked.add(name);
  }
  return unlocked;
}

export class SteamAchievements {
  #roots; #dir = null; #lastSearch = -Infinity; #cache = null;

  /** roots : dossiers d'installation de Steam à essayer (pour les tests). */
  constructor({ roots = steamRoots } = {}) { this.#roots = roots; }

  /** { unlocked: Set, version } ou null si Steam ou ses fichiers sont introuvables. */
  snapshot() {
    const files = this.#files();
    if (!files) return null;
    const version = `${files.schema.info.mtimeMs}:${files.player.info.mtimeMs}:${files.player.info.size}`;
    if (this.#cache?.version === version) return this.#cache;
    try {
      const bits = achievementBits(readKeyValues(files.schema.file, files.schema.info));
      this.#cache = { version, unlocked: unlockedAchievements(bits, readKeyValues(files.player.file, files.player.info)) };
    } catch {
      // Steam est peut-être en train d'écrire : on garde la lecture précédente.
    }
    return this.#cache;
  }

  /** Signature des fichiers, pour savoir s'il faut relire. */
  signature() {
    const files = this.#files();
    return files ? `${files.player.file}:${files.player.info.mtimeMs}:${files.schema.info.mtimeMs}` : '';
  }

  #files() {
    const dir = this.#statsDir();
    if (!dir) return null;
    const schema = stat(path.join(dir, SCHEMA));
    let names;
    try { names = fs.readdirSync(dir); } catch { return null; }
    // Plusieurs comptes Steam sur le PC : le dernier à avoir joué.
    const player = names.filter(name => PLAYER.test(name)).map(name => ({ file: path.join(dir, name), info: stat(path.join(dir, name)) }))
      .filter(p => p.info).sort((a, b) => b.info.mtimeMs - a.info.mtimeMs)[0];
    return schema && player ? { schema: { file: path.join(dir, SCHEMA), info: schema }, player } : null;
  }

  #statsDir() {
    if (this.#dir && stat(path.join(this.#dir, SCHEMA))) return this.#dir;
    if (Date.now() - this.#lastSearch < RETRY_MS) return null;
    this.#lastSearch = Date.now();
    this.#dir = this.#roots().map(root => path.join(root, 'appcache', 'stats')).find(dir => stat(path.join(dir, SCHEMA))) ?? null;
    return this.#dir;
  }
}
