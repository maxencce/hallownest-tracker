// Icônes extraites, gardées dans le dossier de cache de l'utilisateur. Refaites quand le jeu est mis à jour.
import fs from 'node:fs';
import path from 'node:path';
import { Worker } from 'node:worker_threads';

const VERSION = 1; // à augmenter si l'extraction change
const MANIFEST = 'manifest.json';

export class IconStore {
  #root; #dataDir;

  constructor({ root, dataDir = null }) { this.#root = root; this.#dataDir = dataDir; }

  get available() { return this.#dataDir !== null; }

  get dir() { return path.join(this.#root, 'current'); }

  /** Renvoie { count, failed }, ou null s'il n'y avait rien à faire. */
  async prepare() {
    if (!this.#dataDir) return null;
    const signature = this.#signature();
    if (this.#isReady(signature)) return null;
    const work = path.join(this.#root, `work-${process.pid}`);
    fs.rmSync(work, { recursive: true, force: true });
    try {
      fs.mkdirSync(work, { recursive: true });
      const result = await this.#run(work);
      if (!result.count) throw new Error(result.failed[0] ?? 'aucune icône trouvée');
      fs.writeFileSync(path.join(work, MANIFEST), JSON.stringify({ signature, count: result.count }));
      fs.rmSync(this.dir, { recursive: true, force: true });
      fs.renameSync(work, this.dir);
      return result;
    } finally { fs.rmSync(work, { recursive: true, force: true }); }
  }

  #signature() {
    const { size, mtimeMs } = fs.statSync(path.join(this.#dataDir, 'resources.assets'));
    return `${VERSION}:${size}:${mtimeMs}`;
  }

  #isReady(signature) {
    try { return JSON.parse(fs.readFileSync(path.join(this.dir, MANIFEST), 'utf8')).signature === signature; } catch { return false; }
  }

  #run(outDir) {
    return new Promise((resolve, reject) => {
      const worker = new Worker(new URL('./icon-worker.mjs', import.meta.url), { workerData: { dataDir: this.#dataDir, outDir } });
      worker.once('message', resolve);
      worker.once('error', reject);
      worker.once('exit', code => reject(new Error(`extraction interrompue (${code})`))); // sans effet après un message
    });
  }
}
