// Prévient quand une sauvegarde change : fs.watch (instantané) plus un sondage (filet de sécurité).
import fs from 'node:fs';

const POLL_MS = 2000;
const DEBOUNCE_MS = 500; // le jeu écrit en plusieurs fois

export function watchSaves(repository, onChange) {
  let last = repository.signature();
  let timer = null;
  const check = () => {
    const signature = repository.signature();
    if (signature === last) return;
    last = signature;
    onChange();
  };
  const schedule = () => { clearTimeout(timer); timer = setTimeout(check, DEBOUNCE_MS); };

  let watcher = null;
  try {
    watcher = fs.watch(repository.dir, (_event, name) => { if (!name || repository.isSaveFile(name)) schedule(); });
    watcher.on('error', () => { watcher?.close(); watcher = null; });
  } catch { /* dossier absent : le sondage suffit */ }
  const poll = setInterval(schedule, POLL_MS);

  return () => { clearTimeout(timer); clearInterval(poll); watcher?.close(); };
}
