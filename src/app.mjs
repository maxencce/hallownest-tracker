// Assemblage : c'est le seul endroit qui connaît toutes les briques.
import { CatalogStore } from './catalog/catalog-store.mjs';
import { GameService } from './game/game-service.mjs';
import { IconStore } from './game/icon-store.mjs';
import { createApi } from './http/api.mjs';
import { EventHub } from './http/event-hub.mjs';
import { createPageWatcher } from './http/page-watcher.mjs';
import { createHttpServer } from './http/server.mjs';
import { createStaticHandler } from './http/static-files.mjs';
import { browseForGame, canBrowse } from './platform/file-dialog.mjs';
import { SaveRepository } from './save/repository.mjs';
import { watchSaves } from './save/watcher.mjs';
import { SteamAchievements } from './steam/achievements.mjs';
import { Settings } from './settings.mjs';
import { TrackerService } from './tracker/tracker-service.mjs';
import { WikiCache } from './wiki/cache.mjs';
import { fetchPage } from './wiki/client.mjs';
import { WikiService } from './wiki/wiki-service.mjs';

const REFRESH_MS = 2000;
const ICON_CACHE_SECONDS = 300;
const log = text => console.log(`[${new Date().toLocaleTimeString('fr-FR')}] ${text}`);

export function createApp(config) {
  const saves = new SaveRepository(config.saveDir);
  const catalog = new CatalogStore(config.dataDir);
  const achievements = new SteamAchievements();
  const tracker = new TrackerService({ saves, catalog, achievements });
  const wiki = new WikiService({ cache: new WikiCache(config.cacheFile), fetchPage });
  const events = new EventHub();
  const icons = new IconStore(config.iconDir);
  const game = new GameService({
    settings: new Settings(config.settingsFile), icons, override: config.gameDir, canBrowse, log,
    onChange: ({ extracted }) => events.broadcast(extracted ? 'reload' : 'game'),
  });

  const serveIcon = createStaticHandler(icons.dir, { prefix: '/img/', cacheSeconds: ICON_CACHE_SECONDS });
  const servePage = createStaticHandler(config.publicDir);
  const server = createHttpServer({
    port: config.port,
    handlers: [
      createApi({ tracker, catalog, wiki, events, game, browse: browseForGame }),
      (_req, res, url) => serveIcon(url.pathname, res),
      (_req, res, url) => servePage(url.pathname, res),
    ],
  });
  game.start();

  const stopWatching = watchSaves(saves, () => {
    events.broadcast('update');
    log(`Sauvegarde mise à jour → ${events.size} onglet(s) notifié(s)`);
  });

  const page = createPageWatcher(config.publicDir);
  let steamSignature = achievements.signature();
  const refresh = setInterval(() => {
    const steam = achievements.signature();
    if (steam !== steamSignature) {
      steamSignature = steam;
      events.broadcast('update');
      log('Succès Steam mis à jour');
    }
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
