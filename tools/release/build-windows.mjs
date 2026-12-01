// Construit dist/hallownest-tracker-<version>-windows.zip : un exécutable autonome, sans Node.js à installer.
// À lancer sous Windows, avec Node.js 25.5 ou plus récent (option --build-sea).
import { execFileSync } from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '..', '..');
const { version } = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8'));
const NAME = `hallownest-tracker-${version}-windows`;
const DIST = path.join(ROOT, 'dist');
const OUT = path.join(DIST, NAME);
const EXE = path.join(OUT, 'Hallownest Tracker.exe');

if (process.platform !== 'win32') throw new Error('À lancer sous Windows.');

const readMe = `HALLOWNEST TRACKER ${version}

FR  1. Décompresse tout le dossier (ne lance pas l'exe depuis le zip).
    2. Double-clique sur "Hallownest Tracker.exe" : ton navigateur s'ouvre.
    3. Laisse la fenêtre noire ouverte pendant que tu joues.
    Windows peut afficher "Windows a protégé votre ordinateur" : le programme n'est pas signé.
    Clique sur "Informations complémentaires", puis "Exécuter quand même".

EN  1. Extract the whole folder (do not run the exe from inside the zip).
    2. Double-click "Hallownest Tracker.exe": your browser opens.
    3. Keep the black window open while you play.
    Windows may show "Windows protected your PC": the program is not signed.
    Click "More info", then "Run anyway".

Read-only: your saves are never modified. Unofficial fan project, not affiliated with Team Cherry.
License: GPL-3.0 (app/LICENSE). The executable includes Node.js (NODE-LICENSE.txt).
`;

function copyApp() {
  const gameImages = path.join(ROOT, 'public', 'img'); // jamais distribuées : lues dans le jeu de chacun
  for (const dir of ['src', 'data', 'public']) {
    fs.cpSync(path.join(ROOT, dir), path.join(OUT, 'app', dir), {
      recursive: true,
      filter: file => path.basename(file) !== 'wiki-cache.json' && !file.startsWith(gameImages),
    });
  }
  for (const file of ['package.json', 'LICENSE', 'CREDITS.md']) fs.copyFileSync(path.join(ROOT, file), path.join(OUT, 'app', file));
}

function buildExecutable() {
  const config = path.join(DIST, 'sea.json');
  // Chemin relatif : « main » est recopié dans l'exécutable et révélerait le dossier de la personne qui le construit.
  fs.writeFileSync(config, JSON.stringify({ main: 'launcher.cjs', output: EXE, disableExperimentalSEAWarning: true }));
  execFileSync(process.execPath, [`--build-sea=${config}`], { stdio: 'inherit', cwd: HERE });
  fs.rmSync(config);
}

/** La licence de Node.js doit accompagner l'exécutable qui l'embarque. */
async function addNodeLicense() {
  const response = await fetch(`https://raw.githubusercontent.com/nodejs/node/${process.version}/LICENSE`);
  if (!response.ok) throw new Error(`Licence de Node.js introuvable (${response.status}).`);
  fs.writeFileSync(path.join(OUT, 'NODE-LICENSE.txt'), await response.text());
}

function zip() {
  const file = `${OUT}.zip`;
  execFileSync(path.join(process.env.SystemRoot, 'System32', 'tar.exe'), ['-a', '-c', '-f', file, '-C', DIST, NAME]);
  const hash = crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex');
  fs.writeFileSync(`${file}.sha256`, `${hash}  ${NAME}.zip\n`);
  return { file, hash, size: fs.statSync(file).size };
}

fs.rmSync(OUT, { recursive: true, force: true });
fs.rmSync(`${OUT}.zip`, { force: true });
fs.mkdirSync(path.join(OUT, 'app'), { recursive: true });
copyApp();
buildExecutable();
await addNodeLicense();
fs.writeFileSync(path.join(OUT, 'LISEZMOI - README.txt'), '\ufeff' + readMe.replace(/\n/g, '\r\n'));
const { file, hash, size } = zip();
console.log(`${file}\n${(size / 1048576).toFixed(1)} Mo\nsha256 ${hash}`);
