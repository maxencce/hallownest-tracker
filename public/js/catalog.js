// Accès au catalogue côté page.
import { entryIcon, npcIcon } from './icons.js';

export class Catalog {
  #data; #byKey = new Map();

  constructor(data) {
    this.#data = data;
    for (const [section, { entries }] of Object.entries(data.sections)) for (const entry of entries) this.#byKey.set(`${section}.${entry.k}`, entry);
  }

  get groups() { return this.#data.groups; }
  get languages() { return this.#data.languages; }

  entries(section) { return this.#data.sections[section].entries; }
  /** Pour cent donnés par chaque élément de la section. */
  pct(section) { return this.#data.sections[section].pct; }

  entry(section, key) { return this.#byKey.get(`${section}.${key}`); }

  icon(section, key) { return entryIcon(section, this.entry(section, key), this.entries(section).length); }
  /** Icône de l'élément, ou à défaut celle du PNJ qui le donne. */
  iconOrNpc(section, key) { return this.icon(section, key) ?? npcIcon(this.entry(section, key)); }
  wikiUrl(section, key) {
    const page = this.entry(section, key)?.w;
    return page ? `https://hollowknight.wiki/w/${encodeURI(page)}` : null;
  }
}
