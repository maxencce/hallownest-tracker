// Détecte une nouvelle version de la page (développement) pour recharger les onglets.
import fs from 'node:fs';
import path from 'node:path';

const PAGE_FILE = /\.(html|css|js)$/;

export function createPageWatcher(dir) {
  const signature = () => {
    try {
      return fs.readdirSync(dir, { recursive: true }).filter(f => PAGE_FILE.test(f)).map(f => `${f}:${fs.statSync(path.join(dir, f)).mtimeMs}`).join('|');
    } catch { return ''; }
  };
  let last = signature();
  return {
    hasChanged() {
      const now = signature();
      const changed = now !== last;
      last = now;
      return changed;
    },
  };
}
