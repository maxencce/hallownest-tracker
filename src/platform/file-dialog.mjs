// Fenêtre « Ouvrir » du système : une page web ne peut pas connaître le chemin complet d'un fichier.
import { execFile } from 'node:child_process';
import path from 'node:path';

// Texte fixe : rien de ce qu'envoie la page n'arrive jusqu'ici.
// Windows ouvre derrière les autres la fenêtre d'un programme en arrière-plan. Le propriétaire doit donc être
// réellement affiché (il est transparent) et « toujours au-dessus » : la fenêtre « Ouvrir » passe alors devant.
const SCRIPT = [
  'Add-Type -AssemblyName System.Windows.Forms',
  '$owner = New-Object System.Windows.Forms.Form',
  '$owner.TopMost = $true',
  '$owner.Opacity = 0',
  "$owner.FormBorderStyle = 'None'",
  '$owner.ShowInTaskbar = $false',
  "$owner.StartPosition = 'Manual'",
  '$area = [System.Windows.Forms.Screen]::PrimaryScreen.WorkingArea',
  '$owner.Left = [Math]::Max(0, $area.Left + $area.Width / 2 - 480); $owner.Top = [Math]::Max(0, $area.Top + $area.Height / 2 - 270)', // la fenêtre s’ouvre à partir de ce coin
  '$owner.Width = 1; $owner.Height = 1',
  '$owner.Show()',
  '$owner.Activate()',
  '$dialog = New-Object System.Windows.Forms.OpenFileDialog',
  "$dialog.Title = 'Hollow Knight'",
  "$dialog.Filter = 'Hollow Knight (*.exe)|*.exe'",
  '[Console]::OutputEncoding = [System.Text.Encoding]::UTF8',
  "if ($dialog.ShowDialog($owner) -eq 'OK') { [Console]::Out.Write($dialog.FileName) }",
].join('; ');

export const canBrowse = process.platform === 'win32';

let pending = null; // une seule fenêtre à la fois
let child = null;
process.once('exit', () => child?.kill()); // pas de fenêtre orpheline quand le tracker s'arrête

/** Renvoie le chemin choisi, ou null si la fenêtre est fermée sans choix. */
export function browseForGame() {
  if (!canBrowse) return Promise.resolve(null);
  pending ??= new Promise(resolve => {
    const exe = path.join(process.env.SystemRoot ?? 'C:\\Windows', 'System32', 'WindowsPowerShell', 'v1.0', 'powershell.exe');
    child = execFile(exe, ['-NoProfile', '-STA', '-Command', SCRIPT], { encoding: 'utf8', windowsHide: true }, (_error, output) => resolve(output?.trim() || null));
  }).finally(() => { pending = child = null; });
  return pending;
}
