// Relie sauvegardes, succès Steam, catalogue et évaluation, avec un cache par emplacement.
import { decodeSave } from '../save/decode.mjs';
import { evaluate } from './evaluate.mjs';
import { msg } from './message.mjs';

export class TrackerService {
  #saves; #catalog; #achievements; #cache = new Map();

  /** achievements : source des succès Steam ({ snapshot() }), facultative. */
  constructor({ saves, catalog, achievements = null }) { this.#saves = saves; this.#catalog = catalog; this.#achievements = achievements; }

  /** À appeler quand le catalogue change. */
  invalidate() { this.#cache.clear(); }

  state(requestedSlot) {
    const slot = requestedSlot ?? this.#saves.latest()?.slot ?? null;
    const base = { saveDir: this.#saves.dir, slots: this.#summaries() };
    if (slot === null) return { ...base, error: msg('error.noSave', { dir: this.#saves.dir }) };
    const { result, savedAt = null, error = null } = this.#load(slot);
    return { ...base, slot, savedAt, error, ...result };
  }

  #summaries() {
    return this.#saves.list().map(info => {
      const { result } = this.#load(info.slot);
      return { slot: info.slot, mtime: info.mtime, pct: result?.stats.gamePct ?? null, playTime: result?.stats.playTime ?? null };
    });
  }

  #load(slot) {
    const info = this.#saves.find(slot);
    if (!info) return { error: msg('error.noSlot', { slot }) };
    const steam = this.#achievements?.snapshot() ?? null;
    const steamVersion = steam?.version ?? null;
    const cached = this.#cache.get(slot);
    if (cached && cached.mtime === info.mtime && cached.size === info.size && cached.steamVersion === steamVersion) return cached;
    try {
      const result = evaluate(decodeSave(this.#saves.read(info)), this.#catalog.catalog, steam?.unlocked ?? null);
      const fresh = { mtime: info.mtime, size: info.size, steamVersion, savedAt: info.mtime, result };
      this.#cache.set(slot, fresh);
      return fresh;
    } catch (error) {
      if (cached) return cached; // le jeu est peut-être en train d'écrire
      return { error: msg('error.unreadable', { reason: error.message }) };
    }
  }
}
