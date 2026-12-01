// Point d'entrée de l'exécutable Windows : charge l'application posée à côté de lui.
const path = require('node:path');
const { createRequire } = require('node:module');

const main = path.join(path.dirname(process.execPath), 'app', 'src', 'main.mjs');

process.title = 'Hallownest Tracker';
process.argv.push('--open');

function fail(error) {
  console.error(error);
  console.error('\nLe tracker n’a pas pu démarrer / The tracker could not start. (Entrée / Enter)');
  process.stdin.resume();
  process.stdin.once('data', () => process.exit(1));
}

process.on('uncaughtException', fail);
try { createRequire(main)(main); } catch (error) { fail(error); }
