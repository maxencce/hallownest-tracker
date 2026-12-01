// La fiche de l'élément choisi : où il est, ce qui le bloque, et la carte du wiki.
import { api } from '../api.js';
import { $, esc, img, ornament, setHtml, soul } from '../dom.js';
import { mapButton, blockedReason, requirements } from './shared.js';

const MAP_DELAY_MS = 220; // au clavier, on passe vite d'un élément à l'autre

export class DetailPanel {
  #ctx; #root = $('#detail'); #timer = null; #request = 0; #maps = new Map();

  constructor(ctx) {
    this.#ctx = ctx;
    this.#root.addEventListener('click', e => { if (e.target.closest('.close')) this.close(); });
  }

  /** Choix de l'utilisateur : affiche la fiche et va chercher la carte. */
  select(section, key) {
    this.#ctx.selected = { section, key };
    for (const b of document.querySelectorAll('#grid .pick')) b.setAttribute('aria-pressed', String(b.dataset.section === section && b.dataset.key === key));
    this.#root.classList.add('open');
    this.render();
    this.#root.scrollTop = 0;
  }

  close() {
    this.#root.classList.remove('open');
    const { section, key } = this.#ctx.selected ?? {};
    document.querySelector(`#grid .pick[data-section="${CSS.escape(section ?? '')}"][data-key="${CSS.escape(key ?? '')}"]`)?.focus();
  }

  get isOpen() { return this.#root.classList.contains('open'); }

  render() {
    const { i18n, selected } = this.#ctx;
    if (!selected) {
      setHtml(this.#root, `${ornament()}<p class="detail-empty">${esc(i18n.t('sheet.empty'))}</p>`);
      return;
    }
    setHtml(this.#root, this.#html(selected));
    this.#loadMap(selected);
  }

  #html({ section, key }) {
    const { i18n, catalog, state } = this.#ctx;
    const [status, detail] = state.res[section][catalog.entries(section).findIndex(e => e.k === key)];
    const why = blockedReason(state, section, key), url = catalog.wikiUrl(section, key);
    const facts = [detail && `<p>${esc(i18n.t(detail))}</p>`, why && `<p class="missing">${esc(i18n.t('blocked.need', { what: requirements(i18n, why) }))}</p>`].filter(Boolean).join('');
    return `<button type="button" class="quiet close">${esc(i18n.t('map.close'))}</button>${ornament()}${img(catalog.iconOrNpc(section, key), 'big')}
      <h2>${esc(i18n.name(section, key))}</h2>
      <p class="state">${soul(why ? 'blocked' : status === 'todo' ? 'available' : status)}${esc(i18n.t(why ? 'status.blocked' : `status.${status}`))}</p>
      <p class="hint">${esc(i18n.hint(section, key))}</p>
      ${facts ? `<div class="facts">${facts}</div>` : ''}
      <div class="map-slot">${url ? `<p class="fine caption">${esc(i18n.t('map.loading'))}</p>` : ''}</div>
      <p class="links">${mapButton(this.#ctx, section, key, { label: 'sheet.allMaps' })}${url ? `<a href="${esc(url)}" target="_blank" rel="noopener noreferrer">${esc(i18n.t('map.wikiTitle'))}</a>` : ''}</p>`;
  }

  #loadMap({ section, key }) {
    clearTimeout(this.#timer);
    const request = ++this.#request, id = `${section}.${key}`;
    if (!this.#ctx.catalog.wikiUrl(section, key)) return;
    if (this.#maps.has(id)) return this.#showMap(this.#maps.get(id));
    this.#timer = setTimeout(async () => {
      const answer = await api.wiki(section, key).catch(error => ({ error: { m: 'error.offline', p: { reason: error.message } } }));
      if (!answer.error) this.#maps.set(id, answer);
      if (request === this.#request) this.#showMap(answer);
    }, MAP_DELAY_MS);
  }

  #showMap({ images, error }) {
    const { i18n, selected: { section, key } } = this.#ctx;
    const slot = this.#root.querySelector('.map-slot');
    if (error || !images.length) return setHtml(slot, `<p class="fine caption">${esc(i18n.t(error ?? { m: 'map.none' }))}</p>`);
    const [best] = images;
    setHtml(slot, `<button type="button" class="mapshot li-map" data-section="${esc(section)}" data-key="${esc(key)}" aria-label="${esc(i18n.t('map.buttonTitle', { name: i18n.name(section, key) }))}"><img src="${esc(best.src)}" alt="${esc(best.cap)}" referrerpolicy="no-referrer"></button><p class="fine caption">${esc(best.cap)}</p>`);
  }
}
