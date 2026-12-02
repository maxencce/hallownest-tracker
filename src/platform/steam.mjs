// Où Steam est installé, selon le système. Lecture seule.
import { execFileSync } from 'node:child_process';
import os from 'node:os';
import path from 'node:path';

export const STEAM_APP = '367520';

export function registryValue(key, name) {
  if (process.platform !== 'win32') return null;
  try {
    const exe = path.join(process.env.SystemRoot ?? 'C:\\Windows', 'System32', 'reg.exe');
    const output = execFileSync(exe, ['query', key, '/v', name], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'], windowsHide: true, timeout: 5000 });
    return output.match(/REG_SZ\s+(.+?)\s*$/m)?.[1] ?? null;
  } catch { return null; }
}

/** Dossiers d'installation de Steam possibles (certains n'existent pas). */
export function steamRoots() {
  const home = os.homedir();
  return ({
    win32: [registryValue('HKCU\\Software\\Valve\\Steam', 'SteamPath'), 'C:\\Program Files (x86)\\Steam', 'C:\\Program Files\\Steam'],
    darwin: [path.join(home, 'Library', 'Application Support', 'Steam')],
    linux: [path.join(home, '.steam', 'steam'), path.join(home, '.local', 'share', 'Steam'), path.join(home, '.var', 'app', 'com.valvesoftware.Steam', 'data', 'Steam')],
  }[process.platform] ?? []).filter(Boolean);
}
