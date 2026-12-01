// Réglages de l'utilisateur, gardés d'un lancement à l'autre.
import fs from 'node:fs';
import path from 'node:path';

export class Settings {
  #file; #values = {};

  constructor(file) {
    this.#file = file;
    try {
      const values = JSON.parse(fs.readFileSync(file, 'utf8'));
      if (values && typeof values === 'object') this.#values = values;
    } catch { /* premier lancement, ou fichier abîmé */ }
  }

  get(key) { return this.#values[key] ?? null; }

  set(key, value) {
    this.#values = { ...this.#values, [key]: value };
    try {
      fs.mkdirSync(path.dirname(this.#file), { recursive: true });
      fs.writeFileSync(this.#file, JSON.stringify(this.#values, null, 2));
    } catch (error) { console.log(`Réglage non enregistré (${error.message})`); }
  }
}
