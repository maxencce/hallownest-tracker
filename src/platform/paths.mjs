// Emplacements propres à chaque système.
import os from 'node:os';
import path from 'node:path';

const home = () => os.homedir();

const SAVE_DIRS = {
  win32: () => path.join(home(), 'AppData', 'LocalLow', 'Team Cherry', 'Hollow Knight'),
  darwin: () => path.join(home(), 'Library', 'Application Support', 'unity.Team Cherry.Hollow Knight'),
  linux: () => path.join(home(), '.config', 'unity3d', 'Team Cherry', 'Hollow Knight'),
};

const CACHE_DIRS = {
  win32: () => process.env.LOCALAPPDATA || path.join(home(), 'AppData', 'Local'),
  darwin: () => path.join(home(), 'Library', 'Caches'),
  linux: () => process.env.XDG_CACHE_HOME || path.join(home(), '.cache'),
};

const CONFIG_DIRS = {
  win32: CACHE_DIRS.win32,
  darwin: () => path.join(home(), 'Library', 'Application Support'),
  linux: () => process.env.XDG_CONFIG_HOME || path.join(home(), '.config'),
};

const pick = table => (table[process.platform] ?? table.linux)();

export const defaultSaveDir = () => pick(SAVE_DIRS);
export const defaultConfigDir = () => path.join(pick(CONFIG_DIRS), 'hallownest-tracker');
export const defaultCacheDir = () => path.join(pick(CACHE_DIRS), 'hallownest-tracker');
