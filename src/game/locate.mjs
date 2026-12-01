// Trouve le dossier de données du jeu : Steam, GOG, Xbox, ou un chemin donné.
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const STEAM_APP = '367520', GOG_GAME = '1308320804';
const DATA_FOLDERS = ['hollow_knight_Data', 'Hollow Knight_Data', path.join('hollow_knight.app', 'Contents', 'Resources', 'Data'),
  path.join('Hollow Knight.app', 'Contents', 'Resources', 'Data'), path.join('Contents', 'Resources', 'Data'), ''];

const readText = file => { try { return fs.readFileSync(file, 'utf8'); } catch { return ''; } };

function registryValue(key, name) {
  if (process.platform !== 'win32') return null;
  try {
    const exe = path.join(process.env.SystemRoot ?? 'C:\\Windows', 'System32', 'reg.exe');
    const output = execFileSync(exe, ['query', key, '/v', name], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'], windowsHide: true, timeout: 5000 });
    return output.match(/REG_SZ\s+(.+?)\s*$/m)?.[1] ?? null;
  } catch { return null; }
}

function steamRoots() {
  const home = os.homedir();
  return {
    win32: [registryValue('HKCU\\Software\\Valve\\Steam', 'SteamPath'), 'C:\\Program Files (x86)\\Steam', 'C:\\Program Files\\Steam'],
    darwin: [path.join(home, 'Library', 'Application Support', 'Steam')],
    linux: [path.join(home, '.steam', 'steam'), path.join(home, '.local', 'share', 'Steam'), path.join(home, '.var', 'app', 'com.valvesoftware.Steam', 'data', 'Steam')],
  }[process.platform] ?? [];
}

export const parseLibraries = vdf => [...vdf.matchAll(/"path"\s+"((?:[^"\\]|\\.)*)"/g)].map(m => m[1].replace(/\\(.)/g, '$1'));
export const parseInstallDir = acf => acf.match(/"installdir"\s+"([^"]+)"/)?.[1] ?? null;

function* steamGames() {
  for (const root of steamRoots().filter(Boolean)) {
    for (const library of new Set([root, ...parseLibraries(readText(path.join(root, 'steamapps', 'libraryfolders.vdf')))])) {
      const apps = path.join(library, 'steamapps');
      const installDir = parseInstallDir(readText(path.join(apps, `appmanifest_${STEAM_APP}.acf`)));
      if (installDir) yield path.join(apps, 'common', path.basename(installDir));
    }
  }
}

function* candidates() {
  yield* steamGames();
  yield registryValue(`HKLM\\SOFTWARE\\WOW6432Node\\GOG.com\\Games\\${GOG_GAME}`, 'path');
  if (process.platform === 'win32') yield* ['C:\\GOG Games\\Hollow Knight', 'C:\\XboxGames\\Hollow Knight\\Content'];
  if (process.platform === 'linux') yield path.join(os.homedir(), 'GOG Games', 'Hollow Knight', 'game');
}

const isDirectory = target => { try { return fs.statSync(target).isDirectory(); } catch { return false; } };
const isFile = target => { try { return fs.statSync(target).isFile(); } catch { return false; } };

/** Dossier de données à partir du dossier du jeu, de son .exe ou de ses données. null si ce n'est pas le jeu. */
export function resolveGameData(target) {
  if (!path.isAbsolute(target)) return null;
  const game = isFile(target) ? path.dirname(target) : target;
  if (!isDirectory(game)) return null;
  return DATA_FOLDERS.map(folder => path.join(game, folder)).find(dir => isFile(path.join(dir, 'resources.assets'))) ?? null;
}

export function findGameData() {
  for (const game of candidates()) {
    const dir = game && resolveGameData(path.resolve(game));
    if (dir) return dir;
  }
  return null;
}
