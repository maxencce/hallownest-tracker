// Point d'entrée. Pas de « await » au niveau du module : l'exécutable Windows charge ce fichier avec require().
import { createApp } from './app.mjs';
import { loadConfig } from './config.mjs';
import { openBrowser } from './platform/browser.mjs';

const EXIT_DELAY_MS = 1500;

const config = loadConfig();
const { server } = createApp(config);

server.on('error', error => {
  if (error.code !== 'EADDRINUSE') throw error;
  console.log(`Le tracker tourne déjà : ${config.url}`);
  if (config.open) openBrowser(config.url);
  setTimeout(() => process.exit(0), EXIT_DELAY_MS);
});

server.listen(config.port, config.host, () => {
  console.log(`Tracker Hallownest prêt : ${config.url}`);
  console.log(`Sauvegardes surveillées (lecture seule) : ${config.saveDir}`);
  console.log('Ferme cette fenêtre pour arrêter le tracker.');
  if (config.open) openBrowser(config.url);
});
