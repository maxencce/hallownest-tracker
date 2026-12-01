// Assemblage : c'est le seul endroit qui connaît toutes les briques.
import { CatalogStore } from './catalog/catalog-store.mjs';
import { IconStore } from './game/icon-store.mjs';
import { findGameData } from './game/locate.mjs';
import { createApi } from './http/api.mjs';
import { EventHub } from './http/event-hub.mjs';
import { createPageWatcher } from './http/page-watcher.mjs';
import { createHttpServer } from './http/server.mjs';
import { createStaticHandler } from './http/static-files.mjs';
import { SaveRepository } from './save/repository.mjs';
import { watchSaves } from './save/watcher.mjs';
import { TrackerService } from './tracker/tracker-service.mjs';
import { WikiCache } from './wiki/cache.mjs';
import { fetchPage } from './wiki/client.mjs';
import { WikiService } from './wiki/wiki-service.mjs';

const REFRESH_MS = 2000;
const ICON_CACHE_SECONDS = 300;
const log = text => console.log(`[${new Date().toLocaleTimeString('fr-FR')}] ${text}`);

async function prepareIcons(icons, onReady) {
  if (!icons.available) return log('Jeu introuvable : icônes neutres. Indique son dossier avec HK_GAME_DIR.');
  try {
    const result = await icons.prepare();
    if (!result) return;
    log(`${result.count} icônes lues depuis le jeu`);
    for (const reason of result.failed) log(`Icône ignorée : ${reason}`);
    onReady();
  } catch (error) { log(`Icônes du jeu illisibles, icônes neutres à la place (${error.message})`); }
}

export function createApp(config) {
  const saves = new SaveRepository(config.saveDir);
  const catalog = new CatalogStore(config.dataDir);
  const tracker = new TrackerService({ saves, catalog });
  const wiki = new WikiService({ cache: new WikiCache(config.cacheFile), fetchPage });
  const events = new EventHub();
  const icons = new IconStore({ root: config.iconDir, dataDir: findGameData(config.gameDir) });
  const serveIcon = createStaticHandler(icons.dir, { prefix: '/img/', cacheSeconds: ICON_CACHE_SECONDS });
  const servePage = createStaticHandler(config.publicDir);
  const server = createHttpServer({
    port: config.port,
    handlers: [createApi({ tracker, catalog, wiki, events }), (_req, res, url) => serveIcon(url.pathname, res), (_req, res, url) => servePage(url.pathname, res)],
  });
  prepareIcons(icons, () => events.broadcast('reload'));

  const stopWatching = watchSaves(saves, () => {
    events.broadcast('update');
    log(`Sauvegarde mise à jour → ${events.size} onglet(s) notifié(s)`);
  });

  const page = createPageWatcher(config.publicDir);
  const refresh = setInterval(() => {
    const dataChanged = catalog.refresh(), pageChanged = page.hasChanged();
    if (dataChanged) tracker.invalidate();
    if (!dataChanged && !pageChanged) return;
    events.broadcast('reload');
    log('Nouvelle version du tracker chargée');
  }, REFRESH_MS);

  return {
    server,
    close() {
      clearInterval(refresh);
      stopWatching();
      events.close();
      server.close();
    },
  };
}
