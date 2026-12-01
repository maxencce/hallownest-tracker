import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { defaultCacheDir, defaultConfigDir, defaultSaveDir } from './platform/paths.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DEFAULT_PORT = 4112;

function readPort(value) {
  const port = Number(value);
  return Number.isInteger(port) && port > 0 && port < 65536 ? port : DEFAULT_PORT;
}

export function loadConfig(env = process.env, argv = process.argv) {
  const port = readPort(env.PORT);
  const cacheDir = env.HK_CACHE_DIR || defaultCacheDir();
  return {
    host: '127.0.0.1', // jamais exposé au réseau
    port,
    url: `http://localhost:${port}`,
    open: argv.includes('--open') && !env.HK_NO_OPEN,
    saveDir: env.HK_SAVE_DIR || defaultSaveDir(),
    gameDir: env.HK_GAME_DIR || null, // null : recherche automatique
    settingsFile: path.join(env.HK_CONFIG_DIR || defaultConfigDir(), 'settings.json'),
    cacheFile: path.join(cacheDir, 'wiki-cache.json'),
    iconDir: path.join(cacheDir, 'icons'),
    dataDir: path.join(ROOT, 'data'),
    publicDir: path.join(ROOT, 'public'),
  };
}
