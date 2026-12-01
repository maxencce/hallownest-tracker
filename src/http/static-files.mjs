// Sert les fichiers d'un dossier, et rien d'autre. prefix : adresse sous laquelle le dossier apparaît.
import fs from 'node:fs';
import path from 'node:path';

const TYPES = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.png': 'image/png', '.svg': 'image/svg+xml', '.woff2': 'font/woff2',
};
const CACHED = new Set(['.png', '.woff2']);

export function createStaticHandler(directory, { prefix = '/', cacheSeconds = 86_400 } = {}) {
  const root = path.resolve(directory);
  return function serveStatic(pathname, res) {
    let relative;
    if (!pathname.startsWith(prefix)) return false;
    try { relative = decodeURIComponent(pathname === '/' ? 'index.html' : pathname.slice(prefix.length)); } catch { return false; }
    const file = path.join(root, relative);
    const type = TYPES[path.extname(file)];
    if (!type || relative.includes('\0') || !file.startsWith(root + path.sep)) return false;
    let body;
    try { body = fs.readFileSync(file); } catch { return false; }
    res.writeHead(200, { 'Content-Type': type, 'Cache-Control': CACHED.has(path.extname(file)) ? `max-age=${cacheSeconds}` : 'no-cache' });
    res.end(body);
    return true;
  };
}
