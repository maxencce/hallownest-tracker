// Fenêtre « Ouvrir » du système : une page web ne peut pas connaître le chemin complet d'un fichier.
import { execFile } from 'node:child_process';
import path from 'node:path';

// Texte fixe : rien de ce qu'envoie la page n'arrive jusqu'ici.
const SCRIPT = [
  'Add-Type -AssemblyName System.Windows.Forms',
  '$owner = New-Object System.Windows.Forms.Form',
  '$owner.TopMost = $true',
  '$dialog = New-Object System.Windows.Forms.OpenFileDialog',
  "$dialog.Title = 'Hollow Knight'",
  "$dialog.Filter = 'Hollow Knight (*.exe)|*.exe'",
  '[Console]::OutputEncoding = [System.Text.Encoding]::UTF8',
  "if ($dialog.ShowDialog($owner) -eq 'OK') { [Console]::Out.Write($dialog.FileName) }",
].join('; ');

export const canBrowse = process.platform === 'win32';

let pending = null; // une seule fenêtre à la fois

/** Renvoie le chemin choisi, ou null si la fenêtre est fermée sans choix. */
export function browseForGame() {
  if (!canBrowse) return Promise.resolve(null);
  pending ??= new Promise(resolve => {
    const exe = path.join(process.env.SystemRoot ?? 'C:\\Windows', 'System32', 'WindowsPowerShell', 'v1.0', 'powershell.exe');
    execFile(exe, ['-NoProfile', '-STA', '-Command', SCRIPT], { encoding: 'utf8', windowsHide: true }, (_error, output) => resolve(output?.trim() || null));
  }).finally(() => { pending = null; });
  return pending;
}
