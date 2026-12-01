import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const dataDir = path.join(ROOT, 'data');
export const readData = name => JSON.parse(fs.readFileSync(path.join(dataDir, name), 'utf8'));

const KEY = Buffer.from('UKu52ePUBwetZ9wNX88o54dnfKRu0T1l');

/** Fabrique un fichier de sauvegarde fictif, au format du jeu. */
export function encodeSave(save) {
  const cipher = crypto.createCipheriv('aes-256-ecb', KEY, null);
  const base64 = Buffer.concat([cipher.update(JSON.stringify(save)), cipher.final()]).toString('base64');
  const prefix = [];
  for (let n = base64.length; ; n >>>= 7) {
    prefix.push((n & 0x7f) | (n > 0x7f ? 0x80 : 0));
    if (n <= 0x7f) break;
  }
  return Buffer.concat([Buffer.alloc(22), Buffer.from(prefix), Buffer.from(base64, 'latin1'), Buffer.from([0x0b])]);
}

export const emptySave = (playerData = {}, sceneData = {}) => ({ playerData, sceneData });
