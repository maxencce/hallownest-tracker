// Icônes extraites, gardées dans le dossier de cache de l'utilisateur. Refaites quand le jeu est mis à jour.
import fs from 'node:fs';
import path from 'node:path';
import { Worker } from 'node:worker_threads';

const VERSION = 1; // à augmenter si l'extraction change
const MANIFEST = 'manifest.json';

function signatureOf(dataDir) {
  const { size, mtimeMs } = fs.statSync(path.join(dataDir, 'resources.assets'));
  return `${VERSION}:${size}:${mtimeMs}`;
}

function extractInWorker(dataDir, outDir) {
  return new Promise((resolve, reject) => {
    const worker = new Worker(new URL('./icon-worker.mjs', import.meta.url), { workerData: { dataDir, outDir } });
    worker.once('message', resolve);
    worker.once('error', reject);
    worker.once('exit', code => reject(new Error(`extraction interrompue (${code})`))); // sans effet après un message
  });
}

export class IconStore {
  #root; #last = Promise.resolve();

  constructor(root) { this.#root = root; }

  get dir() { return path.join(this.#root, 'current'); }

  isReady(dataDir) {
    try { return this.#manifest().signature === signatureOf(dataDir); } catch { return false; }
  }

  #manifest() { return JSON.parse(fs.readFileSync(path.join(this.dir, MANIFEST), 'utf8')); }

  /** Une extraction à la fois : une seconde demande attend la première. Renvoie { count, failed }. */
  extract(dataDir) {
    const run = this.#last.then(() => this.#extract(dataDir));
    this.#last = run.catch(() => {}); // un échec ne bloque pas les demandes suivantes
    return run;
  }

  /** Remplace les icônes d'un coup, une fois toutes prêtes. */
  async #extract(dataDir) {
    if (this.isReady(dataDir)) return { count: this.#manifest().count, failed: [] }; // faite entre-temps
    fs.mkdirSync(this.#root, { recursive: true });
    const work = fs.mkdtempSync(path.join(this.#root, 'work-'));
    try {
      const signature = signatureOf(dataDir);
      const result = await extractInWorker(dataDir, work);
      if (!result.count) throw new Error(result.failed[0] ?? 'aucune icône trouvée');
      fs.writeFileSync(path.join(work, MANIFEST), JSON.stringify({ signature, count: result.count }));
      fs.rmSync(this.dir, { recursive: true, force: true });
      fs.renameSync(work, this.dir);
      return result;
    } finally { fs.rmSync(work, { recursive: true, force: true }); }
  }
}
