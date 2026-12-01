// Catalogue (neutre) et traductions. Rechargés quand les fichiers changent.
import fs from 'node:fs';
import path from 'node:path';
import { resolveTerms, termsFor } from './glossary.mjs';

const LANG = /^[a-z]{2}$/;
const LOCALE_FILES = ['ui.json', 'entries.json'];
const readJson = file => JSON.parse(fs.readFileSync(file, 'utf8'));

export class CatalogStore {
  #dir; #catalog; #locales; #signature;

  constructor(dir) {
    this.#dir = dir;
    this.#load();
    this.#signature = this.#computeSignature();
  }

  get catalog() { return this.#catalog; }
  get languages() { return [...this.#locales.keys()]; }

  locale(lang) { return this.#locales.get(lang) ?? null; }

  entry(section, key) { return this.#catalog.sections[section]?.entries.find(e => e.k === key) ?? null; }

  /** Recharge si un fichier a changé. Une version illisible est ignorée : l'ancienne reste en place. */
  refresh() {
    const signature = this.#computeSignature();
    if (signature === this.#signature) return false;
    this.#signature = signature;
    try {
      this.#load();
      return true;
    } catch (error) {
      console.log('Données illisibles, ancienne version conservée :', error.message);
      return false;
    }
  }

  #languageNames() { return fs.readdirSync(path.join(this.#dir, 'locales')).filter(name => LANG.test(name)).sort(); }

  #localeFile(lang, name) { return path.join(this.#dir, 'locales', lang, name); }

  #computeSignature() {
    try {
      const files = ['catalog.json', 'glossary.json'].map(name => path.join(this.#dir, name));
      for (const lang of this.#languageNames()) files.push(...LOCALE_FILES.map(name => this.#localeFile(lang, name)));
      return files.map(file => fs.statSync(file).mtimeMs).join(':');
    } catch { return 'illisible'; }
  }

  #load() {
    const glossary = readJson(path.join(this.#dir, 'glossary.json'));
    const catalog = readJson(path.join(this.#dir, 'catalog.json'));
    const locales = new Map(this.#languageNames().map(lang => {
      const read = name => resolveTerms(readJson(this.#localeFile(lang, name)), glossary, lang);
      return [lang, { lang, ui: read('ui.json'), entries: read('entries.json'), terms: termsFor(glossary, lang) }];
    }));
    this.#catalog = catalog;
    this.#locales = locales;
  }
}
