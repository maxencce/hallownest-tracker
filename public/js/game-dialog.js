// Écran « dossier du jeu » : s'ouvre seul si le jeu n'est pas trouvé, ou depuis le pied de page.
import { api } from './api.js';
import { $ } from './dom.js';
import { store } from './store.js';

const DISMISSED = 'gameDismissed';

export class GameDialog {
  #ctx; #dialog = $('#game'); #status = null;

  constructor(ctx) {
    this.#ctx = ctx;
    $('#gameForm').addEventListener('submit', e => { e.preventDefault(); this.#send(() => api.setGame($('#gamePath').value)); });
    $('#gameBrowse').addEventListener('click', () => this.#send(() => api.browseGame(), 'game.browsing'));
    $('#gameSkip').addEventListener('click', () => this.#dialog.close());
    $('#gameOpen').addEventListener('click', () => this.#open());
    // Fermé d'une façon ou d'une autre : on ne redemande pas à chaque lancement.
    this.#dialog.addEventListener('close', () => { if (this.#needsHelp) store.set(DISMISSED, true); });
  }

  /** À appeler au démarrage, à chaque changement d'état et de langue. */
  async refresh() {
    this.#status = await api.game();
    this.#render();
    if (this.#needsHelp && !store.get(DISMISSED, false) && !this.#dialog.open) this.#open();
  }

  get #needsHelp() { return this.#status?.state === 'missing' || this.#status?.state === 'failed'; }

  #open() {
    $('#gamePath').value = this.#status?.dir ?? '';
    this.#render();
    this.#dialog.showModal();
    ($('#gameBrowse').hidden ? $('#gamePath') : $('#gameBrowse')).focus();
  }

  async #send(request, waiting) {
    this.#busy(true);
    if (waiting) this.#message(this.#ctx.i18n.t(waiting), 'soft');
    try {
      const answer = await request();
      const { error, cancelled } = answer;
      this.#status = { ...answer, error: null };
      this.#render();
      if (error) this.#message(this.#ctx.i18n.t(error), 'error');
      else if (!cancelled) {
        store.set(DISMISSED, false);
        if (answer.state === 'ready') location.reload(); // déjà lues : pas d'autre événement à attendre
      }
    } catch (error) {
      this.#message(this.#ctx.i18n.t('error.offline', { reason: error.message }), 'error');
    } finally { this.#busy(false); }
  }

  #busy(value) { for (const el of this.#dialog.querySelectorAll('button, input')) el.disabled = value || (this.#status?.locked && el.id !== 'gameSkip'); }

  #message(text, cls) {
    $('#gameMessage').className = cls;
    $('#gameMessage').textContent = text;
  }

  #render() {
    const { i18n } = this.#ctx, { state, dir, error, canBrowse, locked } = this.#status;
    const extracting = state === 'extracting';
    $('#gameBanner').hidden = !extracting;
    $('#gameBanner').textContent = extracting ? i18n.t('game.extracting', { dir }) : '';
    $('#gameBrowse').hidden = !canBrowse;
    $('#gameTitle').textContent = i18n.t(this.#needsHelp ? `game.title.${state}` : 'game.title.found');
    this.#message(error ? i18n.t(error) : locked ? i18n.t('game.error.locked') : dir ? i18n.t(extracting ? 'game.extracting' : 'game.current', { dir }) : '', error ? 'error' : 'soft');
    $('#gameSkip').textContent = i18n.t(this.#needsHelp ? 'game.skip' : 'game.close');
    this.#busy(false);
  }
}
