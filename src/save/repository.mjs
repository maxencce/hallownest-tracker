// Accès aux fichiers de sauvegarde. Lecture seule : aucune fonction de ce module n'écrit.
import fs from 'node:fs';
import path from 'node:path';

const SLOT_FILE = /^user(\d)\.dat$/;
const MAX_SAVE_BYTES = 32 * 1024 * 1024;

export class SaveRepository {
  #dir;

  constructor(dir) { this.#dir = dir; }

  get dir() { return this.#dir; }

  list() {
    let names;
    try { names = fs.readdirSync(this.#dir); } catch { return []; }
    const slots = [];
    for (const name of names) {
      const match = SLOT_FILE.exec(name);
      if (!match) continue;
      const file = path.join(this.#dir, name);
      try {
        const { mtimeMs, size } = fs.statSync(file);
        slots.push({ slot: +match[1], file, mtime: mtimeMs, size });
      } catch { /* fichier remplacé par le jeu entre les deux appels */ }
    }
    return slots.sort((a, b) => a.slot - b.slot);
  }

  find(slot) { return this.list().find(s => s.slot === slot) ?? null; }

  latest() {
    const slots = this.list();
    return slots.length ? slots.reduce((a, b) => (b.mtime > a.mtime ? b : a)) : null;
  }

  read(info) {
    if (info.size > MAX_SAVE_BYTES) throw new Error('fichier trop volumineux');
    return fs.readFileSync(info.file);
  }

  /** Empreinte qui change dès qu'une sauvegarde change. */
  signature() { return this.list().map(s => `${s.slot}:${s.mtime}:${s.size}`).join('|'); }

  isSaveFile(name) { return SLOT_FILE.test(name); }
}
