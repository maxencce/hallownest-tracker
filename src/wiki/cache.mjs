// Cache disque facultatif : s'il n'est pas accessible, le tracker marche sans.
import fs from 'node:fs';
import path from 'node:path';

const VERSION = 3; // à augmenter si le format change
const TTL_MS = 30 * 24 * 3600 * 1000;

export class WikiCache {
  #file; #pages;

  constructor(file) {
    this.#file = file;
    this.#pages = new Map();
    try {
      const { version, pages } = JSON.parse(fs.readFileSync(file, 'utf8'));
      if (version === VERSION) this.#pages = new Map(Object.entries(pages));
    } catch { /* premier lancement */ }
  }

  get(page) {
    const hit = this.#pages.get(page);
    return hit && Date.now() - hit.at < TTL_MS ? hit.images : null;
  }

  set(page, images) {
    this.#pages.set(page, { at: Date.now(), images });
    try {
      fs.mkdirSync(path.dirname(this.#file), { recursive: true });
      fs.writeFileSync(this.#file, JSON.stringify({ version: VERSION, pages: Object.fromEntries(this.#pages) }));
    } catch { /* dossier non inscriptible */ }
  }
}
