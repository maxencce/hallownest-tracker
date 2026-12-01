// Détection du jeu et préparation des icônes. Prévient à chaque changement d'état.
import { msg } from '../tracker/message.mjs';
import { findGameData, resolveGameData } from './locate.mjs';

// États : 'missing' (jeu introuvable), 'extracting' (lecture en cours), 'ready', 'failed' (fichiers illisibles).
const MAX_PATH_LENGTH = 1024;

/** Retire les guillemets de « Copier en tant que chemin d'accès ». */
const cleanPath = text => text.trim().replace(/^"(.*)"$/, '$1').trim();
/** Un chemin réseau ferait contacter une autre machine. */
const isNetworkPath = text => /^[\\/]{2}/.test(text);

export class GameService {
  #settings; #icons; #log; #onChange; #override; #canBrowse;
  #state = 'missing'; #dir = null; #error = null; #run = 0;

  constructor({ settings, icons, override = null, canBrowse = false, log = () => {}, onChange = () => {} }) {
    this.#settings = settings;
    this.#icons = icons;
    this.#override = override;
    this.#canBrowse = canBrowse;
    this.#log = log;
    this.#onChange = onChange;
  }

  status() { return { state: this.#state, dir: this.#dir, error: this.#error, canBrowse: this.#canBrowse, locked: this.#override !== null }; }

  /** Réglage imposé, sinon dossier choisi par l'utilisateur, sinon recherche automatique. */
  async start() {
    const chosen = this.#settings.get('gameDir');
    const dir = this.#override !== null ? resolveGameData(this.#override) : (chosen && resolveGameData(chosen)) || findGameData();
    if (dir) return this.#use(dir);
    this.#log('Jeu introuvable : icônes neutres. La page permet d’indiquer son dossier.');
    this.#set('missing');
  }

  /** Dossier ou .exe donné par l'utilisateur. Renvoie un message d'erreur, ou null ; l'extraction continue ensuite seule. */
  choose(input) {
    if (this.#override !== null) return msg('game.error.locked');
    const text = typeof input === 'string' ? cleanPath(input) : '';
    if (!text || text.length > MAX_PATH_LENGTH || text.includes('\0')) return msg('game.error.empty');
    if (isNetworkPath(text)) return msg('game.error.network');
    const dir = resolveGameData(text);
    if (!dir) return msg('game.error.notFound');
    this.#settings.set('gameDir', dir);
    this.#use(dir);
    return null;
  }

  async #use(dir) {
    const run = ++this.#run; // un choix plus récent rend celui-ci caduc
    if (this.#icons.isReady(dir)) return this.#set('ready', { dir });
    this.#set('extracting', { dir });
    this.#log(`Jeu trouvé : ${dir}`);
    try {
      const { count, failed } = await this.#icons.extract(dir);
      if (run !== this.#run) return;
      this.#log(`${count} icônes lues depuis le jeu`);
      for (const reason of failed) this.#log(`Icône ignorée : ${reason}`);
      this.#set('ready', { dir });
    } catch (error) {
      if (run !== this.#run) return;
      this.#log(`Icônes du jeu illisibles, icônes neutres à la place (${error.message})`);
      this.#set('failed', { dir, error: msg('game.error.unreadable', { reason: error.message }) });
    }
  }

  #set(state, { dir = null, error = null } = {}) {
    const extracted = this.#state === 'extracting' && state === 'ready';
    this.#state = state;
    this.#dir = dir;
    this.#error = error;
    this.#onChange({ extracted });
  }
}
